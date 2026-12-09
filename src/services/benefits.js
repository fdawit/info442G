import { getSupabase } from "../lib/supabaseClient.js";
import { getWalkingDistances } from "./geoapify.js";
import { isZip, hasCoordinates } from "../utils/benefitLogic.js";

function getRows(result) {
  if (result.error) {
    throw new Error(result.error.message);
  }

  if (!result.data) {
    return [];
  }

  return result.data;
}

export async function loadBenefits(zip) {
  if (zip !== "" && !isZip(zip)) {
    throw new Error("Enter a five-digit ZIP code.");
  }

  const client = getSupabase();

  let locationQuery = client.from("benefit_locations")
    .select("*").eq("searchable", true);
  
  if (zip !== "") {
    locationQuery = locationQuery.eq("zipcode", zip.trim());
  }

  const locationResult = await locationQuery;

  const data = {
    locations: getRows(locationResult),
    programs: [],
    links: [],
    hours: []
  };

  if (data.locations.length === 0) {
    return data;
  }

  const locationIds = data.locations.map((location) => {
    return location.id;
  });

  const linkResult = await client.from("benefit_program_locations")
    .select("*").in("location_id", locationIds);

  data.links = getRows(linkResult);

  if (data.links.length === 0) {
    return data;
  }

  const programIds = [];

  data.links.forEach((link) => {
    if (programIds.indexOf(link.program_id) === -1) {
      programIds.push(link.program_id);
    }
  });

  const programResult = await client.from("benefit_programs")
    .select("*").in("id", programIds);

  data.programs = getRows(programResult);

  const hourResult = await client.from("benefit_opening_hours")
    .select("*").in("location_id", locationIds);

  data.hours = getRows(hourResult);

  return data;
}

export async function loadAllPrograms() {
  const result = await getSupabase().from("benefit_programs")
    .select("*").order("name");
  return getRows(result);
}

export async function searchBenefits(input) {
  const zip = input.trim();
  
  const data = await loadBenefits(zip);
  let distances = {};

  if (data.locations.length > 0) {
    try {
      const result = await getSupabase().from("zip_code_areas")
        .select("*").eq("zipcode", zip).maybeSingle();

      if (!result.error && result.data && hasCoordinates(result.data)) {
        distances = await getWalkingDistances(
          result.data,
          data.locations,
          import.meta.env.VITE_GEOAPIFY_API_KEY
        );
      }
    } catch {
      distances = {};
    }
  }

  return { zip, data, distances };
}

export async function loadProgramDetails(programId, locationId, zip) {
  const client = getSupabase();
  const programs = getRows(await client.from("benefit_programs")
    .select("*").eq("id", programId));
  
  if (programs.length === 0) {
    return null;
  }

  const program = programs[0];
  const organizations = getRows(await client.from("benefit_organizations")
    .select("*").eq("id", program.organization_id));
  const links = getRows(await client.from("benefit_program_locations")
    .select("*").eq("program_id", programId));

  let chosenId = null;

  let location = null;
  let hours = [];

  if (links.length > 0) {
    const locationIds = links.map((link) => link.location_id);
    const locations = getRows(await client.from("benefit_locations")
      .select("*").in("id", locationIds));

    location =
      locations.find((place) => place.id === locationId) ||
      locations.find((place) => place.searchable && zip && place.zipcode === zip) ||
      locations.find((place) => place.searchable) ||
      locations[0] || null;

    if (location) {
      hours = getRows(await client.from("benefit_opening_hours")
        .select("*").eq("location_id", location.id));
    }
  }

  return {
    program,
    organization: organizations[0] || null,
    location,
    hours
  };
}

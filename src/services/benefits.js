import { getSupabase } from "../lib/supabaseClient.js";

function getRows(result) {
  if (result.error) {
    throw new Error(result.error.message);
  }

  if (!result.data) {
    return [];
  }

  return result.data;
}

export async function loadAllPrograms() {
  const result = await getSupabase().from("benefit_programs")
    .select("*").order("name");
  return getRows(result);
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

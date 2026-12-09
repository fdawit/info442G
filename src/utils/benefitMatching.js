import ZIP_CENTERS from '../data/zipCenters.json';
import { isFiveDigits, milesBetween } from '../services/foodResources';
import { BASIC_FOOD, PREFER_NOT_TO_SAY } from '../data/questions';

const UNDER_185 = ['A', 'B'];
const UNDER_200 = ['A', 'B', 'C'];

const SEATTLE_ZIPS = ['98101', '98102', '98103', '98104', '98105', '98106', '98107', '98108', '98109', '98112',
    '98115', '98116', '98117', '98118', '98119', '98121', '98122', '98125', '98126', '98134', '98136', '98144',
    '98154', '98164', '98174', '98195', '98199'];
const PARTLY_SEATTLE_ZIPS = ['98133', '98146', '98168', '98177', '98178'];

function incomeFits(income, okRanges) {
    if (income === undefined || income === PREFER_NOT_TO_SAY) {
        return 'unknown';
    }
    return okRanges.includes(income) ? 'yes' : 'no';
}

function livesInSeattle(zip) {
    if (!zip || PARTLY_SEATTLE_ZIPS.includes(zip)) {
        return 'unknown';
    }
    return SEATTLE_ZIPS.includes(zip) ? 'yes' : 'no';
}

function livesInKingCounty(zip) {
    if (!zip) {
        return 'unknown';
    }
    return ZIP_CENTERS[zip] ? 'yes' : 'no';
}

function result(group, ...reasons) {
    return { group: group, reasons: reasons };
}

export function matchProgram(programId, answers) {
    const income = answers[2];
    const people = answers[3] || [];
    const alreadyGet = answers[4] || [];
    const zip = startingZip(answers);

    const onBasicFood = alreadyGet.includes(BASIC_FOOD);
    const onWic = alreadyGet.includes('WIC');
    const onAppleHealth = alreadyGet.includes('Apple Health (Medicaid)');
    const onTanf = alreadyGet.includes('TANF (cash assistance)');
    const hasBabyOrYoungChild = people.includes('Pregnant or had a baby in the last year') || people.includes('Child under 5');
    const hasSchoolChild = people.includes('Child in school (K-12)');
    const hasOlderAdult = people.includes('Age 60 or older');

    if (programId === 'basic_food') {
        if (onBasicFood) {
            return result('have', 'You said your household already gets Basic Food.');
        }
        const fits = incomeFits(income, UNDER_200);
        if (fits === 'yes') {
            return result('likely', 'Your income is under the Basic Food limit for your household size.');
        }
        if (fits === 'unknown') {
            return result('maybe', 'Basic Food has an income limit. Applying is the only way to know for sure.');
        }
        return result('no', 'Your income is over the Basic Food limit for your household size.');
    }

    if (programId === 'fap') {
        if (onBasicFood) {
            return result('no', 'Your household already gets food benefits.');
        }
        if (incomeFits(income, UNDER_200) === 'no') {
            return result('no', 'Your income is over the limit for food benefits.');
        }
        return result('maybe', 'Only for some immigrants who cannot get federal SNAP. Applying for Basic Food checks this for you.');
    }

    if (programId === 'wic') {
        if (onWic) {
            return result('have', 'You said your household already gets WIC.');
        }
        if (!hasBabyOrYoungChild) {
            return result('no', 'WIC is for people who are pregnant or had a baby recently, and children under 5.');
        }
        const why = 'Someone in your home is pregnant, had a baby recently, or is under 5.';
        if (onBasicFood || onAppleHealth || onTanf) {
            return result('likely', why, 'You get Basic Food, Apple Health or TANF, so you meet the income rule.');
        }
        const fits = incomeFits(income, UNDER_185);
        if (fits === 'yes') {
            return result('likely', why, 'Your income is under the WIC limit.');
        }
        if (fits === 'unknown') {
            return result('maybe', why, 'WIC has an income limit.');
        }
        return result('no', 'Your income is over the WIC limit.');
    }

    if (programId === 'sun_bucks') {
        if (!hasSchoolChild) {
            return result('no', 'SUN Bucks is for school-age children.');
        }
        if (onBasicFood || onTanf) {
            return result('likely', 'Children 8 to 18 in Basic Food or TANF households usually get it automatically.');
        }
        const fits = incomeFits(income, UNDER_185);
        if (fits === 'yes') {
            return result('likely', 'Your income fits free or reduced-price school meals, which qualifies children.');
        }
        if (fits === 'unknown') {
            return result('maybe', 'It depends on whether your children get free or reduced-price school meals.');
        }
        return result('no', 'Your income is over the limit for free or reduced-price school meals.');
    }

    if (programId === 'sfmnp' || programId === 'meals_on_wheels') {
        if (!hasOlderAdult) {
            return result('no', 'This program is for adults 60 and older.');
        }
        const inKingCounty = livesInKingCounty(zip);
        if (inKingCounty === 'no') {
            return result('no', 'This program is only for King County residents.');
        }
        if (programId === 'meals_on_wheels') {
            //We don't ask whether someone has trouble shopping or cooking, so this is always a maybe
            return result('maybe', 'For adults 60 and older in King County who have trouble shopping or cooking.');
        }
        const fits = incomeFits(income, UNDER_185);
        if (fits === 'no') {
            return result('no', 'Your income is over the limit for this program.');
        }
        if (fits === 'yes' && inKingCounty === 'yes') {
            return result('likely', 'Someone in your home is 60 or older, and your income is under the limit.');
        }
        return result('maybe', 'For King County adults 60 and older with lower incomes.');
    }

    if (programId === 'market_match' || programId === 'produce_match') {
        if (onBasicFood) {
            return result('likely', 'You get Basic Food, so you can use this with your EBT card.');
        }
        if (matchProgram('basic_food', answers).group !== 'no') {
            return result('maybe', 'Once you get Basic Food, you can use this with your EBT card.');
        }
        return result('no', 'Only for people who get Basic Food.');
    }

    if (programId === 'fresh_bucks') {
        const inSeattle = livesInSeattle(zip);
        if (inSeattle === 'no') {
            return result('no', 'Fresh Bucks is only for people who live in Seattle.');
        }
        //Fresh Bucks allows for incomes up to 80% of an area median, higher than our top range
        if (inSeattle === 'yes' && incomeFits(income, UNDER_200) === 'yes') {
            return result('likely', 'You live in Seattle and your income is under the limit.', 'New people are picked from a waitlist.');
        }
        return result('maybe', 'For Seattle residents with incomes up to 80% of the area median.', 'New people are picked from a waitlist.');
    }

    return result('maybe', 'Check the official page to see if you qualify.');
}

export function buildPlan(programs, answers) {
    const plan = { start: null, have: [], likely: [], maybe: [], no: [] };
    for (const program of programs) {
        const match = matchProgram(program.id, answers);
        plan[match.group].push({ program: program, reasons: match.reasons });
    }

    const basicFood = [...plan.likely, ...plan.maybe].find((item) => item.program.id === 'basic_food');
    plan.start = basicFood || plan.likely[0] || null;
    if (plan.start) {
        plan.likely = plan.likely.filter((item) => item !== plan.start);
        plan.maybe = plan.maybe.filter((item) => item !== plan.start);
    }
    return plan;
}

export function startingZip(answers) {
    const where = answers[5];
    if (where && where.zip && isFiveDigits(where.zip.trim())) {
        return where.zip.trim();
    }
    if (where && where.location) {
        let nearest = '';
        let nearestMiles = Infinity;
        for (const zip of Object.keys(ZIP_CENTERS)) {
            const miles = milesBetween(where.location, ZIP_CENTERS[zip]);
            if (miles < nearestMiles) {
                nearest = zip;
                nearestMiles = miles;
            }
        }
        return nearest;
    }
    return '';
}

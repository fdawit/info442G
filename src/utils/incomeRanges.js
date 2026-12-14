//Works out the four income ranges from the household size info gathered in Q1

import { POVERTY_GUIDELINES } from '../data/povertyGuidelines';
import { PREFER_NOT_TO_SAY } from '../data/questions';

export function hasIncomeFigures() {
  return Object.keys(POVERTY_GUIDELINES).length === 8;
}

function householdSize(sizeAnswer) {
  if (sizeAnswer === '8 or more') {
    return 8;
  }
  return Number(sizeAnswer);
}

export function monthlyLimit(size, percent) {
  const monthly = (POVERTY_GUIDELINES[size] / 12) * (percent / 100);
  return Math.round(monthly / 10) * 10;
}

function dollars(amount) {
  return '$' + amount.toLocaleString('en-US');
}

//A = under 130%, B = 130% to 185%, C = 185% to 200%, D = over 200%
//Each range includes its top amount and starts $1 above the range before it so that every income figure can fit inside exactly one range
export function getIncomeOptions(sizeAnswer) {
  const size = householdSize(sizeAnswer);
  if (!POVERTY_GUIDELINES[size]) {
    return [];
  }
  const at130 = monthlyLimit(size, 130);
  const at185 = monthlyLimit(size, 185);
  const at200 = monthlyLimit(size, 200);
  return [
    { value: 'A', label: dollars(at130) + ' or less a month' },
    { value: 'B', label: dollars(at130 + 1) + ' to ' + dollars(at185) + ' a month' },
    { value: 'C', label: dollars(at185 + 1) + ' to ' + dollars(at200) + ' a month' },
    { value: 'D', label: 'Over ' + dollars(at200) + ' a month' },
    { value: PREFER_NOT_TO_SAY, label: 'Prefer not to say' },
  ];
}

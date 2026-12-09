//The five questions of the BEC will be housed here

export const BASIC_FOOD = 'Basic Food (SNAP/EBT)';
export const PREFER_NOT_TO_SAY = 'unknown';

export const QUESTIONS = {
  1: {
    number: 1,
    text: 'How many people live with you and share food, including you?',
    kind: 'single',
    answers: ['1', '2', '3', '4', '5', '6', '7', '8 or more'],
  },
  2: {
    number: 2,
    text: 'About how much does your household make each month before taxes?',
    kind: 'income',
  },
  3: {
    number: 3,
    text: 'Does anybody in your home fit any of these? (choose any)',
    kind: 'multiple',
    answers: [
      'Pregnant or had a baby in the last year',
      'Child under 5',
      'Child in school (K-12)',
      'Age 60 or older',
      'None of these',
    ],
    noneAnswer: 'None of these',
  },
  4: {
    number: 4,
    text: 'Does anyone in your home already get any of these? (choose any)',
    kind: 'multiple',
    answers: [
      BASIC_FOOD,
      'WIC',
      'Apple Health (Medicaid)',
      'TANF (cash assistance)',
      'None of these',
    ],
    noneAnswer: 'None of these',
  },
  5: {
    number: 5,
    text: 'Where do you live? (optional)',
    kind: 'location',
  },
};

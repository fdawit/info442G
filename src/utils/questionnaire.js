//Rules for moving trhough the BEC

export function getPath(incomeAvailable = true) {
  if (!incomeAvailable) {
    return [1, 3, 4, 5];
  }
  return [1, 2, 3, 4, 5];
}

export function hasAnswer(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (value && typeof value === 'object') {
    return Boolean(value.location) || (value.zip || '').trim() !== '';
  }
  return value !== undefined && value !== null && value !== '';
}

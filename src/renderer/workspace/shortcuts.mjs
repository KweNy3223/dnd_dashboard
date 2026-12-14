export const SECTION_ROUTES = {
  table: '/',
  campaigns: '/campaigns',
  generators: '/generators',
  trials: '/trials',
  prices: '/prices',
  calculator: '/calculator',
  rules: '/rules',
  settings: '/settings',
};

export const DEFAULT_SHORTCUTS = {
  search: 'Ctrl+KeyK',
  addModule: 'Alt+KeyM',
  roll: 'Alt+KeyD',
  timer: 'Alt+KeyT',
  table: 'Alt+Digit1',
  campaigns: 'Alt+Digit2',
  generators: 'Alt+Digit3',
  trials: 'Alt+Digit4',
  prices: 'Alt+Digit5',
  calculator: 'Alt+Digit6',
  rules: 'Alt+Digit7',
  settings: 'Alt+Digit8',
};

const keyPattern = /^(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2]))$/;
const shortcutPattern = /^(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Meta\+)?(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2]))$/;

export function validShortcut(value) {
  return value === null || (typeof value === 'string' && value.includes('+') && shortcutPattern.test(value));
}

export function shortcutFromEvent(event) {
  if (!keyPattern.test(event.code) || event.getModifierState?.('AltGraph')) return null;
  const keys = [];
  if (event.ctrlKey) keys.push('Ctrl');
  if (event.altKey) keys.push('Alt');
  if (event.shiftKey) keys.push('Shift');
  if (event.metaKey) keys.push('Meta');
  return keys.length ? [...keys, event.code].join('+') : null;
}

export function shortcutLabel(value) {
  return value?.replace(/\b(?:Key|Digit)(?=[A-Z0-9])/g, '').replaceAll('+', ' + ');
}

export function matchTerms(query, ...values) {
  const normalize = value => String(value ?? '').toLocaleLowerCase().replaceAll('ё', 'е');
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const haystack = normalize(values.join(' '));
  return words.every(word => haystack.includes(word));
}

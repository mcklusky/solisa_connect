// HR_ADMINISTRATOR -> "HR Administrator": two-letter words are acronyms.
export function roleLabel(name) { return name.split('_').map((word) => word.length === 2 ? word : word[0] + word.slice(1).toLowerCase()).join(' '); }

/** Shows an IBAN in groups of 4 characters, whatever spacing was typed. Anything empty stays empty. */
export function formatIban(value?: string): string {
  const compact = (value || '').replace(/\s+/g, '').toUpperCase();
  return compact.replace(/(.{4})(?=.)/g, '$1 ');
}

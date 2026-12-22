/** « 3 factures envoyées »: every word of the phrase takes the plural from 2 on (French: 0 and 1 stay singular). */
export function plural(count: number, phrase: string): string {
  const words = count > 1 ? phrase.split(' ').map(word => word + 's').join(' ') : phrase;
  return `${count} ${words}`;
}

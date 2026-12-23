/** The studio section and invoice filter kept in the URL hash, e.g. « #facturation/retard ». */

export type Route = { section: string; filter: string };

const sectionHashes: Record<string, string> = {
  overview: '', project: 'projets', gain: 'gains', contact: 'contacts', invoice: 'facturation', expense: 'depenses', backup: 'sauvegardes',
};
const filterHashes: Record<string, string> = {
  all: '', unsent: 'non-envoyees', due: 'a-encaisser', late: 'retard', paid: 'payees', fictive: 'hors-declaration',
};

const keyOf = (table: Record<string, string>, hash: string) => Object.keys(table).find(key => table[key] && table[key] === hash);

/** Unknown or empty hashes give the overview, unknown filters give « all ». */
export function parseRoute(hash: string): Route {
  const [sectionHash, filterHash = ''] = hash.replace(/^#/, '').split('/');
  const section = keyOf(sectionHashes, sectionHash) || 'overview';
  return { section, filter: section === 'invoice' ? keyOf(filterHashes, filterHash) || 'all' : 'all' };
}

/** The hash for a route, empty for the overview. */
export function routeHash({ section, filter }: Route): string {
  const base = sectionHashes[section] || '';
  if (!base) return '';
  const extra = section === 'invoice' ? filterHashes[filter] : '';
  return `#${base}${extra ? `/${extra}` : ''}`;
}

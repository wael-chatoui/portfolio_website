/** The studio section, the invoice filter and the open invoice, kept in the URL hash: « #facturation/retard », « #facturation/facture/<id> ». */

/** What the page of one invoice shows: a created one, a new one (for a contact or not), an old PDF to import, the correction of a sent one, or a credit note to make on a paid one. */
export type InvoiceTarget = { page: 'open'; id: string } | { page: 'new'; contactId?: string } | { page: 'import' } | { page: 'correct'; id: string } | { page: 'credit'; id: string };
/** `invoice` is absent when a section or the list of invoices is shown. */
export type Route = { section: string; filter: string; invoice?: InvoiceTarget };

const sectionHashes: Record<string, string> = {
  overview: '', project: 'projets', gain: 'gains', contact: 'contacts', invoice: 'facturation', expense: 'depenses', backup: 'sauvegardes',
};
const filterHashes: Record<string, string> = {
  all: '', unsent: 'non-envoyees', due: 'a-encaisser', late: 'retard', paid: 'payees', unconfirmed: 'a-confirmer', fictive: 'hors-declaration',
};

const keyOf = (table: Record<string, string>, hash: string) => Object.keys(table).find(key => table[key] && table[key] === hash);

function parseInvoice([word, id, ...rest]: string[]): InvoiceTarget | undefined {
  if (rest.length || (id !== undefined && !/^[\w-]{1,64}$/.test(id))) return undefined;
  if (word === 'nouvelle') return id ? { page: 'new', contactId: id } : { page: 'new' };
  if (word === 'importer') return id ? undefined : { page: 'import' };
  if (!id) return undefined;
  return word === 'facture' ? { page: 'open', id } : word === 'rectifier' ? { page: 'correct', id } : word === 'avoir' ? { page: 'credit', id } : undefined;
}

function invoiceHash(target: InvoiceTarget): string {
  switch (target.page) {
    case 'open': return `facture/${target.id}`;
    case 'new': return target.contactId ? `nouvelle/${target.contactId}` : 'nouvelle';
    case 'import': return 'importer';
    case 'correct': return `rectifier/${target.id}`;
    case 'credit': return `avoir/${target.id}`;
  }
}

/** Unknown or empty hashes give the overview, unknown filters give « all ». */
export function parseRoute(hash: string): Route {
  const [sectionHash, ...rest] = hash.replace(/^#/, '').split('/');
  const section = keyOf(sectionHashes, sectionHash) || 'overview';
  if (section !== 'invoice') return { section, filter: 'all' };
  const invoice = parseInvoice(rest);
  return invoice ? { section, filter: 'all', invoice } : { section, filter: keyOf(filterHashes, rest[0] || '') || 'all' };
}

/** The hash for a route, empty for the overview. */
export function routeHash({ section, filter, invoice }: Route): string {
  const base = sectionHashes[section] || '';
  if (!base) return '';
  const extra = section !== 'invoice' ? '' : invoice ? invoiceHash(invoice) : filterHashes[filter];
  return `#${base}${extra ? `/${extra}` : ''}`;
}

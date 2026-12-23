// Order and filters of the project list. Pure, safe for client code.

type ProjectRecord = { id: string; data: Record<string, string> };

export type ProjectFilter = 'active' | 'all' | 'done';
export const projectFilters: { key: ProjectFilter; label: string }[] = [
  { key: 'active', label: 'En cours' }, { key: 'all', label: 'Tous' }, { key: 'done', label: 'Terminés' },
];

const statusOrder: Record<string, number> = { 'En cours': 0, 'À préciser': 1, 'En pause': 2, 'Terminé': 3 };
const priorityOrder: Record<string, number> = { Haute: 0, Normale: 1, Basse: 2 };
const rank = (table: Record<string, number>, value?: string) => table[value || ''] ?? Object.keys(table).length;
const finished = (record: ProjectRecord) => record.data.status === 'Terminé';

/** By situation (En cours, À préciser, En pause, Terminé), then priority. A project without a situation comes with « À préciser ». */
export function sortProjects<T extends ProjectRecord>(projects: T[]): T[] {
  const status = (record: T) => record.data.status ? rank(statusOrder, record.data.status) : statusOrder['À préciser'];
  return [...projects].sort((a, b) => status(a) - status(b) || rank(priorityOrder, a.data.priority) - rank(priorityOrder, b.data.priority)
    || (a.data.name || '').localeCompare(b.data.name || '', 'fr') || a.id.localeCompare(b.id));
}

export function filterProjects<T extends ProjectRecord>(projects: T[], filter: ProjectFilter): T[] {
  return filter === 'all' ? projects : projects.filter(record => finished(record) === (filter === 'done'));
}

/** The overview leaves out finished projects. */
export const overviewProjects = <T extends ProjectRecord>(projects: T[]): T[] => filterProjects(projects, 'active');

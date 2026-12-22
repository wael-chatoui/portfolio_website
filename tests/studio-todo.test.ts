import assert from 'node:assert/strict';
import test from 'node:test';
import { plural } from '../src/lib/studio-plural';
import { todoCount, todoList } from '../src/lib/studio-todo';
import { filterProjects, overviewProjects, sortProjects } from '../src/lib/studio-project-list';

const today = '2026-12-22';
const invoice = (id: string, data: Record<string, string>) => ({ id, kind: 'invoice', data: { name: id, invoiceNumber: id, issuedAt: '2026-11-01', declared: 'yes', status: 'Non payé', amount: '100', dueDate: '2026-12-30', ...data } });

test('plural agrees every word', () => {
  assert.equal(plural(3, 'facture envoyée'), '3 factures envoyées');
  assert.equal(plural(1, 'facture envoyée'), '1 facture envoyée');
  assert.equal(plural(0, 'facture'), '0 facture');
  assert.equal(plural(2, 'jour'), '2 jours');
});

test('todoList gathers late and unsent invoices and due actions', () => {
  const records: { id: string; kind: string; data: Record<string, string> }[] = [
    invoice('F1', { dueDate: '2026-12-10', client: 'Atelier' }),
    invoice('F2', { dueDate: '2026-12-01' }),
    invoice('F3', { unsent: 'yes' }),
    invoice('F4', {}),
    invoice('F5', { declared: '', dueDate: '2026-01-01' }),
    invoice('F6', { status: 'Payé', dueDate: '2026-01-01' }),
    { id: 'p1', kind: 'project', data: { name: 'P', nextDate: '2026-12-25', next: 'Appeler' } },
    { id: 'p2', kind: 'project', data: { name: 'Q', nextDate: '2027-02-01' } },
  ];
  const todo = todoList(records, today);
  assert.deepEqual(todo.late.map(i => [i.number, i.days]), [['F2', 21], ['F1', 12]]);
  assert.deepEqual(todo.unsent.map(i => i.number), ['F3']);
  assert.deepEqual(todo.dated.map(i => i.id), ['p1']);
  assert.equal(todoCount(todo), 4);
});

test('todoList ignores a replaced invoice', () => {
  const records = [invoice('A', { dueDate: '2026-12-01' }), invoice('B', { dueDate: '2026-12-01', replacesInvoiceId: 'A' })];
  assert.deepEqual(todoList(records, today).late.map(i => i.id), ['B']);
});

const project = (id: string, status: string, priority: string) => ({ id, data: { name: id, status, priority } });
test('projects sort by situation then priority and filter', () => {
  const list = [project('a', 'Terminé', 'Haute'), project('b', 'En pause', 'Haute'), project('c', 'En cours', 'Basse'), project('d', 'En cours', 'Haute'), project('e', '', 'Normale'), project('f', 'À préciser', 'Haute')];
  assert.deepEqual(sortProjects(list).map(p => p.id), ['d', 'c', 'f', 'e', 'b', 'a']);
  assert.deepEqual(filterProjects(list, 'done').map(p => p.id), ['a']);
  assert.equal(filterProjects(list, 'all').length, 6);
  assert.equal(overviewProjects(list).length, 5);
});

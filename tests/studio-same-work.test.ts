import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { sameWork } from '../src/lib/studio-same-work';
import { todoCount, todoList } from '../src/lib/studio-todo';
import { trackingQuestion } from '../src/lib/studio-tracking-question';

// Fictional data only.
const line = (name: string, description = '') => JSON.stringify([{ name, description, quantity: '1', unitPrice: '300' }]);
const invoice = (id: string, data: Record<string, string> = {}) => ({ id, kind: 'invoice', data: {
  invoiceNumber: id, name: 'Maintenance', client: 'Atelier Équinoxe', clientId: 'c-1', serviceDate: '2026-11-30', items: line('Maintenance'), amount: '300.00',
  issuedAt: '2026-12-01T10:00:00Z', issueDate: '2026-12-01', dueDate: '2026-12-31', status: 'Non payé', declared: 'yes', ...data } });
const paid = { status: 'Payé', paidAt: '2026-12-10' };
const found = (item: ReturnType<typeof invoice>, ...others: ReturnType<typeof invoice>[]) => sameWork(item, [item, ...others]).map(other => other.id);

describe('the same work billed twice', () => {
  test('same client, same day of service, same first line; the client is known by its id or by its name', () => {
    assert.deepEqual(found(invoice('B'), invoice('A')), ['A']);
    assert.deepEqual(found(invoice('B', { clientId: '', client: 'ATELIER equinoxe' }), invoice('A')), ['A']);
    assert.deepEqual(found(invoice('B', { items: line('MAINTENANCE', 'Annule et remplace la facture A') }), invoice('A')), ['A']);
    assert.deepEqual(found(invoice('B'), invoice('A'), invoice('P', paid)), ['P', 'A']);
  });
  test('another day, another line, another client or no day of service is another work', () => {
    const others: Record<string, string>[] = [{ serviceDate: '2026-10-31' }, { items: line('Formation') }, { clientId: 'c-2', client: 'Autre' }];
    for (const other of others) assert.deepEqual(found(invoice('B'), invoice('A', other)), [], JSON.stringify(other));
    assert.deepEqual(found(invoice('B', { serviceDate: '' }), invoice('A', { serviceDate: '' })), []);
  });
  test('a linked correction, a replaced invoice, a draft and one out of the declaration do not count twice', () => {
    assert.deepEqual(found(invoice('new', { issuedAt: '', replacesInvoiceId: 'A' }), invoice('A')), []);
    assert.deepEqual(found(invoice('A'), invoice('B', { replacesInvoiceId: 'A' })), []);
    assert.deepEqual(found(invoice('C'), invoice('A'), invoice('B', { replacesInvoiceId: 'A' })), ['B']);
    assert.deepEqual(found(invoice('B'), invoice('A', { issuedAt: '' }), invoice('F', { declared: '' })), []);
  });
});

describe('the question before a payment or a declaration', () => {
  const ask = (item: ReturnType<typeof invoice>, update: 'payment' | 'declaration', value: string, ...others: ReturnType<typeof invoice>[]) => trackingQuestion(item, [item, ...others], update, value);
  test('nothing is asked when nothing can go wrong', () => {
    assert.equal(ask(invoice('A'), 'payment', 'Payé'), '');
    assert.equal(ask(invoice('A'), 'payment', 'Payé', invoice('B')), '');
    assert.equal(ask(invoice('A', paid), 'payment', 'Payé', invoice('B', paid)), '', 'a new date for a payment already counted');
    assert.equal(ask(invoice('A', { declared: '' }), 'declaration', 'yes'), '');
    assert.equal(ask(invoice('A', { paymentUnconfirmed: 'yes' }), 'payment', 'Non payé'), '');
  });
  test('a second payment for the same work is asked for, paid or counted again', () => {
    assert.match(ask(invoice('B'), 'payment', 'Payé', invoice('A', paid)), /^A est déjà payée pour le même travail\. As-tu reçu un deuxième paiement/);
    assert.match(ask(invoice('B', { ...paid, declared: '' }), 'declaration', 'yes', invoice('A', paid)), /^A est déjà payée/);
  });
  test('one question only: the twin comes before the sending, and says both', () => {
    const question = ask(invoice('B', { unsent: 'yes' }), 'payment', 'Payé', invoice('A', paid));
    assert.match(question, /^A est déjà payée.*marquée comme envoyée/);
    assert.equal(ask(invoice('B', { unsent: 'yes' }), 'payment', 'Payé'), 'Marquer B comme envoyée ? Elle ne pourra plus être modifiée.');
    assert.equal(ask(invoice('B', { unsent: 'yes' }), 'payment', 'Non payé'), 'Marquer B comme envoyée ? Elle ne pourra plus être modifiée.');
  });
  test('erasing a payment day and leaving the revenue are asked for', () => {
    assert.equal(ask(invoice('A', paid), 'payment', 'Non payé'), 'Remettre A en non payée ? Sa date d’encaissement (10/12/2026) sera effacée.');
    assert.match(ask(invoice('A'), 'declaration', ''), /^Ne plus compter A \?.*un paiement reçu se déclare toujours/);
    assert.match(ask(invoice('A', { declared: '' }), 'payment', 'Payé'), /^A est hors déclaration : ce paiement ne sera pas compté/);
  });
});

describe('what is left to do', () => {
  const today = '2026-12-22';
  test('an unsent invoice for a work already paid comes first, until the other one no longer counts', () => {
    const list = (other: Record<string, string>) => todoList([invoice('A', { unsent: 'yes', serviceDate: '2026-10-01' }), invoice('B', { unsent: 'yes' }), invoice('P', other)], today).unsent.map(item => [item.id, item.twin]);
    assert.deepEqual(list(paid), [['B', 'P'], ['A', undefined]]);
    assert.deepEqual(list({}), [['A', undefined], ['B', undefined]]);
    assert.deepEqual(list({ ...paid, declared: '' }), [['A', undefined], ['B', undefined]]);
    assert.deepEqual(todoList([invoice('B', { dueDate: '2026-12-15' }), invoice('P', paid)], today).late.map(item => [item.id, item.twin]), [['B', 'P']], 'nor chased without a look');
  });
  test('a payment to confirm is something to do, declared or not, unless the invoice was replaced', () => {
    const asked = { paymentUnconfirmed: 'yes', declared: '' };
    const todo = todoList([invoice('A', asked), invoice('B', { ...asked, declared: 'yes' }), invoice('C', asked), invoice('D', { replacesInvoiceId: 'C', ...paid })], today);
    assert.deepEqual(todo.unconfirmed.map(item => item.id), ['A', 'B']);
    assert.equal(todoCount(todoList([invoice('A', asked)], today)), 1);
  });
});

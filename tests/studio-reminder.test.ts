import assert from 'node:assert/strict';
import test from 'node:test';
import { lastReminder, reminderDates, reminderMailto, reminderMessage, withReminder } from '../src/lib/studio-reminder';

const invoice = { invoiceNumber: 'F-2026-012', issueDate: '2026-11-01', dueDate: '2026-12-01', amount: '1200.50', iban: 'FR76 3000 6000 0112 3456 7890 189', seller: 'Wael Chatoui', client: 'Acme', clientEmail: 'compta@acme.fr' };

test('the French message holds every fact of the invoice', () => {
  const { subject, body, language } = reminderMessage(invoice, '2026-12-21');
  assert.equal(language, 'fr');
  assert.equal(subject, 'Facture F-2026-012 : rappel de paiement');
  for (const part of ['F-2026-012', '01/11/2026', '01/12/2026', '20 jours de retard', 'FR76 3000 6000 0112 3456 7890 189']) assert.ok(body.includes(part), part);
  assert.match(body, /1\s200,50\s€/);
  assert.ok(body.endsWith('Cordialement,\nWael Chatoui'));
});

test('the English message follows the language of the invoice', () => {
  const { subject, body } = reminderMessage({ ...invoice, language: 'en' }, '2026-12-02');
  assert.equal(subject, 'Invoice F-2026-012: payment reminder');
  assert.ok(body.startsWith('Hello,'));
  assert.ok(body.includes('1 day late'));
  assert.ok(body.includes('1 Dec 2026'));
  assert.ok(body.endsWith('Kind regards,\nWael Chatoui'));
});

test('a missing IBAN or amount leaves no empty line or hole', () => {
  const { body } = reminderMessage({ ...invoice, iban: '', amount: '' }, '2026-12-21');
  assert.ok(!body.includes('IBAN'));
  assert.ok(!body.includes('\n\n\n'));
  assert.ok(!body.includes(', ,'));
});

test('the mailto link carries the subject and the body, and needs a valid address', () => {
  const message = reminderMessage(invoice, '2026-12-21');
  const link = reminderMailto(invoice.clientEmail, message)!;
  assert.ok(link.startsWith('mailto:compta@acme.fr?subject='));
  assert.equal(new URLSearchParams(link.split('?')[1]).get('body'), message.body);
  assert.equal(reminderMailto('', message), null);
  assert.equal(reminderMailto('pas un mail', message), null);
});

test('the reminder history is sorted, deduplicated and tolerant', () => {
  assert.deepEqual(reminderDates({}), []);
  assert.deepEqual(reminderDates({ reminderHistory: 'oops' }), []);
  assert.deepEqual(reminderDates({ reminderHistory: '["2026-12-12","2026-12-05","2026-12-12","2026-02-30",3]' }), ['2026-12-05', '2026-12-12']);
  assert.equal(withReminder({ reminderHistory: '["2026-12-12"]' }, '2026-12-05'), '["2026-12-05","2026-12-12"]');
  assert.equal(withReminder({}, '2026-12-12'), '["2026-12-12"]');
  assert.equal(lastReminder({ reminderHistory: '["2026-12-05","2026-12-12"]' }), '2026-12-12');
  assert.equal(lastReminder({}), '');
});

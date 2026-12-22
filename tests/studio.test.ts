import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean, configured, devAuthEnabled, emailMatches, fields, makeSession, sameOrigin, validSession } from '../src/lib/studio';

process.env.STUDIO_EMAIL = 'proprietaire@exemple.test';
process.env.STUDIO_SESSION_SECRET = 'only-a-fictitious-test-session-signing-secret';
const withDevAuth = (run: () => void) => {
  const before = { dev: process.env.STUDIO_DEV_AUTH, vercel: process.env.VERCEL, env: process.env.NODE_ENV };
  process.env.STUDIO_DEV_AUTH = '1'; delete process.env.VERCEL;
  try { run(); } finally {
    for (const [key, value] of [['STUDIO_DEV_AUTH', before.dev], ['VERCEL', before.vercel]] as const) { if (value === undefined) delete process.env[key]; else process.env[key] = value; }
    (process.env as Record<string, string | undefined>).NODE_ENV = before.env;
  }
};

test('the local session works only with STUDIO_DEV_AUTH, never in production or on Vercel', () => {
  assert.equal(devAuthEnabled(), false);
  assert.throws(() => makeSession());
  assert.equal(validSession('1.' + 'a'.repeat(48) + '.' + 'b'.repeat(64)), false);
  withDevAuth(() => {
    assert.equal(devAuthEnabled(), true);
    const token = makeSession();
    assert.equal(validSession(token), true);
    process.env.VERCEL = '1';
    assert.equal(devAuthEnabled(), false);
    assert.equal(validSession(token), false);
    delete process.env.VERCEL;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    assert.equal(validSession(token), false);
    assert.throws(() => makeSession());
  });
});
test('local sessions are signed, expire, and do not accept tampering', () => withDevAuth(() => {
  assert.equal(configured(), true);
  const token = makeSession();
  assert.equal(validSession(token), true);
  assert.equal(validSession(token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a')), false);
  assert.equal(validSession('0.' + token.split('.').slice(1).join('.')), false);
  assert.equal(validSession(), false);
}));
test('only the configured email is accepted and changing the owner invalidates old sessions', () => withDevAuth(() => {
  const oldSession = makeSession();
  assert.equal(emailMatches(' PROPRIETAIRE@Exemple.test '), true);
  assert.equal(emailMatches('someone@example.com'), false);
  assert.equal(emailMatches(''), false);
  process.env.STUDIO_EMAIL = 'autre@exemple.test';
  try { assert.equal(validSession(oldSession), false); } finally { process.env.STUDIO_EMAIL = 'proprietaire@exemple.test'; }
  delete process.env.STUDIO_EMAIL;
  try { assert.equal(emailMatches(''), false); assert.equal(emailMatches('autre@exemple.test'), false); } finally { process.env.STUDIO_EMAIL = 'proprietaire@exemple.test'; }
}));
test('invalid amounts and missing names cannot be saved', () => {
  assert.equal(clean('invoice', { name: 'Test', amount: '-5' }), null);
  assert.equal(clean('invoice', { name: 'Test', amount: '1,234' }), null);
  assert.equal(clean('project', { name: '  ' }), null);
  assert.equal(clean('invoice', { name: ' Test ', amount: '12,50', surprise: 'ignored' })?.name, 'Test');
  assert.equal(clean('invoice', { name: 'Test', amount: '12,50' })?.amount, '12,50');
  assert.equal(clean('invoice', { name: 'Test', amountBeforeTax: '100', vat: '20', amount: '119' }), null);
  assert.equal(clean('invoice', { name: 'Test', amountBeforeTax: '100', vat: '20', amount: '120' })?.amount, '120');
  assert.equal(Object.hasOwn(clean('invoice', { name: 'Test', surprise: 'ignored' })!, 'surprise'), false);
});
test('writes accept only matching request origin', () => {
  assert.equal(sameOrigin(new Request('https://example.com/api/studio', { headers: { origin: 'https://example.com' } })), true);
  assert.equal(sameOrigin(new Request('https://example.com/api/studio', { headers: { origin: 'https://other.example' } })), false);
  assert.equal(sameOrigin(new Request('https://example.com/api/studio')), false);
});
test('declaration tracking defaults to unchecked for older invoices and accepts only explicit supported values', () => {
  assert.equal(clean('invoice', { name: 'Ancienne facture' })?.declared, '');
  assert.equal(clean('invoice', { name: 'Facture', declared: 'yes' })?.declared, 'yes');
  assert.equal(clean('invoice', { name: 'Facture', declared: '' })?.declared, '');
  assert.equal(clean('invoice', { name: 'Facture', declared: 'no' }), null);
  assert.equal(clean('invoice', { name: 'Facture', declared: true }), null);
});
test('invoice send state only accepts an empty value or yes, and a valid send date', () => {
  assert.equal(clean('invoice', { name: 'Facture', unsent: 'yes' })?.unsent, 'yes');
  assert.equal(clean('invoice', { name: 'Facture' })?.unsent, '');
  assert.equal(clean('invoice', { name: 'Facture', unsent: 'no' }), null);
  assert.equal(clean('invoice', { name: 'Facture', sentAt: '30/11/2026' }), null);
});

test('backup cleaning retains the four replacement references and validates send history', () => {
  const refs = { replacesInvoiceId: '00000000-0000-0000-0000-000000000001', replacesInvoiceNumber: 'INV001', replacesInvoiceDate: '2020-02-01', replacesInvoiceDueDate: '' };
  const result = clean('invoice', { name: 'Rectificative', ...refs, sendHistory: '["2020-03-03","2020-03-01","2020-03-03"]' })!;
  for (const [field, value] of Object.entries(refs)) assert.equal(result[field], value);
  assert.equal(result.sendHistory, '["2020-03-01","2020-03-03"]');
  for (const sendHistory of ['invalid', '{}', '[1]', '["2020-02-30"]']) assert.equal(clean('invoice', { name: 'Test', sendHistory }), null);
});

test('new fields have explicit caps and rules', () => {
  const project = { name: 'Projet' };
  assert.equal(clean('project', { ...project, workedDays: '20,5' })?.workedDays, '20.5');
  assert.equal(clean('project', { ...project, workedDays: '20' })?.workedDays, '20');
  for (const workedDays of ['-1', 'beaucoup', '1,234', '1'.repeat(31)]) assert.equal(clean('project', { ...project, workedDays }), null);
  const achievements = JSON.stringify([{ date: '2026-11-02', text: 'Première version' }]);
  assert.equal(clean('project', { ...project, achievements })?.achievements, achievements);
  assert.equal(clean('project', { ...project, achievements: JSON.stringify([{ date: '2026-02-30', text: 'x' }]) }), null);
  assert.equal(clean('project', { ...project, achievements: 'x'.repeat(30001) }), null);
  for (const field of ['projectId', 'pdfFileId', 'pdfSha256', 'pdfDigest', 'issuedDigest']) {
    assert.equal(clean('invoice', { name: 'F', [field]: 'a'.repeat(300) })?.[field], 'a'.repeat(300));
    assert.equal(clean('invoice', { name: 'F', [field]: 'a'.repeat(301) }), null);
  }
  assert.equal(clean('contact', { name: 'C', driveFolder: 'a'.repeat(300) })?.driveFolder.length, 300);
  assert.equal(clean('contact', { name: 'C', driveFolder: 'a'.repeat(301) }), null);
  assert.ok(fields.invoice.includes('projectId') && fields.project.includes('workedDays') && fields.contact.includes('driveFolder'));
});

test('invoice reminder history is validated and sorted', () => {
  const refs = {};
  assert.equal(clean('invoice', { name: 'T', ...refs, reminderHistory: '["2020-03-03","2020-03-01","2020-03-03"]' })!.reminderHistory, '["2020-03-01","2020-03-03"]');
  for (const reminderHistory of ['invalid', '{}', '[1]', '["2020-02-30"]']) assert.equal(clean('invoice', { name: 'T', reminderHistory }), null);
});

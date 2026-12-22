import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentSequence, duplicateGroups, duplicateLosers, invoiceSeriesNumber, missingInvoiceNumbers, missingNumbersLabel, missingNumbersSummary, mustGiveUp, nextInvoiceNumber, pdfNumberPattern, pdfSeriesNumber, usedNumberKeys, type NumberedFile } from '../src/lib/studio-numbering';

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const records13 = range(1, 13).filter(number => number !== 10).map(number => `INV${String(number).padStart(3, '0')}`);
const pdfs22 = range(1, 22).map(number => `INV${String(number).padStart(3, '0')}.pdf`);

test('records up to INV013, PDFs up to INV022 and sequence 22 give INV023', () => {
  assert.equal(nextInvoiceNumber({ sequence: '22', lastNumber: 'INV022', recordNumbers: records13, pdfNames: pdfs22 }), 'INV023');
  assert.equal(nextInvoiceNumber({ sequence: 22, recordNumbers: [], pdfNames: [] }), 'INV023');
});
test('each source alone can raise the next number, and nothing is reused', () => {
  assert.equal(nextInvoiceNumber({ recordNumbers: [], pdfNames: [] }), 'INV001');
  assert.equal(nextInvoiceNumber({ sequence: '5', recordNumbers: ['INV009'], pdfNames: [] }), 'INV010');
  assert.equal(nextInvoiceNumber({ sequence: '5', recordNumbers: [], pdfNames: ['INV-0031.pdf'] }), 'INV032');
  assert.equal(nextInvoiceNumber({ sequence: '40', recordNumbers: ['INV009'], pdfNames: ['INV012.pdf'] }), 'INV041');
  assert.equal(nextInvoiceNumber({ sequence: 'abc', lastNumber: 'INV007', recordNumbers: [], pdfNames: [] }), 'INV008');
  assert.equal(nextInvoiceNumber({ recordNumbers: ['INV-0012', 'INV12'], pdfNames: [] }), 'INV013');
  assert.equal(nextInvoiceNumber({ sequence: '1000', recordNumbers: [], pdfNames: [] }), 'INV1001');
});
test('only PDF names of the INV series count', () => {
  for (const name of ['INV023.pdf', 'INV-023.pdf', 'INV1234.pdf']) assert.ok(pdfNumberPattern.test(name), name);
  for (const name of ['INV23.pdf', 'inv023.pdf', 'INV023 (copie).pdf', 'Facture INV050.pdf', 'INV023.pdf.pdf', 'INV023.PDF', 'INV--023.pdf', 'INV023.md', 'FAC023.pdf', 'INV000x.pdf']) {
    assert.ok(!pdfNumberPattern.test(name), name);
    assert.equal(pdfSeriesNumber(name), null, name);
  }
  assert.equal(pdfSeriesNumber('INV-0012.pdf'), 12);
  assert.equal(nextInvoiceNumber({ recordNumbers: [], pdfNames: ['INV999.docx', 'Facture INV050.pdf', 'INV23.pdf'] }), 'INV001');
});
test('numbers of another series are kept apart but still block duplicates', () => {
  assert.equal(invoiceSeriesNumber('INV-0012'), 12);
  assert.equal(invoiceSeriesNumber('FAC-0012'), null);
  assert.equal(invoiceSeriesNumber('n’importe quoi'), null);
  assert.equal(invoiceSeriesNumber(undefined), null);
  assert.equal(nextInvoiceNumber({ recordNumbers: ['FAC-050'], pdfNames: [] }), 'INV001');
  assert.ok(usedNumberKeys({ recordNumbers: ['FAC-050', 'INV-0012', ''], pdfNames: ['INV013.pdf'] }).has('FAC:50'));
  assert.ok(usedNumberKeys({ recordNumbers: ['INV-0012'], pdfNames: ['INV013.pdf'] }).has('INV:13'));
});
test('the series stops at 99999999', () => {
  assert.equal(nextInvoiceNumber({ recordNumbers: ['INV99999999'], pdfNames: [] }), null);
});
test('missing numbers of the series from 1 to the current sequence', () => {
  const sources = { sequence: '22', lastNumber: 'INV022', recordNumbers: records13, pdfNames: pdfs22.filter(name => name !== 'INV010.pdf' && name !== 'INV015.pdf') };
  assert.deepEqual(missingInvoiceNumbers(sources), ['INV010', 'INV015']);
  assert.equal(missingNumbersLabel(missingInvoiceNumbers(sources)), 'Factures à retrouver : INV010, INV015');
  assert.deepEqual(missingInvoiceNumbers({ sequence: '22', recordNumbers: records13, pdfNames: pdfs22 }), []);
  assert.deepEqual(missingInvoiceNumbers({ sequence: '0', recordNumbers: [], pdfNames: [] }), []);
  assert.deepEqual(missingInvoiceNumbers({ sequence: '3', recordNumbers: ['INV002'], pdfNames: [] }), ['INV001', 'INV003']);
  // A number found somewhere above the profile sequence raises the range.
  assert.deepEqual(missingInvoiceNumbers({ sequence: '1', recordNumbers: ['INV004'], pdfNames: [] }), ['INV001', 'INV002', 'INV003']);
  assert.equal(currentSequence({ sequence: '1', recordNumbers: ['INV004'], pdfNames: [] }), 4);
  assert.equal(missingNumbersLabel([]), '');
  assert.equal(missingNumbersLabel(range(1, 15).map(number => `INV${String(number).padStart(3, '0')}`)), 'Factures à retrouver : INV001, INV002, INV003, INV004, INV005, INV006, INV007, INV008, INV009, INV010, INV011, INV012 et 3 autres');
  assert.ok(missingInvoiceNumbers({ sequence: '99999999', recordNumbers: [], pdfNames: [] }).length <= 5000);
});
test('PDF names count as present even without a record', () => {
  assert.deepEqual(missingInvoiceNumbers({ sequence: '3', recordNumbers: [], pdfNames: ['INV001.pdf', 'INV-002.pdf'] }), ['INV003']);
});

const file = (id: string, number: string, createdTime: string, fileId = id): NumberedFile => ({ id, fileId, number, createdTime });
test('duplicates resolve by the smaller createdTime, then the smaller file id; the loser retries', () => {
  const older = file('a', 'INV030', '2026-12-01T10:00:00.000Z', 'f2');
  const newer = file('b', 'INV-030', '2026-12-01T10:00:00.500Z', 'f1');
  const alone = file('c', 'INV031', '2026-12-01T09:00:00.000Z');
  assert.equal(duplicateGroups([older, newer, alone]).length, 1);
  assert.deepEqual(duplicateLosers([older, newer, alone]).map(item => item.id), ['b']);
  assert.equal(mustGiveUp(newer, [older, newer, alone]), true);
  assert.equal(mustGiveUp(older, [older, newer, alone]), false);
  assert.equal(mustGiveUp(alone, [older, newer, alone]), false);
  const tie = [file('x', 'INV040', '2026-12-01T10:00:00.000Z', 'f9'), file('y', 'INV040', '2026-12-01T10:00:00.000Z', 'f3')];
  assert.deepEqual(duplicateLosers(tie).map(item => item.id), ['x']);
  const three = [...tie, file('z', 'INV040', '2026-11-01T00:00:00.000Z', 'f7')];
  assert.deepEqual(duplicateLosers(three).map(item => item.id).sort(), ['x', 'y']);
  assert.deepEqual(duplicateLosers([file('n', '', '2026-01-01T00:00:00.000Z'), file('m', '', '2026-01-02T00:00:00.000Z')]), []);
});
test('a losing file takes the next number, which is then distinct from the winner', () => {
  const winner = file('a', 'INV023', '2026-12-01T10:00:00.000Z');
  const loser = file('b', 'INV023', '2026-12-01T10:00:01.000Z');
  assert.equal(mustGiveUp(loser, [winner, loser]), true);
  assert.equal(nextInvoiceNumber({ sequence: '23', recordNumbers: ['INV023', 'INV023'], pdfNames: [] }), 'INV024');
});

test('the summary of missing numbers is singular or plural', () => {
  assert.equal(missingNumbersSummary(['INV010']), '1 numéro à retrouver');
  assert.equal(missingNumbersSummary(['INV010', 'INV015']), '2 numéros à retrouver');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { quoteFlowState, mergeQuoteBatch, matchRate, sameRateTerms, demoQuoteBatches, sortSidebarRates } from '../oms/quote-flow.js';
import { createQuoteQueryRunner } from '../oms/quote-query.js';
import * as model from '../oms/model.js';

const now = Date.now();
const rate = (id = 'A', extra = {}) => ({ id, carrierId: 'carrier', name: '标准方案', total: 10000, freight: 9000, accessorial: 1000, days: '3 个工作日', businessDays: [3, 3], expiresAt: now + 600000, ...extra });
const quote = (extra = {}) => ({ id: 'QT-1', rates: [], selectedRateId: 'A', acceptedRate: rate(), ...extra });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

test('no-result loading, completed empty, error, expiry and filtered selection are distinct states', () => {
  assert.equal(quoteFlowState(quote({ query: { status: 'loading' } }), false, now), 'loading');
  assert.equal(quoteFlowState(quote({ query: { status: 'complete' } }), false, now), 'empty');
  assert.equal(quoteFlowState(quote({ query: { status: 'error' } }), false, now), 'error');
  assert.equal(quoteFlowState(quote({ rates: [rate('A', { expiresAt: now - 1 })] }), false, now), 'expired');
  assert.equal(quoteFlowState(quote({ rates: [rate('B')], query: { status: 'loading' } }), false, now), 'collecting');
  assert.equal(quoteFlowState(quote({ rates: [rate('B')], query: { status: 'complete' } }), false, now), 'unavailable');
  assert.equal(quoteFlowState(quote({ rates: [rate('B')], query: { status: 'error' } }), false, now), 'uncertain');
  assert.equal(quoteFlowState(quote({ rates: [rate('A')], query: { status: 'loading' } }), false, now), 'valid');
});

test('reissued quote IDs match by unambiguous carrier/service identity, not just carrier name', () => {
  const old = rate('old');
  assert.equal(matchRate(old, [rate('new')]).id, 'new');
  assert.equal(sameRateTerms(old, rate('new', { expiresAt: now + 999999 })), true);
  assert.equal(matchRate(old, [rate('economy', { name: '经济方案' })]), null);
  assert.equal(matchRate(old, [rate('new-1'), rate('new-2')]), null);
  assert.equal(matchRate(old, [rate('old'), rate('new')]).id, 'old');
  assert.equal(matchRate(rate('old', { carrierName: 'Carrier A', provider: {} }), [rate('new', { carrierName: 'Carrier B', provider: {} })]), null);
});

test('price, fees and transit changes require confirmation even when total or supplier ID stays the same', () => {
  const old = rate();
  for (const update of [{ total: 11000 }, { freight: 8000, accessorial: 2000 }, { days: '4 个工作日', businessDays: [4, 4] }, { deliveryDate: '2099-01-10' }]) {
    const changed = rate('A', update);
    assert.equal(sameRateTerms(old, changed), false);
    assert.equal(quoteFlowState(quote({ rates: [changed] })), 'changed');
  }
});

test('late cheaper offers never replace explicit selection and batch merging never mutates accepted snapshots', () => {
  const old = quote({ rates: [rate()], query: { id: 'round', status: 'loading' } });
  const before = structuredClone(old);
  const next = mergeQuoteBatch(old, [rate('cheap', { carrierId: 'other', total: 5000 }), rate('cheap', { carrierId: 'other', total: 4500 })]);
  assert.equal(next.selectedRateId, 'A'); assert.equal(next.rates.length, 2); assert.equal(next.rates[1].total, 4500);
  assert.deepEqual(old, before);
  const changed = mergeQuoteBatch(old, [rate('A', { total: 12000 })]);
  assert.equal(changed.acceptedRate.total, 10000); assert.equal(quoteFlowState(changed), 'changed');
});

test('demo scenarios preserve source offers and make original missing distinct from partial timeout', () => {
  const rates = [rate(), rate('B', { name: '加急方案' }), rate('C', { carrierId: 'other' })], before = structuredClone(rates);
  assert.equal(demoQuoteBatches(rates, rate(), 'missing').flat().some(r => r.id === 'A'), false);
  assert.equal(demoQuoteBatches(rates, rate(), 'changed').flat().find(r => r.id === 'A').total, 13500);
  assert.equal(demoQuoteBatches(rates, rate(), 'empty').length, 0);
  assert.equal(demoQuoteBatches(rates, rate(), 'partial').flat().some(r => r.id === 'A'), false);
  assert.deepEqual(rates, before);
});

function withState(action) {
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  try { return action(); } finally { delete globalThis.localStorage; }
}

test('round tokens reject stale responses, retain details, and allow selecting an early valid offer', () => withState(() => {
  let saved = model.saveQuote(model.exampleShipment(), undefined, { originContact: '保留联系人', originReference: '保留提货码', originNotes: '保留备注' });
  saved = model.chooseRate(saved.id, saved.rates[0].id);
  const offers = structuredClone(saved.rates), first = model.beginQuoteQuery(saved.id), second = model.beginQuoteQuery(saved.id);
  assert.equal(model.appendQuoteBatch(saved.id, first.query.id, offers), null);
  assert.equal(model.finishQuoteQuery(saved.id, first.query.id), null);
  let next = model.appendQuoteBatch(saved.id, second.query.id, offers.slice(0, 1));
  assert.equal(model.quoteStatus(next), 'collecting');
  next = model.chooseRate(saved.id, next.rates[0].id);
  assert.equal(model.quoteStatus(next), 'valid');
  model.appendQuoteBatch(saved.id, second.query.id, offers.slice(1));
  const done = model.finishQuoteQuery(saved.id, second.query.id);
  assert.equal(done.selectedRateId, next.selectedRateId);
  assert.equal(done.details.originReference, '保留提货码'); assert.equal(done.details.originContact, '保留联系人'); assert.equal(done.details.originNotes, '保留备注');
}));

test('pricing edits invalidate in-flight responses while contact edits remain safe', () => withState(() => {
  let saved = model.saveQuote(model.exampleShipment());
  saved = model.chooseRate(saved.id, saved.rates[0].id);
  const offers = saved.rates, started = model.beginQuoteQuery(saved.id);
  model.updateQuote(saved.id, { details: { ...saved.details, originContact: '新联系人' } });
  assert(model.appendQuoteBatch(saved.id, started.query.id, offers.slice(0, 1)));
  model.updateQuote(saved.id, { shipment: { ...saved.shipment, origin: '94105' } });
  assert.equal(model.appendQuoteBatch(saved.id, started.query.id, offers.slice(1)), null);
  const ended = model.finishQuoteQuery(saved.id, started.query.id, '资料变化');
  assert.equal(model.quoteStatus(ended), 'stale'); assert.equal(ended.details.originContact, '新联系人');
}));

test('changed pricing basis requires renewed acceptance even when returned price stays identical', () => withState(() => {
  let saved = model.saveQuote(model.exampleShipment()); saved = model.chooseRate(saved.id, saved.rates[0].id);
  const offer = structuredClone(saved.rates[0]);
  model.updateQuote(saved.id, { shipment: { ...saved.shipment, origin: '94105' } });
  const started = model.beginQuoteQuery(saved.id);
  const next = model.appendQuoteBatch(saved.id, started.query.id, [offer]);
  assert.equal(model.quoteStatus(next), 'collecting');
  const finished = model.finishQuoteQuery(saved.id, started.query.id);
  assert.equal(model.quoteStatus(finished), 'changed');
  assert.equal(model.quoteStatus(model.chooseRate(saved.id, offer.id)), 'valid');
}));

test('reload recovery ends interrupted loading without discarding returned valid quotes or contacts', () => withState(() => {
  let saved = model.saveQuote(model.exampleShipment(), undefined, { destinationContact: '收货联系人' });
  saved = model.chooseRate(saved.id, saved.rates[0].id);
  const started = model.beginQuoteQuery(saved.id); model.appendQuoteBatch(saved.id, started.query.id, saved.rates.slice(0, 1));
  model.recoverQuoteQueries();
  const recovered = model.currentState().quotes.find(q => q.id === saved.id);
  assert.equal(recovered.query.status, 'error'); assert.equal(model.quoteStatus(recovered), 'uncertain');
  assert.equal(recovered.rates.length, 1); assert.equal(recovered.details.destinationContact, '收货联系人');
}));

test('runner cancellation prevents a slower old HTTP request from overwriting a newer query', async () => {
  let store = quote({ rates: [] }), sequence = 0;
  const responses = [];
  const runner = createQuoteQueryRunner({
    begin: () => store = { ...store, rates: [], query: { id: String(++sequence), status: 'loading' } },
    append: (_, round, rates) => store.query.id === round ? store = mergeQuoteBatch(store, rates) : null,
    finish: (_, round, error = '') => store.query.id === round ? store = { ...store, query: { ...store.query, status: error ? 'error' : 'complete' } } : null,
    changed() {}, getQuote: () => store, fetchProvider: () => new Promise(resolve => responses.push(resolve)), mapProvider: response => response
  });
  runner.start(store, { source: 'warp' }); runner.start(store, { source: 'warp' });
  responses[1]([rate('new', { total: 20000 })]); await sleep(1);
  responses[0]([rate('old', { total: 90000 })]); await sleep(1);
  assert.equal(store.rates[0].id, 'new'); assert.equal(store.rates[0].total, 20000); assert.equal(store.query.status, 'complete'); assert.equal(runner.running(store.id), false);
});

test('refresh invalidates prior selection until clean completion and sidebar sorting surfaces cheapest and fastest options', () => withState(() => {
  let saved = model.saveQuote(model.exampleShipment());
  saved = model.chooseRate(saved.id, saved.rates[0].id);
  const offers = structuredClone(saved.rates);
  const started = model.beginQuoteQuery(saved.id);
  assert.equal(started.selectedRateId, '');
  assert.equal(started.acceptedRate.id, offers[0].id);
  assert.equal(model.quoteStatus(started), 'loading');
  assert.equal(model.bookOrder(saved.id), null);
  const mid = model.appendQuoteBatch(saved.id, started.query.id, offers);
  assert.equal(model.quoteStatus(mid), 'collecting');
  const finished = model.finishQuoteQuery(saved.id, started.query.id);
  assert.equal(model.quoteStatus(finished), 'valid');
  assert.equal(finished.selectedRateId, offers[0].id);

  const baseline = rate('base', { total: 55100, businessDays: [5, 7] });
  const cheapFaster = rate('abf', { total: 50900, businessDays: [3, 3] });
  const fastest = rate('fwdn', { total: 55200, businessDays: [1, 1] });
  const pricier = rate('xpo', { total: 64700, businessDays: [3, 4] });
  assert.deepEqual(sortSidebarRates([pricier, fastest, cheapFaster], 'smart', baseline).map(r => r.id), ['abf', 'fwdn', 'xpo']);
  assert.deepEqual(sortSidebarRates([pricier, fastest, cheapFaster], 'price', baseline).map(r => r.id), ['abf', 'fwdn', 'xpo']);
  assert.deepEqual(sortSidebarRates([pricier, cheapFaster, fastest], 'speed', baseline).map(r => r.id), ['fwdn', 'abf', 'xpo']);
}));

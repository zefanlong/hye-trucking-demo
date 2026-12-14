import test from 'node:test';
import assert from 'node:assert/strict';
import { canReorderOrder, prepareOrderReorder, exampleShipment, exampleCustomShipment, emptyCommodity, saveQuote, chooseRate, updateQuote, quoteStatus } from '../oms/model.js';

test('quick reorder is only offered for cancelled or rejected orders, not rejected change requests', () => {
  for (const status of ['cancelled', 'rejected']) assert.equal(canReorderOrder({ status, shipment: exampleShipment() }), true);
  for (const status of ['ready', 'picked', 'transit', 'delivered', 'awaiting_payment', 'inquiry']) {
    const order = { status, shipment: exampleShipment(), orderChange: { result: 'rejected' } };
    assert.equal(canReorderOrder(order), false);
    assert.equal(prepareOrderReorder(order), null);
  }
  assert.equal(canReorderOrder(null), false);
});

test('reorder copies effective shipment and contacts without stale schedule, quote, payment or tracking identity', () => {
  const source = { id: 'OLD', status: 'cancelled', quoteId: 'OLD-Q', rate: { total: 100, provider: { bookingHandle: 'OLD-BOOKING' } }, sandbox: true,
    shipment: exampleShipment('ftl'), proNumber: 'OLD-PRO', rebillPayments: { old: true }, trackingEvents: [],
    details: { originContact: '张三', originPhone: '+1 213 555 0101', originPhoneExtension: '123', originReference: 'PU-123', destinationNotes: '西门卸货', originOpensAt: '09:00', originClosesAt: '17:00', pickupEnd: '17:00', destinationDate: '2026-11-20', sandboxCheckout: true, supplierBooking: 'old' } };
  const before = structuredClone(source);
  const draft = prepareOrderReorder(source, 'metric');
  assert.equal(draft.sourceOrderId, source.id);
  assert.equal(draft.units, 'metric');
  assert.equal(draft.shipment.mode, 'ftl');
  assert.equal(draft.shipment.equipment, source.shipment.equipment);
  assert.equal(draft.shipment.pickupDate, '');
  assert.deepEqual(draft.shipment.items, source.shipment.items);
  assert.equal(draft.details.originPhoneExtension, '123');
  assert.equal(draft.details.originReference, 'PU-123');
  assert.equal(draft.details.destinationNotes, '西门卸货');
  assert.equal(draft.details.originOpensAt, '09:00');
  assert.equal(draft.details.destinationDate, undefined);
  assert.equal(draft.details.sandboxCheckout, undefined);
  assert.equal(draft.details.supplierBooking, undefined);
  for (const key of ['id', 'quoteId', 'rate', 'sandbox', 'proNumber', 'rebillPayments', 'trackingEvents']) assert.equal(draft[key], undefined);
  draft.shipment.items[0].quantity = 999;
  draft.details.originContact = '新联系人';
  assert.deepEqual(source, before);
});

test('custom reorder keeps one pickup, one delivery and all cargo associations as an independent editable request', () => {
  const source = { id: 'CUSTOM-OLD', status: 'rejected', units: 'metric', shipment: exampleCustomShipment(), details: {}, requirements: '一提一卸需求', inquiryContact: { contact: '客户', email: 'shipping@example.com', phone: '+1 213 555 0100' } };
  const before = structuredClone(source);
  const draft = prepareOrderReorder(source);
  for (const side of ['origin', 'destination']) {
    assert.equal(draft.shipment.stops[side].length, 1);
    assert.ok(draft.shipment.stops[side].every(stop => stop.date === ''));
  }
  for (const item of draft.shipment.items) {
    assert.ok(draft.shipment.stops.origin.some(stop => stop.id === item.originStopId));
    assert.ok(draft.shipment.stops.destination.some(stop => stop.id === item.destinationStopId));
  }
  assert.equal(draft.fields.requirements, source.requirements);
  assert.equal(draft.fields.contact, '客户');
  draft.shipment.stops.origin[0].contact = '新联系人';
  assert.deepEqual(source, before);
});


test('reused cargo remains quoted when form keys reorder, while real declaration changes require repricing', () => {
  const previousStorage = globalThis.localStorage;
  const storage = new Map();
  globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  try {
    const shipment = exampleShipment();
    shipment.items[0].commodities = [{ ...emptyCommodity(), description: '日用品', declaredValue: '100' }];
    const quote = saveQuote(shipment);
    chooseRate(quote.id, quote.rates[0].id);
    const reordered = structuredClone(shipment);
    reordered.items[0].commodities[0] = Object.fromEntries(Object.entries(reordered.items[0].commodities[0]).reverse());
    assert.equal(quoteStatus(updateQuote(quote.id, { shipment: reordered })), 'valid');
    const edited = structuredClone(reordered);
    edited.items[0].commodities[0].declaredValue = '200';
    assert.equal(quoteStatus(updateQuote(quote.id, { shipment: edited })), 'stale');
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});

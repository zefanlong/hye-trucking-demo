import test from 'node:test';
import assert from 'node:assert/strict';
import { orderListDates, sortOrderList } from '../oms/order-list.js';
import { zipTimeZone } from '../oms/map-data/zip-time-zones.js';
const order = (values = {}) => ({ id: 'A', status: 'ready', shipment: { origin: 'Los Angeles, CA 90001', destination: 'Chicago, IL 60601', pickupDate: '2026-11-25', pickupTime: '09:00' }, details: { pickupEnd: '17:00' }, rate: { businessDays: [2, 4] }, ...values });

test('delivery estimates use the latest quoted working day and explicit schedules take priority', () => {
  const dates = orderListDates(order());
  assert.equal(dates.pickup.date, '2026-11-25');
  assert.equal(dates.pickup.time, '09:00–17:00');
  assert.equal(dates.delivery.date, '2026-12-01');
  assert.equal(dates.delivery.endDate, '');
  assert.equal(dates.delivery.estimatedFromTransit, true);
  const range = orderListDates(order({ rate: { deliveryDate: ['2026-12-03', '2026-12-01'] } })).delivery;
  assert.equal(range.date, '2026-12-03');
  assert.equal(range.endDate, '');
  assert.equal(orderListDates(order({ estimatedPickupDate: '2026-11-27T11:00:00' })).pickup.time, '11:00');
  assert.equal(orderListDates(order({ estimatedDeliveryDate: 'pending', rate: { deliveryDate: '2026-11-30' } })).delivery.date, '2026-11-30');
});

test('actual pickup and delivery records do not replace planned dates in the date columns', () => {
  const source = order({ status: 'delivered', pickedAt: '2026-11-25T01:30:00Z', deliveredAt: '2026-11-28T02:00:00Z', trackingEvents: [{ status: 'picked', at: Date.parse('2026-11-24T17:00:00Z') }] });
  const before = structuredClone(source);
  const dates = orderListDates(source);
  assert.equal(dates.pickup.date, '2026-11-25');
  assert.equal(dates.pickup.time, '09:00–17:00');
  assert.equal(dates.delivery.date, '2026-12-01');
  assert.equal(dates.delivery.time, '');
  assert.equal(dates.pickup.actual, false);
  assert.equal(dates.delivery.actual, false);
  assert.equal(dates.delivery.pendingActual, undefined);
  assert.deepEqual(source, before);
});

test('cancelled/rejected orders retain original plans and custom orders use their first/last stops', () => {
  for (const status of ['cancelled', 'rejected']) {
    const dates = orderListDates(order({ status, pickedAt: '2026-11-23T18:00:00Z', rate: { deliveryDate: '2026-11-30' } }));
    assert.equal(dates.pickup.date, '2026-11-25');
    assert.equal(dates.pickup.actual, false);
    assert.equal(dates.pickup.original, true);
    assert.equal(dates.delivery.date, '2026-11-30');
  }
  const dates = orderListDates(order({ shipment: { mode: 'custom', origin: '90001', destination: '60601', stops: { origin: [{ address: '90001', date: '2026-11-26' }], destination: [{ address: '60601', date: '2026-11-30' }, { address: '46201', date: '2026-12-02' }] } } }));
  assert.equal(dates.pickup.date, '2026-11-26');
  assert.equal(dates.delivery.date, '2026-12-02');
});

test('independent date sorting is stable and missing dates stay last in both directions', () => {
  const records = [order({ id: 'late', estimatedDeliveryDate: '2026-12-03' }), order({ id: 'unknown', rate: {} }), order({ id: 'early', estimatedDeliveryDate: '2026-12-01' }), order({ id: 'tie', estimatedDeliveryDate: '2026-12-01' })];
  const before = structuredClone(records);
  assert.deepEqual(sortOrderList(records, { sortBy: 'delivery' }).map(o => o.id), ['early', 'tie', 'late', 'unknown']);
  assert.deepEqual(sortOrderList(records, { sortBy: 'delivery', sortDirection: 'desc' }).map(o => o.id), ['late', 'early', 'tie', 'unknown']);
  assert.deepEqual(records, before);
  assert.equal(sortOrderList(records), records);
});

test('ZIP time zones match reference locations and reject unknown ZIPs', () => {
  assert.equal(zipTimeZone('90001'), 'America/Los_Angeles');
  assert.equal(zipTimeZone('60601'), 'America/Chicago');
  assert.equal(zipTimeZone('85001'), 'America/Phoenix');
  assert.equal(zipTimeZone('10001'), 'America/New_York');
  assert.equal(zipTimeZone('00000'), undefined);
  assert.equal(zipTimeZone('9000'), undefined);
});


test('weekends, same-day transit and year boundaries produce stable planned estimates', () => {
  const friday = order({ shipment: { origin: '90001', destination: '60601', pickupDate: '2026-11-27' }, rate: { businessDays: [1, 2] } });
  const range = orderListDates(friday).delivery;
  assert.equal(range.date, '2026-12-01');
  assert.equal(range.endDate, '');
  assert.equal(orderListDates({ ...friday, rate: { businessDays: [0, 0] } }).delivery.date, '2026-11-27');
  assert.equal(orderListDates({ ...friday, shipment: { ...friday.shipment, pickupDate: '2026-12-31' }, rate: { businessDays: [2] } }).delivery.date, '2027-01-04');
  const actual = orderListDates(order({ status: 'transit', pickedAt: '2026-11-25T01:30:00Z', rate: { businessDays: [2] } }));
  assert.equal(actual.pickup.date, '2026-11-25');
  assert.equal(actual.delivery.date, '2026-11-27');
  const signed = orderListDates(order({ status: 'delivered', deliveredAt: '2026-11-29T02:00:00Z' })).delivery;
  assert.equal(signed.date, '2026-12-01');
  assert.equal(signed.actual, false);
  assert.equal(signed.estimatedFromTransit, true);
});

test('missing or malformed transit data does not create a delivery estimate', () => {
  for (const businessDays of [undefined, [], [-1, 2], [1.5], [''], [Infinity], [99999]]) {
    assert.equal(orderListDates(order({ rate: { businessDays } })).delivery.date, '');
  }
  const noPickup = order({ shipment: { origin: '90001', destination: '60601', pickupDate: '' } });
  assert.equal(orderListDates(noPickup).delivery.date, '');
  const before = structuredClone(noPickup);
  orderListDates(noPickup);
  assert.deepEqual(noPickup, before);
});


test('date sorting uses the latest displayed endpoint of overlapping ranges', () => {
  const records = [order({ id: 'long', estimatedDeliveryDate: ['2026-12-01', '2026-12-10'] }), order({ id: 'short', estimatedDeliveryDate: ['2026-12-03', '2026-12-04'] })];
  assert.deepEqual(sortOrderList(records, { sortBy: 'delivery' }).map(record => record.id), ['short', 'long']);
  assert.deepEqual(sortOrderList(records, { sortBy: 'delivery', sortDirection: 'desc' }).map(record => record.id), ['long', 'short']);
});

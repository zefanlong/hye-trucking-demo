import test from 'node:test';
import assert from 'node:assert/strict';
import { exampleCustomShipment, customRequestStatus, saveCustomRequest, simulateCustomResponse,
  submitCustomRequestChange, bookCustomRequest, currentState, updateTicket } from '../oms/model.js';

const fields = () => ({ shipment: exampleCustomShipment(), contact: '客户', email: 'custom@example.com', requirements: '预约交接' });
const status = id => customRequestStatus(currentState().customRequests.find(row => row.id === id));

test('refuses a second pickup or delivery at submission and while editing', () => {
  const request = saveCustomRequest(fields());
  for (const side of ['origin', 'destination']) {
    const extra = fields();
    extra.shipment.stops[side].push({ ...extra.shipment.stops[side][0], id: 'other' });
    const count = currentState().customRequests.length;
    assert.ok(saveCustomRequest(extra).error);
    assert.equal(currentState().customRequests.length, count);
    assert.ok(submitCustomRequestChange(request.id, extra, 1, '增加地点').error);
  }
});

test('only support returns require customer edits; pending changes wait for pricing and block stale booking', () => {
  const request = saveCustomRequest(fields());
  const {id} = request;
  assert.equal(status(id), 'waiting');
  const first = simulateCustomResponse(id).request;
  assert.equal(status(id), 'quoted');
  const returned = simulateCustomResponse(id, 'reject', '', 1, '请补充预约时间').request;
  assert.equal(status(id), 'needsEdit');
  assert.equal(returned.returnReason, '请补充预约时间');
  assert.ok(bookCustomRequest(id, first.quote.id).error);
  assert.ok(simulateCustomResponse(id).error);
  const changed = { ...request, requirements: '上午 10 点交接' };
  const {ticket} = submitCustomRequestChange(id, changed, 1, '补充预约时间');
  assert.equal(status(id), 'waiting');
  updateTicket(ticket.id);
  assert.equal(status(id), 'needsEdit');
  const next = submitCustomRequestChange(id, changed, 1, '补充时间').ticket;
  const again = simulateCustomResponse(id, 'reject', next.id, 1, '请注明时区').request;
  assert.equal(status(id), 'needsEdit');
  assert.equal(again.returnReason, '请注明时区');
  assert.equal(again.returnedDraft.requirements, changed.requirements);
  assert.equal(again.requirements, request.requirements);
  const revised = { ...changed, requirements: '芝加哥当地上午 10 点交接' };
  const approved = submitCustomRequestChange(id, revised, 1, '注明时区').ticket;
  assert.equal(status(id), 'waiting');
  const result = simulateCustomResponse(id, 'approve', approved.id, 1).request;
  assert.equal(status(id), 'quoted');
  assert.equal(result.requirements, revised.requirements);
  assert.ok(!result.returnReason);
  assert.ok(bookCustomRequest(id, first.quote.id).error);
  assert.equal(customRequestStatus({ ...result, quote: { ...result.quote, expiresAt: 1 } }, []), 'expired');
  assert.ok(bookCustomRequest(id, result.quote.id).order);
  assert.equal(status(id), 'booked');
});

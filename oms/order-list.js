import { zipTimeZone } from './map-data/zip-time-zones.js';

const terminal = order => ['cancelled', 'rejected'].includes(order.status);
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const formatters = new Map();
function localMoment(value, zone) {
  if (validDay(value)) return { date: value, time: '' };
  if (value == null || value === '') return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) && !/(Z|[+-]\d{2}:?\d{2})$/.test(value) && validDay(value.slice(0, 10))) return { date: value.slice(0, 10), time: value.slice(11, 16) };
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  if (!zone) {
    // An offset-bearing local timestamp already specifies its calendar date.
    if (typeof value === 'string' && /[+-]\d{2}:?\d{2}$/.test(value)) return { date: value.slice(0, 10), time: value.slice(11, 16) };
    return null;
  }
  try {
    if (!formatters.has(zone)) formatters.set(zone, new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
    const parts = Object.fromEntries(formatters.get(zone).formatToParts(date).map(part => [part.type, part.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
  } catch { return null; }
}
function zoneFor(order, side) {
  const shipment = order.shipment;
  const stops = shipment.stops?.[side];
  const stop = side === 'origin' ? stops?.[0] : stops?.at(-1);
  const address = String(stop?.address || shipment[side] || '');
  const zip = address.match(/\b(\d{5})(?:-\d{4})?\b/)?.[1];
  return stop?.timeZone || stop?.timezone || shipment[side + 'TimeZone'] || shipment[side + 'Timezone'] || zipTimeZone(zip);
}
function plannedDate(value, zone) {
  if (Array.isArray(value)) {
    const dates = value.filter(validDay).sort();
    return dates.length ? { date: dates.at(-1), endDate: '', time: '' } : null;
  }
  if (typeof value === 'string' && !value.includes('T')) {
    const dates = value.match(/\d{4}-\d{2}-\d{2}/g)?.filter(validDay).sort() ?? [];
    return dates.length ? { date: dates.at(-1), endDate: '', time: '' } : null;
  }
  const moment = localMoment(value, zone);
  return moment ? { ...moment, endDate: '' } : null;
}
function transitEstimate(pickupDate, businessDays) {
  if (!validDay(pickupDate) || !Array.isArray(businessDays) || !businessDays.length) return null;
  const days = businessDays.map(value => typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN);
  if (!days.every(value => Number.isInteger(value) && value >= 0 && value <= 366)) return null;
  const addDays = count => {
    const date = new Date(pickupDate + 'T00:00:00Z');
    while (count > 0) {
      date.setUTCDate(date.getUTCDate() + 1);
      if (![0, 6].includes(date.getUTCDay())) count--;
    }
    return date.toISOString().slice(0, 10);
  };
  return { date: addDays(Math.max(...days)), endDate: '', time: '', estimatedFromTransit: true };
}

export function orderListDates(order) {
  const { shipment, details = {} } = order;
  const pickupZone = zoneFor(order, 'origin'), deliveryZone = zoneFor(order, 'destination');
  const pickupPlan = [order.estimatedPickupDate, shipment.pickupDate, shipment.stops?.origin?.[0]?.date].map(value => plannedDate(value, pickupZone)).find(Boolean);
  const deliveryPlan = [order.estimatedDeliveryDate, order.rate?.deliveryDate, shipment.deliveryDate, shipment.stops?.destination?.at(-1)?.date].map(value => plannedDate(value, deliveryZone)).find(Boolean);
  let pickup = { date: '', endDate: '', time: '', ...pickupPlan, actual: false, original: terminal(order) };
  let delivery = { date: '', endDate: '', time: '', ...deliveryPlan, actual: false, original: terminal(order) };
  if (pickup.date && !pickup.time && shipment.mode !== 'custom' && shipment.pickupTime) pickup.time = [shipment.pickupTime, details.pickupEnd].filter(Boolean).join('–');
  if (!delivery.date) {
    const estimate = transitEstimate(pickup.date, order.rate?.businessDays);
    if (estimate) delivery = { ...delivery, ...estimate };
  }
  return { pickup, delivery };
}

export function sortOrderList(records, { sortBy, sortDirection = 'asc' } = {}) {
  if (!['pickup', 'delivery'].includes(sortBy)) return records;
  return records.map((record, index) => ({ record, index, date: orderListDates(record)[sortBy] })).sort((a, b) => {
    if (!a.date.date || !b.date.date) return Number(!a.date.date) - Number(!b.date.date) || a.index - b.index;
    const comparison = (a.date.date + ' ' + a.date.time).localeCompare(b.date.date + ' ' + b.date.time);
    return (sortDirection === 'desc' ? -comparison : comparison) || a.index - b.index;
  }).map(entry => entry.record);
}

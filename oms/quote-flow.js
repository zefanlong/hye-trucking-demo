// Query progress and commercial acceptance are separate: a valid returned offer
// can be selected while the remaining carriers are still responding.
const normalized = value => String(value ?? '').trim().toLowerCase();
export function rateIdentity(rate) {
  if (!rate) return '';
  const p = rate.provider;
  return JSON.stringify(p ? [
    'api', normalized(p.sourceName), normalized(p.carrierCode || rate.carrierId), normalized(p.carrierName || rate.carrierName),
    normalized(p.serviceLevel || rate.name), normalized(p.optionName || rate.name), normalized(p.vehicle), Boolean(p.substituted)
  ] : ['demo', normalized(rate.carrierId), normalized(rate.name)]);
}

function terms(rate) {
  const charges = (rate.provider?.charges ?? []).map(row => [row.code, row.description, row.cents]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return JSON.stringify([rateIdentity(rate), rate.total, rate.freight, rate.accessorial,
    rate.days, rate.businessDays ?? [], rate.deliveryDate ?? '', charges]);
}
export const sameRateTerms = (a, b) => Boolean(a && b && terms(a) === terms(b));

export function matchRate(previous, rates) {
  if (!previous) return null;
  const matches = rates.filter(rate => rateIdentity(rate) === rateIdentity(previous));
  return matches.find(rate => rate.id === previous.id) ?? (matches.length === 1 ? matches[0] : null);
}

export function quoteFlowState(quote, stale = false, now = Date.now()) {
  if (stale) return 'stale';
  const current = quote.rates.find(rate => rate.id === quote.selectedRateId);
  const available = quote.rates.filter(rate => rate.expiresAt > now);
  const loading = quote.query?.status === 'loading';
  if (current?.expiresAt > now) return sameRateTerms(quote.acceptedRate, current) ? 'valid' : 'changed';
  if (loading) return available.length ? 'collecting' : 'loading';
  if (!available.length) {
    if (quote.query?.status === 'error' || quote.providerError) return 'error';
    return quote.rates.length ? 'expired' : 'empty';
  }
  if (!quote.selectedRateId) return 'unselected';
  if (!current && quote.query?.status === 'error') return 'uncertain';
  return current ? 'expired' : 'unavailable';
}

export function mergeQuoteBatch(quote, batch) {
  const merged = new Map(quote.rates.map(rate => [rate.id, rate]));
  for (const rate of batch) {
    if (typeof rate?.id !== 'string' || !rate.id || !Number.isSafeInteger(rate.total) || rate.total <= 0 || !Number.isFinite(rate.expiresAt)) continue;
    merged.set(rate.id, structuredClone(rate));
  }
  const rates = [...merged.values()];
  const match = matchRate(quote.acceptedRate, rates);
  return { ...quote, rates, selectedRateId: match?.id ?? quote.selectedRateId,
    acceptedRate: sameRateTerms(quote.acceptedRate, match) ? match : quote.acceptedRate,
    query: { ...quote.query, received: rates.length } };
}

export const quoteDemoScenarios = {
  normal: '正常陆续返回', missing: '原方案未返回', empty: '无可用报价',
  changed: '原方案价格变化', error: '请求失败', partial: '部分返回后超时'
};

export function demoQuoteBatches(rates, accepted, scenario = 'normal') {
  let offers = structuredClone(rates);
  if (scenario === 'empty' || scenario === 'error') offers = [];
  if (scenario === 'missing' && accepted) offers = offers.filter(rate => rateIdentity(rate) !== rateIdentity(accepted));
  if (scenario === 'changed' && accepted) {
    offers = offers.map(rate => rateIdentity(rate) === rateIdentity(accepted)
      ? { ...rate, total: rate.total + 3500, freight: rate.freight + 3500 } : rate);
  }
  // The original option is intentionally not forced to arrive first.
  if (accepted) offers.sort((a, b) => Number(rateIdentity(a) === rateIdentity(accepted)) - Number(rateIdentity(b) === rateIdentity(accepted)));
  const chunks = [];
  const batchSize = Math.max(1, Math.ceil(offers.length / 4));
  for (let i = 0; i < offers.length; i += batchSize) chunks.push(offers.slice(i, i + batchSize));
  if (scenario === 'partial') return chunks.slice(0, 1);
  return chunks;
}

import {
  addressTypes, addressTypeFor, carrierProfiles, equipmentSummary, estimatedLinearFeet, packaging,
  pricingSnapshot, quoteModes, selectedRate, selectedServices, shipmentMode, shortAddress, totals
} from './model.js?v=quote-progress-31';

const shareStorageKey = 'hye-oms-shared-quotes-v1';
const authLogoutKey = 'hye-oms-demo-logged-out';
const pendingShareKey = 'hye-oms-pending-share';
const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function bytesToBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(text) {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function generateShareCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, byte => codeAlphabet[byte % codeAlphabet.length]).join('');
  return `HYE-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

function readShareStore(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(shareStorageKey) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function writeShareStore(records, storage = globalThis.localStorage) {
  try {
    const entries = Object.entries(records).slice(0, 50);
    storage?.setItem(shareStorageKey, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage failures in restricted browsers.
  }
}

export function encodeShareToken(snapshot) {
  const json = JSON.stringify(snapshot);
  const bytes = new TextEncoder().encode(json);
  return 'HYE1.' + bytesToBase64Url(bytes);
}

export function decodeShareToken(token) {
  if (typeof token !== 'string' || !token.startsWith('HYE1.')) return null;
  try {
    const bytes = base64UrlToBytes(token.slice(5));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data?.shipment || !Array.isArray(data.shipment.items) || !data.shipment.items.length) return null;
    return data;
  } catch {
    return null;
  }
}

export function createShareSnapshot(quote, { liveDetails = null, units = 'imperial', baseUrl = globalThis.location ? `${location.origin}${location.pathname}` : '' } = {}, storage = globalThis.localStorage) {
  const shareCode = generateShareCode();
  const details = { ...structuredClone(quote.details ?? {}), ...(liveDetails ? structuredClone(liveDetails) : {}) };
  const snapshot = {
    v: 1,
    shareCode,
    sourceQuoteId: quote.id,
    sharedAt: Date.now(),
    stage: quote.stage || (quote.selectedRateId ? 'details' : 'compare'),
    units: units || 'imperial',
    source: quote.source || 'demo',
    shipment: structuredClone(quote.shipment),
    details,
    rates: structuredClone(quote.rates ?? []),
    selectedRateId: quote.selectedRateId ?? '',
    pricedFor: quote.pricedFor ? structuredClone(quote.pricedFor) : pricingSnapshot(quote.shipment),
    acceptedRate: quote.acceptedRate ? structuredClone(quote.acceptedRate) : null,
    acceptedFor: quote.acceptedFor ? structuredClone(quote.acceptedFor) : null
  };
  const token = encodeShareToken(snapshot);
  const existing = readShareStore(storage);
  writeShareStore({ [shareCode]: { token, snapshot, createdAt: snapshot.sharedAt }, ...existing }, storage);
  const shareUrl = `${baseUrl}#share/${token}`;
  const guestUrl = `${baseUrl}#guest-share/${token}`;
  return { snapshot, shareCode, token, shareUrl, guestUrl };
}

export function resolveShareInput(rawInput, storage = globalThis.localStorage) {
  const trimmed = String(rawInput ?? '').trim();
  if (!trimmed) return { error: '请输入分享码或粘贴分享链接。' };
  const routeMatch = trimmed.match(/#(?:guest-)?share\/([A-Za-z0-9._-]+)/);
  if (routeMatch) {
    const token = routeMatch[1];
    const snapshot = decodeShareToken(token);
    return snapshot ? { snapshot, token, shareCode: snapshot.shareCode || '' } : { error: '分享链接无效或已损坏，请重新获取。' };
  }
  if (trimmed.startsWith('HYE1.')) {
    const snapshot = decodeShareToken(trimmed);
    return snapshot ? { snapshot, token: trimmed, shareCode: snapshot.shareCode || '' } : { error: '分享口令无效，请核对后重试。' };
  }
  const normalizedCode = trimmed.toUpperCase().replace(/\s+/g, '');
  const store = readShareStore(storage);
  const matched = store[normalizedCode];
  if (matched?.snapshot) {
    const token = matched.token || encodeShareToken(matched.snapshot);
    return { snapshot: matched.snapshot, token, shareCode: normalizedCode };
  }
  return { error: '未找到对应的分享码。如来自其他设备或浏览器，请直接打开或粘贴完整分享链接。' };
}

export function maskSourceQuoteId(id) {
  const text = String(id ?? '');
  if (!text) return '已隐藏';
  const suffix = text.slice(-4);
  return text.startsWith('QT-') ? `QT-****${suffix}` : `****${suffix}`;
}

export function maskShareSnapshot(snapshot) {
  const { shipment } = snapshot;
  const mode = shipmentMode(shipment);
  const cargo = totals(shipment);
  const packageType = shipment.items.every(item => item.type === shipment.items[0].type)
    ? (packaging[shipment.items[0].type] ?? '件') : '件';
  const rates = [...(snapshot.rates ?? [])];
  const selected = rates.find(rate => rate.id === snapshot.selectedRateId) ?? null;
  const sorted = rates.filter(rate => rate.id !== selected?.id).sort((a, b) => a.total - b.total);
  const cheapestTotal = rates.length ? Math.min(...rates.map(rate => rate.total)) : null;
  const previewRates = (selected ? [selected, ...sorted] : sorted).slice(0, 4).map(rate => {
    const profile = carrierProfiles[rate.carrierId];
    return {
      id: rate.id,
      selected: rate.id === selected?.id,
      cheapest: cheapestTotal !== null && rate.total === cheapestTotal,
      carrierName: profile?.name ?? rate.carrierName ?? '合作承运商',
      logo: rate.logo || profile?.logo || '',
      serviceName: rate.name,
      days: rate.days,
      total: rate.total,
      freight: rate.freight,
      accessorial: rate.accessorial,
      expiresAt: rate.expiresAt,
      expired: !(rate.expiresAt > Date.now())
    };
  });
  const linearFeet = mode === 'ftl' ? 0 : estimatedLinearFeet(shipment);
  return {
    shareCode: snapshot.shareCode || '',
    maskedQuoteId: maskSourceQuoteId(snapshot.sourceQuoteId),
    sharedAt: snapshot.sharedAt,
    modeLabel: quoteModes[mode] ?? 'LTL 零担',
    equipment: mode === 'ftl' ? equipmentSummary(shipment) : '',
    linearFeetText: Number.isFinite(linearFeet) && linearFeet > 0 ? `${linearFeet.toFixed(2).replace(/\.00$/, '')} 线性英尺` : '',
    originLabel: shortAddress(shipment.origin) || '待补充地址',
    destinationLabel: shortAddress(shipment.destination) || '待补充地址',
    originAddressType: addressTypes[addressTypeFor(shipment, 'origin')] ?? '未指定',
    destinationAddressType: addressTypes[addressTypeFor(shipment, 'destination')] ?? '未指定',
    pickupDate: shipment.pickupDate || '待确认',
    cargoSummary: `${cargo.quantity} ${packageType} · 总重 ${Math.round(cargo.weight)} lb`,
    cargoLineCount: shipment.items.length,
    totalRatesCount: rates.length,
    services: {
      origin: selectedServices(shipment, 'origin').map(item => item.label),
      destination: selectedServices(shipment, 'destination').map(item => item.label)
    },
    previewRates,
    selectedRate: previewRates.find(rate => rate.selected) ?? previewRates[0] ?? null,
    maskedNotice: '收发货公司名称、完整街道门牌、现场联系人、电话、邮箱及参考单号已脱敏隐藏，登录后查看并自动带入新询价单。'
  };
}

export function formatShareSummary(snapshot, shareUrl) {
  const masked = maskShareSnapshot(snapshot);
  const priceLine = masked.selectedRate
    ? `参考方案：${masked.selectedRate.carrierName} · ${masked.selectedRate.serviceName}（$${(masked.selectedRate.total / 100).toFixed(2)} USD）`
    : '参考报价：含多档承运商比价方案';
  return [
    `【HYE Freight 询价分享】编号参考：${snapshot.sourceQuoteId}`,
    `路线：${masked.originLabel} → ${masked.destinationLabel}（提货 ${masked.pickupDate}）`,
    `货物：${masked.cargoSummary}`,
    priceLine,
    snapshot.shareCode ? `分享码：${snapshot.shareCode}（在门户「导入分享码」中粘贴即可导入新单）` : '',
    `分享链接：${shareUrl}`
  ].filter(Boolean).join('\n');
}

export function isClientAuthenticated(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(authLogoutKey) !== '1';
  } catch {
    return true;
  }
}

export function setClientAuthenticated(authenticated, storage = globalThis.localStorage) {
  try {
    if (authenticated) storage?.removeItem(authLogoutKey);
    else storage?.setItem(authLogoutKey, '1');
  } catch {
    // Ignore storage errors.
  }
}

export function savePendingShareToken(token, storage = globalThis.sessionStorage) {
  try {
    if (token) storage?.setItem(pendingShareKey, token);
    else storage?.removeItem(pendingShareKey);
  } catch {
    // Ignore storage errors.
  }
}

export function readPendingShareToken(storage = globalThis.sessionStorage) {
  try {
    return storage?.getItem(pendingShareKey) || '';
  } catch {
    return '';
  }
}

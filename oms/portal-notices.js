const dismissedStorageKey = 'hye-oms-dismissed-notices-v1';

export const portalNotices = [
  {
    id: 'weather-midwest-snow',
    kind: 'weather',
    kindLabel: '气象预警',
    priority: 1,
    title: '美中西部暴风雪天气影响提派时效',
    summary: '美中西部暴风雪预警：IL / WI / MI / OH 线路提送货预计顺延 1–2 个工作日，请在查价和排货时预留缓冲。',
    scope: '影响区域：Illinois、Wisconsin、Michigan、Ohio 往返线路',
    effectiveWindow: '预计持续至本周五 18:00（当地）',
    bullets: [
      '部分干线枢纽及末端车队因路面结冰实行限速或临时合并班次，预计送达时间可能顺延 1–2 个工作日。',
      '若收货仓库需要严格窗口或预约派送，请在「完善并下单」勾选「预约送货」并填写备注。',
      '已在途运单如有异常滞留，可在「订单管理」查看最新轨迹或发起运输跟踪工单。'
    ],
    action: { label: '前往订单管理', href: '#orders' }
  },
  {
    id: 'holiday-year-end-ops',
    kind: 'holiday',
    kindLabel: '节假日通知',
    priority: 2,
    title: '年末节假日卡司提派与截单时间调整',
    summary: '节假日排班提醒：12/25（圣诞）与 01/01（元旦）卡司暂停提派；节前工作日下午截单时间提前至 15:00（当地）。',
    scope: '适用业务：全美 LTL 零担与 FTL 整车提送货',
    effectiveWindow: '12/24 – 01/02',
    bullets: [
      '12 月 25 日及 1 月 1 日全美合作卡司暂停提货与末端派送，顺延至下一个工作日恢复。',
      '节前一周（12/24、12/31）当日提货截单时间提前至当地时间 15:00，请尽早完成报价确认并下单。',
      '节日期间如有紧急专车需求，可提交「定制询价」由客服优先协调运力。'
    ],
    action: { label: '开始快速查价', href: '#quote' }
  },
  {
    id: 'campaign-december-offers',
    kind: 'campaign',
    kindLabel: '活动优惠',
    priority: 3,
    title: '12 月 LTL 首单立减与西部整车专线优惠',
    summary: '12 月限时活动：LTL 零担首单运费满 $300 减 $50 · 西部 53ft 干柜车整车每单减 $150，立即查价享优惠。',
    scope: '适用业务：LTL 首单及加州发往内华达 / 亚利桑那州 53ft 干柜整车',
    effectiveWindow: '即日起至本月底（演示活动）',
    bullets: [
      '新客户首票美国境内 LTL 零担运单运费满 $300 立减 $50（不含起运及末端附加服务费）。',
      '加州提货、送往内华达州或亚利桑那州的 53ft 干柜车（Dry Van）整车订单，每单减免 $150。',
      '以上为门户演示优惠说明，可在工作台点击具体活动卡片查看全部适用条件。'
    ],
    action: { label: '去 LTL 查价', href: '#quote' }
  }
];

// Scheme B: full notices on dashboard; operational alerts (weather/holiday) only on quote/rates/orders; hidden elsewhere.
const allowedKindsBySection = new Map([
  ['dashboard', new Set(['weather', 'holiday', 'campaign'])],
  ['quote', new Set(['weather', 'holiday'])],
  ['rates', new Set(['weather', 'holiday'])],
  ['orders', new Set(['weather', 'holiday'])]
]);

export function readDismissedNotices(storage = globalThis.sessionStorage) {
  try {
    const raw = JSON.parse(storage?.getItem(dismissedStorageKey) || '[]');
    return Array.isArray(raw) ? raw.filter(id => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function dismissPortalNotice(id, storage = globalThis.sessionStorage) {
  const next = [...new Set([...readDismissedNotices(storage), id])];
  try {
    storage?.setItem(dismissedStorageKey, JSON.stringify(next));
  } catch {
    // Ignore storage failures in restricted browsers.
  }
  return next;
}

export function noticesForRoute(section, dismissedIds = readDismissedNotices()) {
  const allowed = allowedKindsBySection.get(section);
  if (!allowed) return [];
  const hidden = new Set(dismissedIds);
  return portalNotices
    .filter(notice => allowed.has(notice.kind) && !hidden.has(notice.id))
    .sort((a, b) => a.priority - b.priority);
}

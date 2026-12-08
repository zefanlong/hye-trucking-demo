import { e, icon } from './html.js?v=quote-progress-1';
import { quoteStatus, selectedRate, money, carrierProfiles, pricingChanges, pricingSnapshot } from './model.js?v=quote-progress-1';
import { orderListDates } from './order-list.js?v=quote-progress-1';
import { quoteDemoScenarios } from './quote-flow.js?v=quote-progress-1';
import { quoteProvider } from './quote-provider.js?v=quote-progress-1';

const names = { valid: '报价有效', changed: '待确认变化', unavailable: '需重新选择', uncertain: '原方案待确认', unselected: '请选择报价',
  loading: '正在获取', collecting: '陆续返回', empty: '暂无报价', error: '获取失败', expired: '报价已过期', stale: '资料已变化' };
const carrierName = rate => rate.carrierName || carrierProfiles[rate.carrierId]?.name || '承运商';
const refreshing = quote => quote.query?.status === 'loading';
const available = quote => quote.rates.filter(rate => rate.expiresAt > Date.now());
const action = (quote, name, text, className = 'btn small', extra = '') => `<button type="button" class="${className}" data-action="${name}" data-quote="${e(quote.id)}" ${extra}>${text}</button>`;

export function quoteRefreshControl(quote) {
  return action(quote, 'refresh-rates', `${icon('refresh', refreshing(quote) ? 'is-spinning' : '')}<span>${refreshing(quote) ? '获取中' : '更新'}</span>`, 'link quote-refresh', refreshing(quote) ? 'disabled aria-busy="true"' : '');
}

function skeleton(count = 3) {
  return `<div class="quote-skeleton" aria-hidden="true">${Array.from({ length: count }, () => '<div class="quote-skeleton-row"><i></i><span><b></b><b></b></span><em></em></div>').join('')}</div>`;
}

function demoTools(quote) {
  return quoteProvider() === 'demo' ? `<details class="quote-demo-tools" data-preserve="demo"><summary>演示报价场景</summary><label><span class="sr-only">选择演示报价场景</span><select data-action="quote-demo-scenario" data-quote="${e(quote.id)}" aria-label="选择演示报价场景">${Object.entries(quoteDemoScenarios).map(([key, label]) => `<option value="${key}"${(quote.demoScenario || 'normal') === key ? ' selected' : ''}>${label}</option>`).join('')}</select></label>${action(quote, 'refresh-rates', '运行场景', 'btn small', refreshing(quote) ? 'disabled' : '')}<p>仅改变演示报价结果，不发起真实下单。</p></details>` : '';
}

export function quoteQueryNotice(quote) {
  const count = available(quote).length;
  if (refreshing(quote)) return `<p class="quote-query-notice" role="status">${icon('refresh', 'is-spinning')} ${count ? `已收到 ${count} 条报价，其他报价仍在获取` : '正在获取报价，结果将陆续显示'}</p>`;
  const error = quote.query?.error || quote.providerError;
  if (!quote.rates.length) return `<div class="quote-result-message" role="status"><p class="quote-query-notice${error ? ' warning' : ''}">${error ? e(error) : '本次未获取到可用报价，填写资料已保留。'}</p><div class="actions quote-result-actions">${action(quote, 'refresh-rates', '重新获取报价')}${action(quote, 'manual-quote', '转人工询价')}${action(quote, 'edit-quote-input', '修改询价条件', 'link')}</div></div>`;
  if (error) return `<p class="quote-query-notice warning" role="status">${e(error)}${count ? ' 已返回的有效报价仍可选用。' : ''}</p>`;
  return '';
}

export function quoteLoadingCards(quote) {
  return `<div class="panel quote-waiting"><strong>正在获取报价</strong><p>报价将陆续显示，无需重复提交。</p>${skeleton(3)}</div>`;
}

function historical(quote) {
  const rate = quote.acceptedRate;
  return rate ? `<details class="quote-history" data-preserve="history"><summary class="sub-disclosure"><strong>查看原选报价</strong>${icon('chev')}</summary><div><p>历史报价 · 仅供参考</p><strong>${e(carrierName(rate))}</strong><p>${e(rate.name)} · ${money(rate.total)}</p></div></details>` : '';
}

function fees(rate) {
  const rows = rate.provider?.charges?.length ? rate.provider.charges.map(row => [row.description || row.code, row.cents])
    : rate.provider ? [['API 总价', rate.total]] : [['运输费用', rate.freight], ['附加服务', rate.accessorial]];
  return `<details class="quote-fees" data-preserve="fees"><summary class="sub-disclosure"><strong>费用明细</strong>${icon('chev')}</summary><dl class="quote-fees-body">${rows.map(([label, amount]) => `<div><dt>${e(label)}</dt><dd>${money(amount)}</dd></div>`).join('')}</dl></details>`;
}

function options(quote, state) {
  const selected = selectedRate(quote);
  // Arrival order is stable during a query; selection is never replaced by a
  // later, cheaper option. Full sorting remains in the comparison dialog.
  const rows = available(quote).filter(rate => rate.id !== selected?.id).slice(0, 3);
  if (!rows.length) return '';
  return `<section class="quote-alternatives"><div class="panel-head"><h3>${selected ? '其他报价' : '可选报价'}</h3>${action(quote, 'change-rate', '查看全部报价', 'link')}</div>${rows.map(rate => {
    const logo = rate.logo || carrierProfiles[rate.carrierId]?.logo;
    return `<button type="button" class="quote-option" data-action="select-rate" data-quote="${e(quote.id)}" data-rate="${e(rate.id)}" aria-label="选用 ${e(carrierName(rate))} ${e(rate.name)}报价"${state === 'stale' ? ' disabled' : ''}>
      ${logo ? `<img src="../assets/carriers/${e(logo)}" alt=""${logo === 'WARP.svg' ? ' class="carrier-logo-dark"' : ''}>` : ''}<span><strong>${e(carrierName(rate))}</strong><small>${e(rate.name)} · ${e(rate.days)}</small></span><b>${money(rate.total)}</b>
    </button>`;
  }).join('')}</section>`;
}

export function quoteSidebar(quote, message = '') {
  const state = quoteStatus(quote), current = selectedRate(quote), loading = refreshing(quote);
  const usable = ['valid', 'changed'].includes(state) && current;
  const count = available(quote).length;
  const pending = ['loading', 'collecting'].includes(state);
  const title = { loading: '正在获取报价', collecting: `已收到 ${count} 条报价`, empty: '暂无可用报价', error: '报价获取失败',
    unavailable: '待选择报价', uncertain: '原方案待确认', unselected: '请选择报价', expired: '报价已过期', stale: '请更新报价' }[state];
  let summary;
  if (usable) {
    const logo = current.logo || carrierProfiles[current.carrierId]?.logo;
    const eta = orderListDates({ ...quote, rate: current }).delivery.date;
    const expires = Number.isFinite(current.expiresAt) ? new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZoneName: 'short', hourCycle: 'h23'
    }).format(new Date(current.expiresAt)) : '待确认';
    summary = `<div class="quote-picked-carrier">${logo ? `<img src="../assets/carriers/${e(logo)}" alt=""${logo === 'WARP.svg' ? ' class="carrier-logo-dark"' : ''}>` : ''}<div><strong>${e(carrierName(current))}</strong><small title="${e(current.reference)}">${e(current.reference)}</small></div></div>
      <p class="quote-service">${e(current.name)}</p><div class="quote-side-price"><span>预计合计 USD</span><strong>${money(current.total)}</strong></div>
      <p class="quote-side-timing">${e(current.days)}${eta ? ` · 预计 ${e(eta)} 送达` : ' · 送达日期待确认'}</p><p class="quote-side-expiry">有效至 ${e(expires)}</p>`;
  } else {
    const subtitle = state === 'loading' ? '报价将陆续显示，无需重复提交。' : state === 'collecting' ? '请选择可用报价，其他报价仍在获取。'
      : state === 'empty' ? '本次查询未获取到可用报价。' : state === 'error' ? '已保存填写内容，请稍后重试。'
      : state === 'stale' ? '计价资料有变化，更新后即可继续。' : state === 'expired' ? '可更新报价或选择其他有效方案。' : '选定有效报价后即可继续。';
    summary = `<h3 class="quote-state-title">${title}</h3><p class="quote-state-description">${subtitle}</p>${pending ? `<p class="quote-received" role="status">已收到 ${count} 条报价</p>` : ''}`;
  }
  let notice = '';
  if (state === 'changed') {
    const changes = quote.acceptedFor ? pricingChanges(quote.acceptedFor, quote.pricedFor) : [];
    notice = `<div class="quote-state-notice warning"><strong>${quote.acceptedRate?.total !== current.total ? `${money(quote.acceptedRate?.total ?? current.total)} → ${money(current.total)}` : changes.length ? '询价条件已变化' : '费用或时效已变化'}</strong><p>请核对新报价，确认后继续。</p>${changes.length ? `<p>${e(changes.join('、'))}</p>` : ''}${quote.acceptedRate?.days !== current.days ? `<p>原时效 ${e(quote.acceptedRate?.days)} · 新时效 ${e(current.days)}</p>` : ''}</div>`;
  } else if (state === 'unavailable') notice = '<div class="quote-state-notice warning"><strong>原方案本次未返回</strong><p>已保留填写内容，请选择其他报价。</p></div>';
  else if (state === 'uncertain') notice = '<div class="quote-state-notice warning"><strong>原方案响应尚未完成</strong><p>可重试查询，或选择已返回的有效报价。</p></div>';
  else if (state === 'stale') {
    const changes = pricingChanges(quote.pricedFor, pricingSnapshot(quote.shipment));
    notice = `<div class="quote-state-notice warning"><strong>需要重新确认计价</strong><p>${e(changes.join('、') || '询价资料')}已变化。</p></div>`;
  }
  const error = quote.query?.error || quote.providerError;
  if (error) notice += `<div class="quote-state-notice warning" role="status"><strong>${count ? '部分报价未获取成功' : '本次更新失败'}</strong><p>${e(error)}</p></div>`;
  const empty = ['empty', 'error'].includes(state) ? `<div class="quote-empty"><span>${icon('search')}</span><strong>填写内容已保存</strong><p>可以调整询价条件后重试，或转人工获取报价。</p><div>${action(quote, 'edit-quote-input', '修改询价条件', 'link')}${action(quote, 'refresh-rates', '重新查询', 'link')}${state === 'error' ? action(quote, 'manual-quote', '转人工询价', 'link') : ''}</div></div>` : '';
  let primary, hint;
  if (state === 'valid') {
    if (current.provider && !current.provider.bookingHandle) {
      hint = '需更新报价，建立本机沙盒订单快照'; primary = action(quote, 'refresh-rates', '更新报价后核对', 'btn primary', loading ? 'disabled' : '');
    } else {
      hint = loading ? '已选报价可用，无需等待其他报价' : '报价有效，可继续核对';
      primary = `<button type="submit" class="btn primary" form="details-form">${current.provider ? '核对沙盒订单' : '核对订单'}</button>`;
    }
  } else if (state === 'changed') {
    hint = '确认新的价格与条件后继续'; primary = action(quote, 'select-rate', '接受新报价', 'btn primary', `data-rate="${e(current.id)}"`);
  } else if (pending) {
    hint = count ? '可先选择已返回的有效报价' : '收到可用报价后即可选择';
    primary = count ? action(quote, 'change-rate', '选择报价', 'btn primary') : '<button class="btn primary" type="button" disabled>正在获取报价…</button>';
  } else if (['unavailable', 'unselected', 'uncertain'].includes(state) || state === 'expired' && count) {
    hint = '选定有效报价后可继续核对'; primary = action(quote, 'change-rate', '选择新报价', 'btn primary');
  } else if (state === 'empty') {
    hint = '将带入当前提送货和货物信息'; primary = action(quote, 'manual-quote', '转人工询价', 'btn primary');
  } else {
    hint = state === 'stale' ? '已保留联系人、货物和交接资料' : '查询失败不代表没有可用承运商';
    primary = action(quote, 'refresh-rates', state === 'error' ? '重新获取报价' : '更新报价', 'btn primary');
  }
  return `<section class="quote-side-summary" aria-label="报价摘要" data-quote-state="${state}"><div class="quote-side-state"><span class="status ${state === 'valid' ? 'paid' : pending ? 'transit' : 'ready'}">${names[state]}</span></div>${summary}</section>
    <div class="quote-side-scroll" tabindex="0" role="region" aria-label="费用与可选报价">${notice}${usable ? fees(current) : historical(quote)}
      ${loading && usable ? '<p class="quote-query-notice">' + icon('refresh', 'is-spinning') + ' 其他报价仍在获取，不影响当前选择</p>' : ''}
      ${options(quote, state)}${loading ? `<div class="quote-pending"><p role="status">${icon('refresh', 'is-spinning')} ${count ? '继续接收其他报价…' : '承运商响应中'}</p>${skeleton(count ? 1 : 3)}</div>` : ''}
      ${empty}${message ? `<p class="quote-message" role="status">${e(message)}</p>` : ''}${demoTools(quote)}</div>
    <footer class="quote-side-footer"><p>${hint}</p>${primary}</footer>`;
}

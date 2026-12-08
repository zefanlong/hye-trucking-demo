import { e, icon } from './html.js?v=quote-progress-9';
import { quoteStatus, selectedRate, money, carrierProfiles, pricingChanges, pricingSnapshot, quoteInsurance } from './model.js?v=quote-progress-9';
import { orderListDates } from './order-list.js?v=quote-progress-9';
import { quoteDemoScenarios, sortSidebarRates, transitDaysMax } from './quote-flow.js?v=quote-progress-9';
import { quoteProvider } from './quote-provider.js?v=quote-progress-9';

const SIDEBAR_RATE_LIMIT = 10;
const names = {
  valid: '报价有效', changed: '待确认变化', unavailable: '原方案未返回', uncertain: '部分返回后超时',
  unselected: '请选择报价', loading: '正在更新', collecting: '更新中 · 已失效', empty: '暂无可用报价',
  error: '获取失败', expired: '报价已过期', stale: '待保存重算'
};
const sortModes = [['smart', '智能推荐'], ['price', '价格最低'], ['speed', '时效最快']];
const sortByQuote = new Map();

export const getSidebarSort = id => sortByQuote.get(id) ?? 'smart';
export function setSidebarSort(id, mode) {
  if (sortModes.some(([key]) => key === mode)) sortByQuote.set(id, mode);
}

const carrierName = rate => rate?.carrierName || carrierProfiles[rate?.carrierId]?.name || '承运商';
const refreshing = quote => quote.query?.status === 'loading';
const available = quote => quote.rates.filter(rate => rate.expiresAt > Date.now());
const action = (quote, name, text, className = 'btn small', extra = '') => `<button type="button" class="${className}" data-action="${name}" data-quote="${e(quote.id)}" ${extra}>${text}</button>`;
const compactMoney = cents => '$' + (Math.abs(cents) / 100).toFixed(cents % 100 === 0 ? 0 : 2);
const compactEta = eta => (eta ? eta.replace(/^\d{4}-/, '').replace('-', '/') : '');

function carrierLogo(rate, large = false) {
  const logo = rate?.logo || carrierProfiles[rate?.carrierId]?.logo;
  const cls = `${large ? 'quote-logo-lg' : 'quote-logo-sm'}${logo === 'WARP.svg' ? ' is-dark' : ''}`;
  if (!logo) {
    const abbr = String(rate?.carrierId || 'LTL').replace(/^ftl-/, '').slice(0, 3).toUpperCase();
    return `<span class="${cls} is-fallback" aria-hidden="true">${e(abbr)}</span>`;
  }
  return `<span class="${cls}"><img src="../assets/carriers/${e(logo)}" alt=""${logo === 'WARP.svg' ? ' class="carrier-logo-dark"' : ''}></span>`;
}

export function quoteRefreshControl(quote) {
  const state = quoteStatus(quote);
  const isStale = !refreshing(quote) && state === 'stale';
  if (state === 'valid' && !refreshing(quote)) {
    return `<span class="quote-head-actions">${action(quote, 'change-rate', '更换报价', 'link quote-head-action')}${action(quote, 'refresh-rates', `${icon('refresh')}<span>更新</span>`, 'link quote-refresh')}</span>`;
  }
  const label = refreshing(quote) ? '更新中' : isStale ? '保存并重算' : '更新';
  const cls = `link quote-refresh${isStale ? ' is-stale' : ''}`;
  return action(quote, 'refresh-rates', `${icon('refresh', refreshing(quote) ? 'is-spinning' : '')}<span>${label}</span>`, cls, refreshing(quote) ? 'disabled aria-busy="true"' : '');
}

function skeleton(count = 3, compact = false) {
  return `<div class="quote-skeleton${compact ? ' compact' : ''}" aria-hidden="true">${Array.from({ length: count }, () => '<div class="quote-skeleton-row"><i></i><span><b></b><b></b></span><em></em></div>').join('')}</div>`;
}

function demoTools(quote) {
  return quoteProvider() === 'demo'
    ? `<details class="quote-demo-tools" data-preserve="demo"><summary>演示报价场景</summary><div class="quote-demo-controls"><label><span class="sr-only">选择演示报价场景</span><select data-action="quote-demo-scenario" data-quote="${e(quote.id)}" aria-label="选择演示报价场景">${Object.entries(quoteDemoScenarios).map(([key, label]) => `<option value="${key}"${(quote.demoScenario || 'normal') === key ? ' selected' : ''}>${label}</option>`).join('')}</select></label>${action(quote, 'refresh-rates', '运行', 'btn small', refreshing(quote) ? 'disabled' : '')}</div><p>仅改变演示报价结果，不发起真实下单。</p></details>`
    : '';
}

export function quoteQueryNotice(quote) {
  const count = available(quote).length;
  if (refreshing(quote)) return `<p class="quote-query-notice" role="status">${icon('refresh', 'is-spinning')} ${count ? `已收到 ${count} 条报价，其他报价仍在获取` : '正在获取报价，结果将陆续显示'}</p>`;
  const error = quote.query?.error || quote.providerError;
  if (!quote.rates.length) return `<div class="quote-result-message" role="status"><p class="quote-query-notice${error ? ' warning' : ''}">${error ? e(error) : '本次未获取到可用报价，填写资料已保留。'}</p><div class="actions quote-result-actions">${action(quote, 'refresh-rates', '重新获取报价')}${action(quote, 'manual-quote', '转人工询价')}${action(quote, 'edit-quote-input', '修改询价条件', 'link')}</div></div>`;
  if (error) return `<p class="quote-query-notice warning" role="status">${e(error)}${count ? ' 已返回的有效报价仍可选用。' : ''}</p>`;
  return '';
}

export function quoteLoadingCards() {
  return `<div class="panel quote-waiting"><strong>正在获取报价</strong><p>报价将陆续显示，无需重复提交。</p>${skeleton(3)}</div>`;
}

function fees(rate) {
  const rows = rate.provider?.charges?.length ? rate.provider.charges.map(row => [row.description || row.code, row.cents])
    : rate.provider ? [['API 总价', rate.total]] : [['运输费用', rate.freight], ['附加服务', rate.accessorial]];
  const summaryNote = rate.provider ? `API 总价 ${money(rate.total)}` : `运费 ${compactMoney(rate.freight)} · 附加 ${compactMoney(rate.accessorial)}`;
  return `<details class="quote-fees-inline" data-preserve="fees"><summary class="quote-fees-toggle"><strong>费用明细</strong><span>${e(summaryNote)}</span>${icon('chev')}</summary><dl class="quote-fees-body">${rate.reference ? `<div><dt>报价参考号</dt><dd>${e(rate.reference)}</dd></div>` : ''}${rows.map(([label, amount]) => `<div><dt>${e(label)}</dt><dd>${money(amount)}</dd></div>`).join('')}</dl></details>`;
}

function costRowsHtml(rate) {
  const rows = rate.provider?.charges?.length ? rate.provider.charges.map(row => [row.description || row.code, row.cents])
    : rate.provider ? [['API 总价', rate.total]] : [['运输费用', rate.freight], ['附加服务', rate.accessorial]];
  return `<dl class="quote-valid-costs">${rows.map(([label, amount]) => `<div><dt>${e(label)}</dt><dd>${money(amount)}</dd></div>`).join('')}</dl>`;
}

function insuranceSectionHtml(quote) {
  const insurance = quoteInsurance(quote);
  return `<section class="quote-insurance" aria-labelledby="insurance-heading">
    <div class="quote-insurance-head">
      <h3 id="insurance-heading">HYE 额外保险</h3>
      <button type="button" class="link quote-insurance-terms" data-action="insurance-terms">保险条款 ↗</button>
    </div>
    <p class="quote-insurance-description">直接下单适用卡车公司的基础赔付规则。货值较高时，建议加购 HYE 额外保险。</p>
    <dl class="quote-insurance-kv">
      <div><dt>投保货值 (USD)</dt><dd>${insurance.declaredValue ? money(insurance.declaredValue) : '<span class="is-muted">请填写货值申报</span>'}</dd></div>
      <div><dt>保险费用</dt><dd class="is-premium">+${money(insurance.premium)}</dd></div>
    </dl>
    <p class="quote-insurance-note">保费与投保货值为演示数据，具体保障范围以保险条款为准。${insurance.declaredValue ? '' : '填写货物明细中的货值申报后可投保下单。'}</p>
  </section>`;
}

function checkoutButtonsHtml(quote, rate) {
  const insurance = quoteInsurance(quote);
  return `<div class="quote-order-actions">
    <button type="submit" form="details-form" name="checkout" value="direct" class="btn quote-order-direct"><b>直接下单</b><span>${money(rate.total)}</span></button>
    <button type="submit" form="details-form" name="checkout" value="insured" class="btn primary quote-order-insured"${insurance.available ? '' : ' disabled'}><b>投保下单</b><span>${money(rate.total + insurance.premium)} · 含保费</span></button>
  </div>`;
}

function badgeFor(rate, minTotal, minDays, baseline, pending) {
  const days = transitDaysMax(rate);
  const isCheapest = rate.total === minTotal;
  const isFastest = days === minDays && Number.isFinite(minDays);
  const baseDays = transitDaysMax(baseline);
  if (isCheapest && isFastest) return '<span class="quote-tag best">性价比优选</span>';
  if (baseline && rate.total < baseline.total && Number.isFinite(baseDays) && days < baseDays) {
    return `<span class="quote-tag best">省${compactMoney(baseline.total - rate.total)}·快${baseDays - days}天</span>`;
  }
  if (isCheapest) return '<span class="quote-tag cheap">最低价</span>';
  if (isFastest) return '<span class="quote-tag fast">最快</span>';
  if (pending) return '<span class="quote-tag fresh">新返回</span>';
  return '';
}

function deltaLabel(rate, baseline) {
  if (!baseline) return '';
  const diff = rate.total - baseline.total;
  if (diff < -1) return `<em class="quote-delta save">省${compactMoney(baseline.total - rate.total)}</em>`;
  if (diff > 1) return `<em class="quote-delta more">+${compactMoney(diff)}</em>`;
  return '<em class="quote-delta same">同价</em>';
}

function options(quote, state, usable, current, baseline) {
  if (state === 'stale') return '';
  const validRates = available(quote);
  const candidates = usable && current ? validRates.filter(rate => rate.id !== current.id) : validRates;
  if (!candidates.length) return '';
  const pending = ['loading', 'collecting'].includes(state);
  const sortMode = getSidebarSort(quote.id);
  const minTotal = Math.min(...validRates.map(rate => rate.total));
  const minDays = Math.min(...validRates.map(transitDaysMax));
  const sorted = sortSidebarRates(candidates, sortMode, baseline);
  const rows = sorted.slice(0, SIDEBAR_RATE_LIMIT);
  const overflow = sorted.length - rows.length;
  const heading = usable
    ? (overflow > 0 ? `推荐报价 (${rows.length}/${sorted.length})` : `可切换报价 (${sorted.length})`)
    : pending ? `新返回报价 (${rows.length}${overflow > 0 ? '/' + sorted.length : ''})`
    : (overflow > 0 ? `精选报价 (${rows.length}/${sorted.length})` : `可选报价 (${sorted.length})`);
  const sortTabs = sortModes.map(([key, label]) => `<button type="button" class="quote-sort-btn" data-action="quote-sort" data-quote="${e(quote.id)}" data-sort="${key}" aria-pressed="${sortMode === key}">${label}</button>`).join('');
  return `<section class="quote-alternatives" aria-label="承运商可选报价">
    <div class="quote-alt-bar">
      <div class="quote-alt-head"><h3>${heading}</h3>${action(quote, 'change-rate', `完整对比 (${validRates.length}) ›`, 'link quote-compare-link')}</div>
      <div class="quote-sort-tabs" role="group" aria-label="报价排序">${sortTabs}</div>
    </div>
    <div class="quote-option-list">${rows.map(rate => {
      const eta = compactEta(orderListDates({ ...quote, rate }).delivery.date);
      const meta = [rate.name, rate.days, eta ? `${eta}达` : ''].filter(Boolean).join(' · ');
      return `<button type="button" class="quote-option" data-action="select-rate" data-quote="${e(quote.id)}" data-rate="${e(rate.id)}" aria-label="选用 ${e(carrierName(rate))} ${e(rate.name)}报价 ${money(rate.total)}"${state === 'stale' ? ' disabled' : ''}>
        ${carrierLogo(rate, false)}
        <span class="quote-option-main"><span class="quote-option-top"><strong>${e(carrierName(rate))}</strong>${badgeFor(rate, minTotal, minDays, baseline, pending)}</span><small title="${e(meta)}">${e(meta)}</small></span>
        <span class="quote-option-price"><b>${money(rate.total)}</b>${deltaLabel(rate, baseline)}</span>
      </button>`;
    }).join('')}</div>
  </section>`;
}

export function quoteSidebar(quote, message = '') {
  const state = quoteStatus(quote), current = selectedRate(quote), loading = refreshing(quote);
  const usable = ['valid', 'changed'].includes(state) && Boolean(current);
  const allValid = available(quote);
  const count = allValid.length;
  const pending = ['loading', 'collecting'].includes(state);
  const accepted = quote.acceptedRate;
  const baseline = usable ? current : accepted;
  const title = {
    loading: '正在重新询价', collecting: `更新中 · 已返回 ${count} 条`, empty: '暂无可用报价', error: '报价获取失败',
    unavailable: '原方案本次未返回', uncertain: '部分返回后超时', unselected: '请选择报价', expired: '原报价已过期', stale: '计价资料已变化'
  }[state];

  let summary = '';
  let validCardFlow = '';
  if (state === 'valid' && current) {
    const eta = compactEta(orderListDates({ ...quote, rate: current }).delivery.date);
    const expires = Number.isFinite(current.expiresAt) ? new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date(current.expiresAt)) : '待确认';
    validCardFlow = `<section class="quote-side-summary is-valid-card" aria-label="报价摘要" data-quote-state="valid">
      <div class="quote-valid-carrier">
        ${carrierLogo(current, true)}
        <div class="quote-valid-carrier-info">
          <strong>${e(carrierName(current))}</strong>
          ${current.reference ? `<small title="${e(current.reference)}">${e(current.reference)}</small>` : ''}
        </div>
        <span class="status paid">${names.valid}</span>
      </div>
      <p class="quote-valid-service">${e(current.name)}</p>
      <div class="quote-valid-total">
        <span>${current.provider ? '沙盒报价合计 (USD)' : '运输费用合计 (USD)'}</span>
        <strong>${money(current.total)}</strong>
      </div>
      <dl class="quote-valid-schedule">
        <div><dt>预计时效</dt><dd>${e(current.days)}</dd></div>
        <div><dt>预计送达</dt><dd>${eta ? e(eta) : '待确认'}</dd></div>
        <div><dt>有效至</dt><dd>${e(expires)}</dd></div>
      </dl>
      ${costRowsHtml(current)}
      ${current.provider ? '' : insuranceSectionHtml(quote)}
    </section>`;
  } else if (usable) {
    const eta = orderListDates({ ...quote, rate: current }).delivery.date;
    const expires = Number.isFinite(current.expiresAt) ? new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).format(new Date(current.expiresAt)) : '待确认';
    const changes = state === 'changed' && quote.acceptedFor ? pricingChanges(quote.acceptedFor, quote.pricedFor) : [];
    const changeNote = state === 'changed' ? `<div class="quote-state-notice warning">
      <strong>${accepted?.total !== current.total ? `${money(accepted?.total ?? current.total)} → ${money(current.total)}` : changes.length ? '询价条件已变化' : '费用或时效已变化'}</strong>
      <p>${[changes.join('、'), accepted?.days && accepted.days !== current.days ? `时效 ${accepted.days} → ${current.days}` : ''].filter(Boolean).join(' · ') || '请核对新报价条款后继续'}</p>
    </div>` : '';
    summary = `<div class="quote-hero-head">
        ${carrierLogo(current, true)}
        <div class="quote-hero-title">
          <strong>${e(carrierName(current))}</strong>
          <small title="${e(current.name)}">${e(current.name)}</small>
        </div>
        <span class="status ready">${names[state]}</span>
      </div>
      <div class="quote-hero-primary">
        <div class="quote-hero-price"><strong>${money(current.total)}</strong><span>USD</span></div>
        <span class="quote-hero-transit">${e(current.days)}</span>
      </div>
      <p class="quote-hero-meta">${eta ? `预计 ${e(eta)} 送达` : '送达日期待确认'} · 有效至 ${e(expires)}</p>
      ${fees(current)}
      ${changeNote}`;
  } else {
    const staleChanges = state === 'stale' ? pricingChanges(quote.pricedFor, pricingSnapshot(quote.shipment)) : [];
    const error = quote.query?.error || quote.providerError;
    const prevRef = accepted ?? current;
    const subtitle = state === 'loading' ? '点击更新后原方案已失效，报价将在 1–3 秒内陆续返回。'
      : state === 'collecting' ? `原选中方案已失效；已返回 ${count} 条新报价，点选下方方案可立即恢复。`
      : state === 'unavailable' ? '原选中方案本次未返回，填写内容已保留，请在下方重新点选。'
      : state === 'uncertain' ? `${error || '部分承运商响应超时'}；下方已返回的报价仍可直接选用。`
      : state === 'expired' ? '原选中报价已过有效期，请点击「更新」或从下方另选有效方案。'
      : state === 'empty' ? '本次未获取到可用报价，已保留填写资料，可修改条件或转人工。'
      : state === 'error' ? `${e(error || '本次询价失败')}；已保留填写资料，可重试或转人工。`
      : '请从下方选定一条有效报价后继续核对订单。';
    const invalidCard = prevRef ? `<div class="quote-hero-invalid" aria-label="原选中方案（已失效）">
      <div class="quote-invalid-tag">${state === 'stale' ? '原选历史对照 · 已随条件变更失效' : '原选历史对照 · 已失效'}</div>
      <div class="quote-invalid-row">
        ${carrierLogo(prevRef, false)}
        <div><strong>${e(carrierName(prevRef))}</strong><small>${e(prevRef.name)} · ${e(prevRef.days)}</small></div>
        <b class="quote-invalid-price">${money(prevRef.total)}</b>
      </div>
    </div>` : '';
    const staleChips = state === 'stale' && staleChanges.length
      ? `<div class="quote-stale-chips" aria-label="已变动的计价因素">${staleChanges.map(item => `<span class="quote-stale-chip">${e(item)}</span>`).join('')}</div>`
      : '';
    summary = `<div class="quote-hero-head quote-hero-state">
        <h3 class="quote-state-title">${title}</h3>
        <span class="status ${pending ? 'transit' : 'ready'}">${names[state]}</span>
      </div>
      ${staleChips}
      ${invalidCard}
      ${state === 'stale' ? '' : `<p class="quote-state-description">${subtitle}</p>`}`;
  }

  const staleGuide = state === 'stale' ? (() => {
    const staleCount = pricingChanges(quote.pricedFor, pricingSnapshot(quote.shipment)).length || 1;
    return `<div class="quote-stale-guide" role="status">
      <strong>请保存修改并重新询价</strong>
      <ul>
        <li>影响运费的 ${staleCount} 项条件已变更，原报价不可用于下单。</li>
        <li>联系人、营业时间及备注等非计价资料已自动保留。</li>
        <li>点击下方按钮立即按最新条件获取承运商报价。</li>
      </ul>
    </div>${count ? `<p class="quote-stale-collapsed">原 ${count} 条旧报价已暂停选用，重算完成后将自动匹配或供您重选最新方案。</p>` : ''}`;
  })() : '';
  const errorNotice = usable && (quote.query?.error || quote.providerError)
    ? `<div class="quote-state-notice warning" role="status"><strong>部分报价未获取成功</strong><p>${e(quote.query?.error || quote.providerError)}</p></div>`
    : '';
  const emptyBox = ['empty', 'error'].includes(state)
    ? `<div class="quote-empty"><span>${icon('search')}</span><strong>填写内容已保存</strong><p>可以调整询价条件后重试，或转人工获取报价。</p><div>${action(quote, 'edit-quote-input', '修改询价条件', 'link')}${action(quote, 'refresh-rates', '重新查询', 'link')}${state === 'error' ? action(quote, 'manual-quote', '转人工询价', 'link') : ''}</div></div>`
    : '';

  let primary, hint;
  if (state === 'valid') {
    if (current.provider && !current.provider.bookingHandle) {
      hint = '需更新报价，建立本机沙盒订单快照';
      primary = action(quote, 'refresh-rates', '更新报价后核对', 'btn primary', loading ? 'disabled' : '');
    } else if (current.provider) {
      hint = loading ? '已选新报价可用，无需等待其他报价' : '报价有效，可继续核对沙盒订单';
      primary = '<button type="submit" class="btn primary" form="details-form">核对沙盒订单</button>';
    } else {
      hint = '确认下单后，按所选方案从余额扣款。';
      primary = checkoutButtonsHtml(quote, current);
    }
  } else if (state === 'changed') {
    hint = '确认新的价格与条件后可继续核对';
    primary = action(quote, 'select-rate', '接受新报价', 'btn primary', `data-rate="${e(current.id)}"`);
  } else if (state === 'stale') {
    hint = '将保存当前提送货及货物条件，并重新向承运商询价';
    primary = action(quote, 'refresh-rates', '保存并重新询价', 'btn primary quote-requote-btn');
  } else if (pending) {
    hint = count ? '原方案已失效 · 点选上方新报价可立即继续' : '原方案已失效 · 正在接收承运商新报价';
    primary = `<button class="btn primary" type="button" disabled>${count ? '请先在上方选定报价' : '正在获取报价…'}</button>`;
  } else if (['unavailable', 'unselected', 'uncertain'].includes(state) || (state === 'expired' && count)) {
    hint = '点选上方报价即可恢复核对，也可打开完整对比';
    primary = action(quote, 'change-rate', '查看全部报价对比', 'btn primary');
  } else if (state === 'empty') {
    hint = '将带入当前提送货和货物信息';
    primary = action(quote, 'manual-quote', '转人工询价', 'btn primary');
  } else {
    hint = '查询失败不代表没有可用承运商';
    primary = action(quote, 'refresh-rates', state === 'error' ? '重新获取报价' : '更新报价', 'btn primary');
  }

  return `${summary ? `<section class="quote-side-summary" aria-label="报价摘要" data-quote-state="${state}">${summary}</section>` : ''}
    <div class="quote-side-scroll" tabindex="0" role="region" aria-label="报价详情与可选方案">${validCardFlow}${errorNotice}${staleGuide}
      ${options(quote, state, usable, current, baseline)}
      ${loading ? `<div class="quote-pending"><p role="status">${icon('refresh', 'is-spinning')} ${count ? '继续接收其余承运商报价…' : '正在联系承运商获取报价…'}</p>${skeleton(count ? 1 : 3, count > 0)}</div>` : ''}
      ${emptyBox}${message ? `<p class="quote-message" role="status">${e(message)}</p>` : ''}${demoTools(quote)}</div>
    <footer class="quote-side-footer${state === 'valid' && !current?.provider ? ' is-checkout' : ''}">${hint ? `<p class="quote-checkout-note">${hint}</p>` : ''}${primary}</footer>`;
}

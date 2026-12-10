import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createShareSnapshot, decodeShareToken, formatShareSummary,
  isClientAuthenticated, maskShareSnapshot, resolveShareInput, setClientAuthenticated
} from '../oms/quote-share.js';
import { currentState, dateInZone, exampleShipment, forkSharedQuote, isRecentQuote, saveQuote, chooseRate, toggleQuoteStar, updateQuote } from '../oms/model.js';
import { dismissPortalNotice, noticesForRoute, readDismissedNotices } from '../oms/portal-notices.js';
import {
  AUTH_AGREEMENT_VERSION, DEFAULT_DEMO_ACCOUNT, authenticateDemoAccount,
  evaluatePasswordStrength, readRememberedEmail, registerDemoAccount
} from '../oms/auth-demo.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: key => map.delete(key)
  };
}

test('share snapshot captures full details, isolates original vs forked quote IDs, and resolves both code and URL', () => {
  const storage = memoryStorage();
  const base = saveQuote({
    ...exampleShipment(),
    origin: '120 Secret Warehouse Way, Los Angeles, CA 90001',
    destination: '85 Hidden Receiving Blvd, Chicago, IL 60601'
  });
  const selected = chooseRate(base.id, base.rates[0].id);
  const fullDetails = {
    originCompany: 'Alpha Confidential Mfg',
    originUnit: 'Dock 9',
    originContact: 'Alice Zhang',
    originEmail: 'alice.secret@example.com',
    originPhone: '+1 213 555 0199',
    originPhoneExtension: '301',
    originReference: 'PU-SECRET-991',
    originNotes: 'Gate code 4488',
    originOpensAt: '08:00',
    originClosesAt: '16:30',
    destinationCompany: 'Beta Private DC',
    destinationUnit: 'Bay 4',
    destinationContact: 'Bob Li',
    destinationEmail: 'bob.private@example.com',
    destinationPhone: '+1 312 555 0188',
    destinationReference: 'DEL-SECRET-772',
    destinationNotes: 'Ring bell at North Dock',
    destinationOpensAt: '09:00',
    destinationClosesAt: '17:00',
    pickupEnd: '16:00',
    destinationDate: '2026-12-18',
    commodity: '精密电子配件'
  };
  const withDetails = updateQuote(selected.id, { details: fullDetails });

  const created = createShareSnapshot(withDetails, { liveDetails: fullDetails, units: 'metric', baseUrl: 'https://example.test/oms/' }, storage);
  assert.match(created.shareCode, /^HYE-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  assert.ok(created.shareUrl.includes('#share/HYE1.'));

  // Mutating original quote afterwards never affects the immutable snapshot
  updateQuote(withDetails.id, { details: { ...fullDetails, originContact: 'MODIFIED_ORIGINAL' } });

  const fromCode = resolveShareInput(created.shareCode, storage);
  assert.equal(fromCode.snapshot.details.originContact, 'Alice Zhang');
  assert.equal(fromCode.snapshot.details.destinationReference, 'DEL-SECRET-772');

  const fromUrl = resolveShareInput(created.shareUrl, storage);
  assert.equal(fromUrl.snapshot.sourceQuoteId, withDetails.id);
  assert.equal(fromUrl.snapshot.units, 'metric');

  const forked = forkSharedQuote(fromUrl.snapshot);
  assert.ok(forked);
  assert.notEqual(forked.id, withDetails.id);
  assert.equal(forked.stage, 'details');
  assert.equal(forked.details.originContact, 'Alice Zhang');
  assert.equal(forked.details.originEmail, 'alice.secret@example.com');
  assert.equal(forked.details.originPhoneExtension, '301');
  assert.equal(forked.details.destinationCompany, 'Beta Private DC');
  assert.equal(forked.sharedFrom.quoteId, withDetails.id);

  // Mutating forked quote never affects original quote
  updateQuote(forked.id, { details: { ...forked.details, destinationContact: 'FORKED_ONLY' } });
  const latestOriginal = currentState().quotes.find(entry => entry.id === withDetails.id);
  assert.equal(latestOriginal.details.destinationContact, 'Bob Li');

  // Guest view HTML and masked summary must omit sensitive fields
  const masked = maskShareSnapshot(fromUrl.snapshot);
  assert.equal(masked.maskedQuoteId.includes(withDetails.id), false);
  assert.equal(masked.originLabel.includes('120 Secret'), false);
  assert.equal(masked.destinationLabel.includes('85 Hidden'), false);
  assert.ok(masked.originLabel.includes('90001'));
  assert.ok(masked.destinationLabel.includes('60601'));

  const decoded = decodeShareToken(created.token);
  assert.equal(decoded.shareCode, created.shareCode);
  assert.ok(formatShareSummary(decoded, created.shareUrl).includes(created.shareCode));
});

test('guestShareView strips PII from rendered HTML and exposes login/register CTA', async () => {
  globalThis.document = { addEventListener() {} };
  const { guestShareView, workflowHeader } = await import('../oms/views.js').finally(() => { delete globalThis.document; });
  const storage = memoryStorage();
  const base = saveQuote({
    ...exampleShipment(),
    origin: '777 Classified St, Los Angeles, CA 90001',
    destination: '999 Private Ave, Chicago, IL 60601'
  });
  const chosen = chooseRate(base.id, base.rates[0].id);
  const full = updateQuote(chosen.id, {
    details: {
      originCompany: 'Hidden Corp LLC',
      originContact: 'Secret Contact Person',
      originEmail: 'hidden@secret.example',
      originPhone: '+1 213 555 9876',
      originReference: 'PU-CONFIDENTIAL-88',
      destinationCompany: 'Masked Consignee Co',
      destinationContact: 'Hidden Consignee',
      destinationEmail: 'consignee@secret.example',
      destinationPhone: '+1 312 555 6543',
      destinationReference: 'DEL-CONFIDENTIAL-99'
    }
  });
  const created = createShareSnapshot(full, { liveDetails: full.details }, storage);
  const html = guestShareView(created.snapshot, created.token);

  for (const sensitive of ['777 Classified St', '999 Private Ave', 'Hidden Corp LLC', 'Secret Contact Person', 'hidden@secret.example', '9876', 'PU-CONFIDENTIAL-88', 'Masked Consignee Co', 'consignee@secret.example', 'DEL-CONFIDENTIAL-99', full.id]) {
    assert.equal(html.includes(sensitive), false, `Guest HTML leaked sensitive string: ${sensitive}`);
  }
  assert.ok(html.includes('登录并接手询价单'));
  assert.ok(html.includes('注册新账号并自动导入'));
  assert.ok(html.includes(created.shareCode));

  const header = workflowHeader('details', full, false, 'ltl');
  assert.ok(header.path.includes('data-action="share-quote"'));
  assert.ok(header.path.includes('分享询价'));

  assert.equal(isClientAuthenticated(storage), true);
  setClientAuthenticated(false, storage);
  assert.equal(isClientAuthenticated(storage), false);
  setClientAuthenticated(true, storage);
  assert.equal(isClientAuthenticated(storage), true);
});

test('quote history limits recent tabs to last 7 days, supports search, and keeps starred quotes permanently', async () => {
  globalThis.document = { addEventListener() {} };
  const { filterQuoteHistory, quoteHistoryDialog } = await import('../oms/views.js').finally(() => { delete globalThis.document; });
  const recentQuote = saveQuote({
    ...exampleShipment(),
    origin: '100 Fresh Rd, Seattle, WA 98101',
    destination: '200 Modern Ave, Denver, CO 80202'
  });
  const oldDay = dateInZone('America/Los_Angeles', -14);
  const oldStarred = toggleQuoteStar(saveQuote({
    ...exampleShipment(),
    origin: '500 Vintage Blvd, Miami, FL 33101',
    destination: '600 Historic Way, Atlanta, GA 30301'
  }).id);
  const oldQuotesList = currentState().quotes.map(q => q.id === oldStarred.id ? { ...q, date: oldDay } : q);
  const mutatedOld = oldQuotesList.find(q => q.id === oldStarred.id);
  assert.equal(isRecentQuote(recentQuote), true);
  assert.equal(isRecentQuote(mutatedOld), false);

  const allRecent = filterQuoteHistory(oldQuotesList, currentState().orders, { filter: 'all', query: '' });
  assert.equal(allRecent.rows.some(q => q.id === mutatedOld.id), false);
  assert.equal(allRecent.rows.some(q => q.id === recentQuote.id), true);

  const searched = filterQuoteHistory(oldQuotesList, currentState().orders, { filter: 'all', query: 'Seattle 80202' });
  assert.equal(searched.rows.some(q => q.id === recentQuote.id), true);
  assert.equal(searched.rows.every(q => q.id !== 'QT-DEMO-104'), true);

  const starredResult = filterQuoteHistory(oldQuotesList, currentState().orders, { filter: 'starred', query: 'Miami' });
  assert.equal(starredResult.rows.length, 1);
  assert.equal(starredResult.rows[0].id, mutatedOld.id);

  const dialogHtml = quoteHistoryDialog(oldQuotesList, currentState().orders, 'imperial', { filter: 'starred', query: '' });
  assert.ok(dialogHtml.includes('已收藏'));
  assert.ok(dialogHtml.includes('超过7天'));
  assert.ok(dialogHtml.includes('name="historyQuery"'));
});

test('portal notices follow Scheme B placement and persist dismissals cleanly', () => {
  const storage = memoryStorage();
  const dash = noticesForRoute('dashboard', readDismissedNotices(storage));
  assert.deepEqual(dash.map(n => n.kind), ['weather', 'holiday', 'campaign']);

  for (const route of ['quote', 'rates', 'orders']) {
    const ops = noticesForRoute(route, readDismissedNotices(storage));
    assert.deepEqual(ops.map(n => n.kind), ['weather', 'holiday']);
  }
  for (const quiet of ['details', 'billing', 'tickets', 'account', 'custom', 'guest-share', 'auth']) {
    assert.deepEqual(noticesForRoute(quiet, readDismissedNotices(storage)), []);
  }

  dismissPortalNotice('weather-midwest-snow', storage);
  assert.deepEqual(noticesForRoute('dashboard', readDismissedNotices(storage)).map(n => n.kind), ['holiday', 'campaign']);
  assert.deepEqual(noticesForRoute('rates', readDismissedNotices(storage)).map(n => n.kind), ['holiday']);
});

test('simulated auth enforces reading and accepting user agreements on registration and verifies credentials', async () => {
  globalThis.document = { addEventListener() {} };
  const { authAgreementDialog, authView } = await import('../oms/views.js').finally(() => { delete globalThis.document; });
  const storage = memoryStorage();

  // Password strength levels
  assert.equal(evaluatePasswordStrength('123').level, 'weak');
  assert.equal(evaluatePasswordStrength('abc123').level, 'fair');
  assert.equal(evaluatePasswordStrength('Freight@2026!').level, 'strong');

  // Built-in demo login fails on wrong password or unknown user, succeeds on matching demo account
  const wrongPw = authenticateDemoAccount({ email: DEFAULT_DEMO_ACCOUNT.email, password: 'wrong' }, storage);
  assert.equal(wrongPw.ok, false);
  assert.equal(wrongPw.field, 'password');

  const unknownUser = authenticateDemoAccount({ email: 'nobody@company.com', password: 'demo123456' }, storage);
  assert.equal(unknownUser.ok, false);
  assert.equal(unknownUser.field, 'email');

  const demoOk = authenticateDemoAccount({ email: DEFAULT_DEMO_ACCOUNT.email, password: DEFAULT_DEMO_ACCOUNT.password }, storage);
  assert.equal(demoOk.ok, true);
  assert.equal(readRememberedEmail(storage), DEFAULT_DEMO_ACCOUNT.email);

  // Registration blocks when user has not read or checked agreements
  const basePayload = {
    company: 'Pacific Test Logistics',
    contact: '张明',
    phone: '+1 310 555 0144',
    email: 'ming@pacifictest.com',
    password: 'Secret#2026',
    confirmPassword: 'Secret#2026'
  };
  const unread = registerDemoAccount({ ...basePayload, hasReadTerms: false, agreed: false }, storage);
  assert.equal(unread.ok, false);
  assert.equal(unread.field, 'agreement');
  assert.equal(unread.needsRead, true);

  const unchecked = registerDemoAccount({ ...basePayload, hasReadTerms: true, agreed: false }, storage);
  assert.equal(unchecked.ok, false);
  assert.equal(unchecked.field, 'agreement');
  assert.ok(!unchecked.needsRead);

  const mismatch = registerDemoAccount({ ...basePayload, confirmPassword: 'other', hasReadTerms: true, agreed: true }, storage);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.field, 'confirmPassword');

  const registered = registerDemoAccount({ ...basePayload, hasReadTerms: true, agreed: true }, storage);
  assert.equal(registered.ok, true);
  assert.equal(registered.account.agreedVersion, AUTH_AGREEMENT_VERSION);

  // Duplicate email rejected
  const duplicate = registerDemoAccount({ ...basePayload, hasReadTerms: true, agreed: true }, storage);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.field, 'email');

  // Newly registered user can authenticate with their own password
  const relogin = authenticateDemoAccount({ email: 'MING@pacifictest.com', password: 'Secret#2026' }, storage);
  assert.equal(relogin.ok, true);
  assert.equal(relogin.account.company, 'Pacific Test Logistics');

  // Rendered views expose agreement controls cleanly
  const regHtml = authView({ tab: 'register', hasReadTerms: false });
  assert.ok(regHtml.includes('id="auth-agree-terms"'));
  assert.ok(regHtml.includes('《用户服务协议》'));
  assert.ok(regHtml.includes('需先阅读协议'));

  const modalUnreadHtml = authAgreementDialog({ docId: 'terms', hasRead: false });
  assert.ok(modalUnreadHtml.includes('id="confirm-agreement-btn"'));
  assert.ok(modalUnreadHtml.includes('disabled'));
});

export const AUTH_AGREEMENT_VERSION = 'v2026.12';
export const AUTH_ACCOUNTS_KEY = 'hye-oms-demo-accounts-v1';
export const AUTH_REMEMBERED_EMAIL_KEY = 'hye-oms-remembered-email-v1';

export const DEFAULT_DEMO_ACCOUNT = Object.freeze({
  email: 'shipping@example.com',
  password: 'demo123456',
  company: '环洋卡派演示企业 (Demo Shipper)',
  contact: '演示客户',
  phone: '+1 213 555 0100',
  agreedVersion: AUTH_AGREEMENT_VERSION,
  isDefaultDemo: true
});

export const authAgreements = Object.freeze({
  terms: {
    id: 'terms',
    title: '《HYE Freight 客户门户用户服务协议》',
    shortLabel: '用户服务协议',
    updatedAt: '2026-12-01',
    version: AUTH_AGREEMENT_VERSION,
    summary: '规范 HYE Freight 客户门户的询价、承运商匹配、托运下单、费用结算与争议处理规则。',
    sections: [
      {
        heading: '1. 服务范围与模拟环境说明',
        body: 'HYE Freight 客户门户为货主及贸易企业提供 LTL 零担、FTL 整车及定制运输的在线查价、运单管理、单据下载及工单协作能力。当前门户处于演示沙盒环境，演示报价、模拟充值与账单仅用于流程验证，不构成实际承运合同或真实资金划扣。'
      },
      {
        heading: '2. 企业账号注册与安全责任',
        body: '注册人应确保提交的公司名称、联系人及工作邮箱真实有效并获得企业授权。您应对登录凭证与 API 密钥妥善保管，任何通过您已认证会话发起的下单确认、分享链接导出与改单申请均视为您企业的有效业务指令。'
      },
      {
        heading: '3. 实时查价、方案有效期与价格变动',
        body: '系统展示的承运商报价基于提送货邮编、货物尺寸、毛重、货型密度与附加服务实时计算，每份报价均有明确的截至有效期。若您在报价过期后继续下单，或修改货物明细、提货日期与交接服务项，系统将提示重新核价并由您确认最新费用后再生成运单。'
      },
      {
        heading: '4. 货物申报与附加服务规范',
        body: '下单时需如实申报托盘/件数、外廓尺寸、实际重量、商品名称及商业/住宅装卸条件（例如是否需要升降尾板 Liftgate、预约派送或内进配送）。因现场实际情况与申报不符而产生的承运商二次派送费、尾板费或重称差价，将通过补收账单通知核对。'
      },
      {
        heading: '5. 货物保障与理赔申诉协作',
        body: '您可在核对订单环节按申报货值自主选择是否投保附加运输保障。如发生货损、短少或异常补收费，请自签收或账单发出之日起在规定时效内通过「工单与申诉」上传 POD 签收单、现场照片及商业发票，HYE 客服团队将协同承运商全程跟进。'
      },
      {
        heading: '6. 协议更新与生效确认',
        body: `本协议当前版本为 ${AUTH_AGREEMENT_VERSION}。当核心业务条款发生重大变更时，平台将通过门户顶部滚动公告及账号通知提前公示，继续使用门户服务即视为确认最新适用条款。`
      }
    ]
  },
  privacy: {
    id: 'privacy',
    title: '《隐私与货运数据保护政策》',
    shortLabel: '隐私与数据保护政策',
    updatedAt: '2026-12-01',
    version: AUTH_AGREEMENT_VERSION,
    summary: '说明 HYE Freight 如何收集、脱敏、存储与保护您的企业资料、联系人及运单数据。',
    sections: [
      {
        heading: '1. 业务信息收集边界',
        body: '我们仅收集与货运履约直接相关的信息，包括企业名称、联系人姓名、工作邮箱、联系电话、提送货完整地址、参考单号（PU# / DEL# / PO#）以及您主动保存至地址簿的常用仓库信息。'
      },
      {
        heading: '2. 询价分享码与访客脱敏保护',
        body: '当您生成询价分享链接或分享码时，未登录的外部访客仅能查看城市/邮编级别的线路、货物件数重量与承运商参考价；您的公司抬头、联系人姓名、电话、邮箱、门牌详址及内部参考单号将被自动脱敏隐藏，仅在接收方完成登录授权后方可生成独立副本。'
      },
      {
        heading: '3. 演示环境本地存储说明',
        body: '本演示门户的注册账号、偏好设置、未完成询价草稿、收藏记录及协议勾选状态保存在您当前浏览器的 localStorage / sessionStorage 中，不会上传至未经授权的第三方商业广告或个人征信平台。'
      },
      {
        heading: '4. 账号管理与数据控制权',
        body: '您可随时在「账号管理」中修改联系人与账单邮箱、管理常用地址簿或轮换演示 API 密钥，也可随时退出登录切回访客预览视角或清除本地演示缓存。'
      }
    ]
  }
});

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function evaluatePasswordStrength(password = '') {
  const value = String(password);
  if (!value) return { score: 0, level: 'none', label: '请输入至少 6 位密码' };
  if (value.length < 6) return { score: 1, level: 'weak', label: '密码强度：较弱（至少需要 6 位字符）' };
  let score = 1;
  if (value.length >= 10) score += 1;
  if (/[a-zA-Z]/.test(value) && /\d/.test(value)) score += 1;
  if ((/[a-z]/.test(value) && /[A-Z]/.test(value)) || /[^a-zA-Z0-9]/.test(value)) score += 1;
  if (score <= 1) return { score: 1, level: 'weak', label: '密码强度：较弱（建议搭配字母与数字）' };
  if (score === 2) return { score: 2, level: 'fair', label: '密码强度：中等' };
  return { score: Math.min(score, 4), level: 'strong', label: '密码强度：高强度' };
}

export function listDemoAccounts(storage = globalThis.localStorage) {
  let stored = [];
  try {
    const parsed = JSON.parse(storage?.getItem(AUTH_ACCOUNTS_KEY) || '[]');
    if (Array.isArray(parsed)) stored = parsed.filter(item => item && normalizeEmail(item.email));
  } catch {
    stored = [];
  }
  const byEmail = new Map();
  byEmail.set(DEFAULT_DEMO_ACCOUNT.email, { ...DEFAULT_DEMO_ACCOUNT });
  for (const entry of stored) {
    const email = normalizeEmail(entry.email);
    if (!email || email === DEFAULT_DEMO_ACCOUNT.email) continue;
    byEmail.set(email, {
      email,
      password: String(entry.password ?? ''),
      company: String(entry.company ?? '').trim(),
      contact: String(entry.contact ?? '').trim(),
      phone: String(entry.phone ?? '').trim(),
      agreedVersion: String(entry.agreedVersion ?? AUTH_AGREEMENT_VERSION),
      agreedAt: entry.agreedAt || ''
    });
  }
  return [...byEmail.values()];
}

export function readRememberedEmail(storage = globalThis.localStorage) {
  try {
    return String(storage?.getItem(AUTH_REMEMBERED_EMAIL_KEY) ?? '');
  } catch {
    return '';
  }
}

export function saveRememberedEmail(email, storage = globalThis.localStorage) {
  try {
    const clean = normalizeEmail(email);
    if (clean) storage?.setItem(AUTH_REMEMBERED_EMAIL_KEY, clean);
    else storage?.removeItem(AUTH_REMEMBERED_EMAIL_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function authenticateDemoAccount({ email, password, remember = true } = {}, storage = globalThis.localStorage) {
  const cleanEmail = normalizeEmail(email);
  const cleanPassword = String(password ?? '');
  if (!cleanEmail || !emailPattern.test(cleanEmail)) {
    return { ok: false, field: 'email', error: '请输入有效的企业工作邮箱地址。' };
  }
  if (!cleanPassword) {
    return { ok: false, field: 'password', error: '请输入登录密码。' };
  }
  const matched = listDemoAccounts(storage).find(account => account.email === cleanEmail);
  if (!matched) {
    return {
      ok: false,
      field: 'email',
      error: `未找到邮箱 ${cleanEmail} 对应的模拟账号，请先切换至「注册新账号」（默认演示密码为 ${DEFAULT_DEMO_ACCOUNT.password}）。`
    };
  }
  if (matched.password !== cleanPassword) {
    const hint = matched.isDefaultDemo ? `（演示账号密码为 ${DEFAULT_DEMO_ACCOUNT.password}）` : '';
    return { ok: false, field: 'password', error: `登录密码不正确${hint}，请核对后重试。` };
  }
  saveRememberedEmail(remember ? cleanEmail : '', storage);
  return { ok: true, account: matched };
}

export function registerDemoAccount(payload = {}, storage = globalThis.localStorage) {
  const company = String(payload.company ?? '').trim();
  const contact = String(payload.contact ?? '').trim();
  const phone = String(payload.phone ?? '').trim();
  const email = normalizeEmail(payload.email);
  const password = String(payload.password ?? '');
  const confirmPassword = payload.confirmPassword !== undefined ? String(payload.confirmPassword) : password;
  const hasReadTerms = Boolean(payload.hasReadTerms);
  const agreed = Boolean(payload.agreed);

  if (!company) return { ok: false, field: 'company', error: '请填写企业或公司名称。' };
  if (!contact) return { ok: false, field: 'contact', error: '请填写主要联系人姓名。' };
  if (!email || !emailPattern.test(email)) return { ok: false, field: 'email', error: '请输入有效的工作邮箱地址。' };
  if (password.length < 6) return { ok: false, field: 'password', error: '登录密码至少需要 6 位字符。' };
  if (password !== confirmPassword) return { ok: false, field: 'confirmPassword', error: '两次输入的密码不一致，请重新确认。' };
  if (!hasReadTerms) {
    return {
      ok: false,
      field: 'agreement',
      needsRead: true,
      error: '请先点击并阅读《HYE Freight 用户服务协议》与《隐私与货运数据保护政策》。'
    };
  }
  if (!agreed) {
    return { ok: false, field: 'agreement', error: '请勾选确认已阅读并同意用户服务协议与隐私政策。' };
  }

  const existing = listDemoAccounts(storage);
  if (existing.some(account => account.email === email)) {
    return { ok: false, field: 'email', error: '该工作邮箱已被注册，请直接登录或更换其他邮箱。' };
  }

  const created = {
    email,
    password,
    company,
    contact,
    phone: phone || DEFAULT_DEMO_ACCOUNT.phone,
    agreedVersion: AUTH_AGREEMENT_VERSION,
    agreedAt: new Date().toISOString()
  };
  const customOnly = existing.filter(account => !account.isDefaultDemo);
  customOnly.push(created);
  try {
    storage?.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(customOnly));
    saveRememberedEmail(email, storage);
  } catch {
    // Ignore storage errors; session auth can still proceed in memory.
  }
  return { ok: true, account: created };
}

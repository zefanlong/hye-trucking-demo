'use strict';
const products = {
  fedex: {
    name:'FedEx Direct', category:'住宅大件交付', caption:'FIG. 01  /  RESIDENTIAL DELIVERY', alt:'住宅门前的厢式卡车', desc:'专为 150 磅以上发往私人住宅的家具、家电、健身器材等大件打造，一站替代“住宅费 + 尾板费 + 预约费 + 进门费”四重叠加。',
    options:['门口交付','预约到门','首个房间','指定房间'],
    states:[
      ['Basic · 门口交付','将货物交至约定的地面层门口、车库或车道外，无需预约、支持无签名交付，适合收货人可自行搬入室内的标准订单。','交付范围','地面层门口/车库外；单托上限 2,000 lbs，托盘含包装需符合安全落地条件。','适用与提醒','对收货时间无强制要求、预算敏感的 C 端大件首选；不提供入户及拆包服务。'],
      ['Basic by Appointment · 预约到门','交付至约定的地面层门口或车库外，提前与收货人约定时段并提供主动短信/邮件提醒，避免无人收货导致二次派送。','预约窗口','提供 2 小时精准送达窗口（具体以该票预约确认为准），解决收货人不在家痛点。','交付边界','预约仅解决“何时到”，不负责搬入室内；需搬入室内请选 Standard 或 Premium。'],
      ['Standard · 地面层首个房间','带 2 小时预约窗口，由配送人员搬运进入收货人一楼地面层首个可用室内空间（如玄关、客厅或车库内室），要求通道安全可达。','规格限制','单件重量上限 150 lbs（单托 2,000 lbs）；搭配 Freight Priority 干线时效更稳。','下单前问','确认门口台阶、门框宽度及地面层路径无障碍；如需上楼或指定房间请升级 Premium。'],
      ['Premium · 指定房间','白手套尊享交付：双人派送团队按 2 小时预约窗口搬入收货人指定的安全可达房间（含室内楼梯），可选拆包并带走包装垃圾与空托盘。','规格限制','单件重量上限 300 lbs（单托 2,000 lbs）；需要清走包装须在下单安排配送时同步勾选。','下单前问','提前核对单件重量、楼层楼梯转角、电梯尺寸及目标房间，避免现场超限无法上楼。']
    ], links:[['官方服务说明','https://www.fedexfreight.com/en-us/services/freight-direct']]
  },
  commercial: {
    name:'商业零担 LTL', category:'FedEx Freight', desc:'自营直采核心专线，多个货主共享干线运力。核心优势在于 20 ft / 20,000 lbs 满载放宽与 6 项高频附加费封顶保护，越重越稳越省。',
    options:['Priority 优先','Economy 经济'],
    states:[
      ['Priority · 交期优先','零售商快断货、工厂急等备件或高货值新品首选。官网典型运输时间为 1–3 个工作日（视起讫邮编），准点率与稳定性突出。','专线保障','享 20 ft / 20,000 lbs 满载放宽（7–10 托大票不易跳价转整车），尾板/受限区/进门搬运享不限重封顶保护。','赔付说明','常规全新商业件按实际 NMFC Class 最高赔付 $25/lb（单票事故上限 $100,000），高货值件可再配货运险。'],
      ['Economy · 弹性补货','适合库存充足、可提前排运的常规商业托盘货。官网典型运输时间为 3–6 个工作日，用少量交期弹性换取更有竞争力的干线运价。','专线保障','同样享有 20 ft / 20,000 lbs 满载豁免与高频附加费封顶保护，重货尾板及受限地址成本可控。','发货示例','8 托常规备货从海外仓发往经销商月台，先确认最晚收货日，再对比该线路 Priority 与 Economy 报价。']
    ], links:[['FedEx 零担产品','https://www.fedexfreight.com/en-us/services']]
  },
  delivery: {
    name:'同城派送与全国零担',category:'全美多承运商智能优选网络',caption:'FIG. 02  /  LOCAL DELIVERY',alt:'城市配送车辆在商用收货点卸货',desc:'本地网络支持同城拼载与专车直送；跨城仓到仓标准托盘可实时比对全美多承运商，匹配 All-in 落地总价最优方案。',
    options:['本地拼载','本地专车','全国零担'],
    states:[
      ['拼载配送','例如 1–6 托货从本地仓补往门店或商业客户，与其他订单共用车厢按路线提送。在同城服务区内，提货地当地时间 09:00 前订舱可查看标准当日达。','适用条件','需核对起讫邮编是否在当日达服务区、备货完成时间及两端关门时间（需预留充足作业窗口）。'],
      ['专车直送','承运车辆空车到达提货点，只装本票货物，提货后点对点直达目的地，全程不经分拨中转，大幅降低货损与延误风险。','核心优势','适合急件、高货值、异形不可叠放或需要独享运力的本地订单，可按需预约提货与交货时段。','报价提示','实际可用车型（厢货/直卡/带尾板）、接货时间及费用以该票实时报价为准。'],
      ['全国零担 · 商业月台到月台','跨城配送时系统智能优选全美主流合作承运商，适合标准 48"×40" 托盘、两端有月台（Dock）、对时效有一定弹性的商业订单。','选渠要点','横向对比承运商预计天数、整票 All-in 总价及满载/泡货规则；无月台需提前申报尾板（Liftgate）。','防雷提示','发往 FBA、商超或受限地址时，注意避开固定高额加费承运商，必要时切换自营核心专线。']
    ],links:[]
  },
  pallet:{
    name:'托盘一口价与 FAK',category:'全美多承运商智能优选网络',caption:'FIG. 03  /  PALLET PRICING',alt:'仓库内绑扎固定的托盘货物',desc:'直发专网按起讫邮编与计费托位一口价打包；覆盖范围以外可走合作承运商 FAK 协议价。量准打托外廓尺寸是锁价关键。',
    options:['直发专网 · 按托价','合作承运商 · FAK'],
    states:[
      ['按线路和托位报价','无需核算复杂货运等级（Class），按起讫邮编、提货日和占用托位计价。公开费表列明燃油、尾板、住宅派送及预约费用已含，一口价透明。','测量标准','务必量取打托缠膜后的最大长宽高（含外伸部分）及含木托毛重；单托标准上限为 50×50×85 英寸、2,000 磅。'],
      ['按协议统一货运等级计价','直发专网覆盖以外的线路可由合作承运商承运。FAK（Freight All Kinds）让协议覆盖范围内的不同货品按统一约定等级计价，避免高 Class 暴涨。','读报价单','逐项核对实际承运商、适用线路与附加服务；尾板、住宅、受限区、入户及等待费按该承运商对应条款执行。','防雷提示','不同承运商对 FAK 货品的最高赔付上限与满载占长门槛不同，高货值或大票货建议下单前核对承运商细则。']
    ],links:[]
  },
  carriers:{
    name:'代表承运商',category:'全美多承运商智能优选网络',caption:'FIG. 04  /  REPRESENTATIVE CARRIERS',alt:'全美主力零担承运商车队',desc:'除自营核心专线（FedEx）外，智能优选网络聚合多家全美主流卡司。结合本地规则档案与行业口碑，挑选六家代表承运商供市场同事对客参考。',
    options:['ABF','XPO','Estes','Saia','TForce','ODFL'],
    states:[
      ['ABF Freight (ABFS) · 全国主力','获 Quest for Quality 认可的全国老牌资产型 LTL 主力，覆盖美国本土及美加、美墨跨境。常规营业时间为周一至周五 8:00 a.m.–5:00 p.m.。','核心优势','满载门槛放宽至 24 ft 或 >19,999 lbs（大票不易跳价转整车）；直营标准新品按 NMFC Class 阶梯最高赔付 $25/lb（单票上限 $100k）。','风控边界','普通 LTL 不保指定日或窗口；二手/翻新/退货锁死 $0.10/lb；仅写 FAK 按整票最低货值品名核赔；经纪模式赔付大幅下降。','适用场景','适合多托数、占长偏大（15–23 ft）但交期宽松的商业月台补货；高货值新品可对比自营核心专线或提货前加购 ELC。','logo-abfs.png'],
      ['XPO (XPOL) · 一线快线','Mastio 全国一线主流承运商，覆盖美本土 48 州及加墨跨境；以南加州 Orange 枢纽为代表的美西快线（次日/2 日达）与全美干线履约稳健。','核心优势','干线时效快、履约稳定性高；标准新品按 Class 赔付 $3.00–$5.00/lb（单票上限 $100k），适合急件与高履约要求的商业月台货。','风控边界','占长 ≥14 ft（宽≥49" 高≥51"）按线性英里最低 $849 起；<1,000 lbs 小票免等仅 15 分钟；未全封闭木箱机械限赔 $0.50/lb。','适用场景','适合美西仓出货、对干线时效要求较高的商业件或急件；发机械/汽配类货物时，务必确认六面全封闭木箱打托。','logo-xpol.png'],
      ['Estes Express (EXLA) · 商超优选','Mastio 全国性价比 #1 的直营 LTL，全美覆盖广，针对大型零售与电商大仓设有专属服务与预约体系。','核心优势','满载线放宽至 20 ft；提供 Estes Retail Guarantee（30% Min $100）及 CARP 预约管理，覆盖 Walmart、Amazon、Target、Costco 等大仓。','风控边界','总体积 >350 cu ft 不论密度直接触发泡货重算；POD 批注“subject to”视同完好签收；太阳能板/非全封木箱限赔 $0.10/lb；Spot Quote 赔付减半至 $2/lb。','适用场景','Amazon FBA、大型商超 DC 补货及需要规范预约进仓的商业订单主力选择；下单前核对总立方数是否超过 350 cu ft。','logo-exla.png'],
      ['Saia (SAIA) · 全国直营','全国主流直营 Hub-and-Spoke 承运商，覆盖美本土及北美跨境，在智能优选网络中商业月台路线报价竞争力突出。','核心优势','满载门槛 21 ft / 20,000 lbs 较宽松；商业月台对月台标准托盘性价比高，常规原厂直发全新货赔付上限 $5.00/lb（单票最高 $50,000）。','风控边界','发往 Amazon 仓固定加收 Limited Access $173.50/票；非原厂直发或拆封即视同二手（$0.10/lb）；住宅必绑尾板，缠绕膜完好拒赔短少。','适用场景','适合标准打托、原厂直发、商业月台到月台且对运费敏感的常规货；发往 Amazon 仓或私人住宅时应主动避开或核算附加费。','logo-saia.png'],
      ['TForce Freight (TFIN) · 全国干线','原 UPS Freight 体系全国主流干线大网，覆盖美国本土 48 州、加拿大及墨西哥跨境，网点密集且支持多场景零担运输。','核心优势','常规新品按实际 Class 最高赔付 $25/lb（单票上限 $100k）；二手/翻新/网拍货基础赔付 $1.00/lb（高于多数底层卡司的 $0.10/lb）。','风控边界','占长 ≥15 ft 或 >15,000 lbs 触发满载重算；隐蔽货损须 5 个工作日内报损（甩挂仅 2 个工作日）；太阳能板无书面批文零赔付。','适用场景','适合常规商业件及部分二手/翻新设备；重货或长货需核对 15 ft 门槛，签收后需第一时间开箱复核。','logo-tfin.png'],
      ['Old Dominion (ODFL) · 品质标杆','连续 15+ 年蝉联 Mastio 全国榜首及 Quest for Quality 标杆，是美国 LTL 行业公认的准点率与低货损率标杆承运商。','核心优势','满载放宽至 20 ft / 20,000 lbs；准点率与货损率行业领先（常规新品 $5/lb，OD Critical 加急专网可达 $25/lb）。','风控边界','平台报价通常显著高于经济型渠道；BOL 单写 Declared Value 完全无效；到场 30 分钟无法卸货可视同拒收，太阳能板禁运。','适用场景','适合客户点名指定、高货值品牌货或对交付完好度要求极高的商业订单；报价前先说明价格定位与月台卸货时间要求。','logo-odfl.png']
    ],links:[]
  }
};
const directScenes = [
  {file:'direct-basic', description:'托盘大件放在住宅车库门外', caption:'BASIC  /  门口交付'},
  {file:'direct-appointment', description:'收货人与司机在车库门口按约定时间交接大件', caption:'BASIC BY APPOINTMENT  /  预约到门'},
  {file:'direct-standard', description:'司机将家具纸箱送入正门内的地面层首个房间', caption:'STANDARD  /  首个房间'},
  {file:'direct-premium', description:'两名配送人员将大件家具箱送入客户指定的书房', caption:'PREMIUM  /  指定房间'}
];
const scenes = {
  fedex: directScenes,
  commercial: [
    {file:'priority', description:'FedEx Freight 干线货车行驶在公路上', caption:'PRIORITY  /  优先零担'},
    {file:'economy', description:'FedEx Freight 牵引车与挂车', caption:'ECONOMY  /  经济零担'}
  ],
  delivery: [
    {file:'delivery', description:'配送员在商业收货点卸货', caption:'LOCAL STANDARD  /  本地拼载'},
    {file:'dedicated', description:'白色厢式货车外观，专车车型示意', caption:'DEDICATED  /  本地专车'},
    {file:'national', description:'零担货车停靠商业月台，运输场景示意', caption:'NATIONAL LTL  /  商业零担'}
  ],
  pallet: [
    {file:'pallet', description:'仓库内打托绑扎的纸箱', caption:'PER PALLET  /  按托位计价'},
    {file:'partner', description:'仓内等待分拨的多批托盘货，渠道场景示意', caption:'PARTNER FAK  /  协议计价'}
  ],
  carriers: [
    {file:'carrier-abfs', description:'美西洲际公路上的长途零担卡车', caption:'ABFS  /  ABF Freight'},
    {file:'carrier-xpol', description:'干线公路行驶中的零担拖挂卡车', caption:'XPOL  /  XPO'},
    {file:'carrier-exla', description:'公路货运检查站与干线零担车队', caption:'EXLA  /  Estes Express'},
    {file:'carrier-saia', description:'Saia LTL Freight 沃尔沃 VNL 牵引车', caption:'SAIA  /  Saia LTL Freight'},
    {file:'carrier-tfin', description:'TForce Freight 前身干线牵引车队', caption:'TFIN  /  TForce Freight'},
    {file:'carrier-odfl', description:'Old Dominion Freight Line 城市派送卡车', caption:'ODFL  /  Old Dominion'}
  ]
};
function attribution(key) {
  const c = photoCredits[key];
  if (!c) return '生成场景图';
  const license = c.terms ? '<a href="'+c.terms+'" target="_blank" rel="noopener">'+c.license+'</a>' : c.license;
  const author = c.author.replace(/ from Las Vegas, Nevada, USA$/, '');
  return '示意摄影 · <a href="'+c.source+'" title="'+c.title+'" target="_blank" rel="noopener">'+author+'</a> · '+license+' · 裁切';
}
const byId = id => document.getElementById(id);
const keys = Object.keys(products);
const selected = {fedex:0,commercial:0,delivery:0,pallet:0,carriers:0};
let current = 'fedex', bookingTime = 0, pallet = 0;
const times = [
  ['08:30 订舱','若当天 11:00 备好货，两端均在 15:00 或之后关门，可在符合覆盖的线路查看标准当日达。'],
  ['10:30 订舱','已过 9:00；标准选项通常顺延到下一工作日。若要当天提送，需查看 当日加急选项及加价，时效以实际承运情况为准。']
];
const pallets = [
  ['48 × 40 英寸','1 个托位','底面落在一个 50 × 50 英寸托位内。'],
  ['60 × 60 英寸','4 个托位','长、宽均跨过 50 英寸边界，占用 2 × 2 个托位。'],
  ['150 × 40 英寸','3 个托位','长度占三个 50 英寸托位，宽度占一个。']
];
function demo(){
  if(current==='pallet' && selected.pallet===0){
    return '<div class="demo"><div class="selectrow"><label for="example">托盘底面</label><select id="example">'+pallets.map((p,i)=>'<option value="'+i+'" '+(pallet===i?'selected':'')+'>'+p[0]+'</option>').join('')+'</select></div><p id="result"></p></div>';
  }
  if(current==='delivery' && selected.delivery===0){
    return '<div class="demo"><div class="selectrow"><label for="example">提货地当地时间</label><select id="example">'+times.map((p,i)=>'<option value="'+i+'" '+(bookingTime===i?'selected':'')+'>'+p[0]+'</option>').join('')+'</select></div><p id="result"></p></div>';
  }
  return '';
}
function updateExample(){
  const out=byId('result');
  const visual = byId('visualKey');
  visual.hidden = !out;
  if(!out) return;
  if(current==='pallet'){
    const [size,count,why]=pallets[pallet];
    const [cols,rows] = [[1,1],[2,2],[3,1]][pallet];
    visual.innerHTML = '<span class="footprint" style="--cols:'+cols+'">'+ '<i></i>'.repeat(cols*rows) + '</span><strong>'+size+'<small>'+count+'</small></strong>';
    out.innerHTML='<strong>'+count+'</strong> · '+why+' 示例假设高度 48 英寸、每托 500 磅。';
  }else {
    visual.innerHTML = '<span class="time-chip">'+(bookingTime?'10:30':'08:30')+'</span><strong>当地订舱时间<small>'+(bookingTime?'查看当日加急':'查看标准当日达')+'</small></strong>';
    out.textContent=times[bookingTime][1];
  }
}
function pick(value){
  selected[current]=value;
  const product = products[current];
  const scene = scenes[current][value];
  const photo = byId('photo');
  const src = 'assets/' + scene.file + '.webp';
  if (photo.getAttribute('src') !== src) {
    photo.src = src;
    photo.classList.remove('swap');
    void photo.offsetWidth;
    photo.classList.add('swap');
  }
  photo.alt = scene.description + '，场景示意';
  byId('cap').textContent = scene.caption;
  byId('photoNote').innerHTML = attribution(scene.file);
  const s=product.states[value];
  [...byId('controls').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===value)));
  let html='';
  if(s.length>=9){
    html='<div class="carrier-head"><img class="carrier-logo" src="assets/'+s[8]+'" alt="'+s[0]+'"><h3>'+s[0]+'</h3></div><p class="bodycopy">'+s[1]+'</p><div class="fact highlight"><strong>'+s[2]+'</strong><span>'+s[3]+'</span></div><div class="fact"><strong>'+s[4]+'</strong><span>'+s[5]+'</span></div><div class="fact"><strong>'+s[6]+'</strong><span>'+s[7]+'</span></div>';
  }else if(s.length>=6){
    html='<h3>'+s[0]+'</h3><p class="bodycopy">'+s[1]+'</p>'+demo()+'<div class="fact highlight"><strong>'+s[2]+'</strong><span>'+s[3]+'</span></div><div class="fact"><strong>'+s[4]+'</strong><span>'+s[5]+'</span></div>';
  }else{
    html='<h3>'+s[0]+'</h3><p class="bodycopy">'+s[1]+'</p>'+demo()+'<div class="fact highlight"><strong>'+s[2]+'</strong><span>'+s[3]+'</span></div>';
  }
  byId('details').innerHTML=html;
  updateExample();
  const ex=byId('example');
  if(ex)ex.onchange=()=>{if(current==='pallet')pallet=Number(ex.value);else bookingTime=Number(ex.value);updateExample();};
}
function showProduct(k){
  current=k;const p=products[k];
  byId('family').hidden = !['fedex','commercial'].includes(k);
  byId('category').hidden = !byId('family').hidden;
  for (const link of byId('family').querySelectorAll('a')) {
    if (link.hash==='#'+k) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  for(const [id,val] of Object.entries({category:p.category,title:p.name,desc:p.desc}))byId(id).textContent=val;
  byId('controls').innerHTML='<div class="options" role="group" aria-label="选择服务">'+p.options.map(o=>'<button type="button">'+o+'</button>').join('')+'</div>';
  byId('controls').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>pick(i));
  byId('sources').innerHTML=p.links.map(([label,url])=>'<a class="sources" href="'+url+'" target="_blank" rel="noopener">'+label+' ↗</a>').join('');
  const next=keys[keys.indexOf(k)+1]||'fedex';byId('next').href='#'+next;
  byId('next').innerHTML=(next==='fedex'?'回到首个产品':'下一产品')+' <b aria-hidden="true">→</b>';
  pick(selected[k]);
}
const scenarios = [
  {
    tab: '电商 / 商超仓',
    file: 'fba',
    caption: 'CASE 01  /  FBA & RETAIL DC',
    alt: '俄勒冈州 Troutdale 的 Amazon 配送中心',
    kicker: '电商仓与商超补货',
    title: '8 托标准纸箱 · 周五进仓',
    body: '客户有 8 托标准纸箱货从海外仓发往 Amazon FBA 或 Walmart 等零售配送中心，要求本周五必须进仓上架。',
    rows: [
      ['HYE 方案', '优先匹配支持预约管理的商超优选路由（如 Estes Retail Guarantee + CARP）或自营核心专线；智能避开对 Amazon 仓固定加收 Limited Access 的承运商（如 Saia 固定加收 $173.50/票）。', true],
      ['必核要点', '明确区分“预计到站日”与“仓库预约收货时段”；订舱前核齐 PO 号、FBA 入仓编号、托盘标签及是否需要尾板。', false],
      ['避坑提示', '切勿口头承诺“周五必入仓”，需先确认仓库可约时段与承运商派送排班。', false]
    ],
    ctaLabel: '查看代表承运商（Estes）',
    ctaHref: '#carriers'
  },
  {
    tab: '大票重货 / 受限区',
    file: 'case-heavy',
    caption: 'CASE 02  /  HEAVY & LIMITED ACCESS',
    alt: '仓库内整齐码放的工业重货托盘',
    kicker: '大票重货与受限地址',
    title: '9 托工业品（17 ft / 14,000 lbs）',
    body: '客户发 9 托高货值工业品前往美东南商业工地或学校（受限地址），无月台需要尾板卸货。',
    rows: [
      ['HYE 方案', '锁定自营直采核心专线（FedEx Priority / Economy）：稳吃 20 ft / 20,000 lbs 满载豁免，大票不轻易触发线性里程或整车跳价。', true],
      ['费用保护', '享 6 项高频附加费不限重封顶保护（重货尾板与受限地址不再按重量 CWT 暴涨），常规全新商业件按 Class 最高赔付 $25/lb。', false],
      ['避坑提示', '普通平台底层卡司在 10–15 ft 即取消 LTL 折扣；下单前需确认工地/学校营业时间与卸货地面硬化条件。', false]
    ],
    ctaLabel: '查看自营商业零担',
    ctaHref: '#commercial'
  },
  {
    tab: '住宅大件入户',
    file: 'direct-premium',
    caption: 'CASE 03  /  RESIDENTIAL WHITE GLOVE',
    alt: '两名配送人员将大件家具箱送入客户指定的书房',
    kicker: 'C 端大件与白手套入户',
    title: '单件 220 lbs 家具 · 上二楼',
    body: '跨境电商大件发往私人住宅，客户要求提前预约送货时间，并由两人搬入二楼书房且清走外包装。',
    rows: [
      ['HYE 方案', '推荐 FedEx Freight Direct（Premium 档）：提供 2 小时精准预约窗口，双人团队安全搬入指定房间并可选清走包装与空托盘。', true],
      ['规格核对', 'Premium 单件上限 300 lbs（Standard 地面首间上限 150 lbs，全系单托上限 2,000 lbs）；若仅需送至门口或车库外可选 Basic 降本。', false],
      ['避坑提示', '普通 LTL 走住宅会产生“住宅+尾板+预约+进门”四重叠加；下单前务必确认楼梯转角、门框宽度与是否需清走包装。', false]
    ],
    ctaLabel: '查看 FedEx Direct 四档',
    ctaHref: '#fedex'
  },
  {
    tab: '同城急件补货',
    file: 'delivery',
    caption: 'CASE 04  /  SAME-DAY LOCAL',
    alt: '配送员在商业收货点卸货',
    kicker: '短途急件与门店补货',
    title: '3 托门店补货 · 要求当日达',
    body: '本地海外仓有 3 托急用货需当天送到同城零售门店或商业客户，收货点无月台且有明确关门时间。',
    rows: [
      ['HYE 方案', '起讫地址在当日达服务区内、提货地当地时间 09:00 前订舱且备货后两端关门留足窗口时，优先匹配本地拼载当日达；否则直接切本地专车直送。', true],
      ['专车优势', '本地专车空车直提直派、不经分拨中心中转，适合已过 09:00 截单、不可叠放或高货值急件。', false],
      ['必核要点', '报价前核齐精确邮编、货好时间、两端营业截止时间及是否需要带尾板厢式车。', false]
    ],
    ctaLabel: '查看同城派送与全国零担',
    ctaHref: '#delivery'
  },
  {
    tab: '26呎 / 53呎包车',
    file: 'case-charter',
    caption: 'CASE 05  /  26FT BOX & 53FT FTL',
    alt: '高速公路上行驶的 53 呎干柜半挂卡车',
    kicker: '整车包车与零中转直派',
    title: '26 呎箱车 vs 53 呎干柜包车',
    body: '客户货量达到 10–26 托，或属于高货值易损、不可中转混装的货物，要求包车点对点直派。',
    rows: [
      ['车型选择', '26 呎箱车适合 10–12 托（约 10k–12k lbs）市区无月台/限行门店，多原生自带尾板；53 呎干柜适合 24–26 托（上限约 42k–45k lbs）月台整车直派或 FBA 整柜入仓。', true],
      ['作业规则', '整车（TL）通常含 1–2 小时免费装卸窗口（长于 LTL 的 15–30 分钟）；53 呎车无尾板，须提前确认收货方月台及倒车空间。', false],
      ['避坑提示', '已派车锁定运力后取消或现场无货可提将触发整车空跑费（TONU）；封条号（Seal #）与装车托数须在 BOL 留痕。', false]
    ],
    ctaLabel: '查看同城专车与零担',
    ctaHref: '#delivery'
  }
];
let currentCase = 0;
function pickCase(idx){
  currentCase = idx;
  const c = scenarios[idx];
  const root = byId('practice');
  const photo = root.querySelector('.photo img');
  const src = 'assets/' + c.file + '.webp';
  if (photo && photo.getAttribute('src') !== src) {
    photo.src = src;
    photo.classList.remove('swap');
    void photo.offsetWidth;
    photo.classList.add('swap');
  }
  photo.alt = c.alt + '，场景示意';
  root.querySelector('#caseCap').textContent = c.caption;
  root.querySelector('#caseNote').innerHTML = attribution(c.file);
  root.querySelector('#caseKicker').textContent = c.kicker;
  root.querySelector('#caseTitle').textContent = c.title;
  root.querySelector('#caseBody').textContent = c.body;
  root.querySelector('#caseRows').innerHTML = c.rows.map(([k, v, hi]) => '<div class="fact'+(hi?' highlight':'')+'"><strong>'+k+'</strong><span>'+v+'</span></div>').join('');
  const cta = root.querySelector('#caseCta');
  cta.textContent = c.ctaLabel + ' →';
  cta.href = c.ctaHref;
  [...root.querySelectorAll('#caseControls button')].forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
}
function renderCase(){
  const root = byId('practice');
  if (!root.querySelector('.quiz')) {
    root.innerHTML = '<div class="quiz"><figure><div class="photo"><img src="assets/fba.webp" alt=""></div><figcaption><span id="caseCap"></span><span id="caseNote"></span></figcaption></figure><article><div class="kicker" id="caseKicker"></div><h2 id="caseTitle"></h2><p class="desc">按货型、路线与服务要求选择典型询盘，查看对应的 HYE 解决方案与报价必核项。</p><div class="controls"><div id="caseControls" class="options" role="group" aria-label="选择业务场景">' + scenarios.map(s => '<button type="button">' + s.tab + '</button>').join('') + '</div></div><p class="bodycopy" id="caseBody"></p><div id="caseRows"></div><div class="end"><span></span><a id="caseCta" class="next" href="#fedex"></a></div></article></div>';
    root.querySelectorAll('#caseControls button').forEach((b, i) => b.onclick = () => pickCase(i));
  }
  pickCase(currentCase);
}
const glossaryGroups = [
  {
    tab: '模式与报价',
    terms: [
      ['LTL（Less Than Truckload）', '零担运输', '多个货主拼车共享干线运力，适合 1–10 托标准货，按托数、尺寸、重量及货运等级计价。'],
      ['FTL（Full Truckload）', '整车包车', '独享整辆 53 呎干柜或 26 呎箱车点对点直派，不经中转分拨，适合大货量、易损或高货值急件。'],
      ['FAK（Freight All Kinds）', '混合等级一口价', '协议范围内不同品类/Class 的货物按统一约定等级计价，避免高 Class 货物运费暴涨。'],
      ['NMFC & Freight Class', '美国货运等级', '按密度、装卸难度、价值与易损度划分的 18 个等级（50–500）；Class 越高、密度越低，费率通常越高。']
    ]
  },
  {
    tab: '场地与附加服务',
    terms: [
      ['Dock（Loading Dock）', '商业装卸月台', '仓库与货车车厢高度平齐的装卸平台，方便叉车直接进出；无月台场地通常需加选尾板或叉车。'],
      ['Liftgate', '卡车液压尾板', '车尾自带的升降平台，用于无月台商业地址或私人住宅的地面装卸，重货未封顶时费用极易暴涨。'],
      ['Limited Access', '受限进入区域', '学校、工地、展会、军事基地、迷你仓或部分大仓等难以自由进出或停靠的特殊地址，常有额外加费。'],
      ['Inside P/D', '室内搬运服务', '司机将货物从门口或车尾搬运进入建筑内部指定位置；大件入户通常优先匹配专门的住宅交付档位。']
    ]
  },
  {
    tab: '计费与风控',
    terms: [
      ['Capacity Load', '满载跳价重算', '占长或重量超承运商门槛（多数 10–15 ft，自营核心专线放宽至 20 ft / 20k lbs），取消折扣转为整车或线性里程计费。'],
      ['CCD / Cubic Capacity', '低密度泡货重算', '总体积较大且密度过低（部分卡司不论密度按体积触发），或不可叠放强制按高维度算立方导致的运费跳涨。'],
      ['Detention & TONU', '等待费与空跑费', '超过免费装卸窗口（LTL 常为 15–30 分钟，FTL 常为 1–2 小时）收 Detention；已派车无货可提或临时取消收 TONU。'],
      ['Rebill', '事后补差账单', '承运商复磅、复尺或核查现场实际服务后发现与下单申报不符而追收的差价；发前如实申报可有效避免。']
    ]
  },
  {
    tab: '单证与理赔',
    terms: [
      ['BOL（Bill of Lading）', '货运提单', '托运人与承运商之间的运输合同与交接凭证，必须准确列明品名、件数、重量及已选附加服务。'],
      ['POD（Proof of Delivery）', '签收证明', '收货人签字确认送达的单据；有外箱破损或短少务必现场批注异常，避免 Clean POD（清洁签收）导致拒赔。'],
      ['PRO #', '承运商追踪号', '每票美国 LTL 货物的唯一追踪编号，用于查询在途节点、安排送仓预约及异常理赔申诉。'],
      ['PO # / CARP', '采购单号与预约系统', 'Amazon FBA、Walmart 等大型零售仓入仓必备的采购单号（PO）及承运商预约平台（如 Estes CARP）。']
    ]
  }
];
let currentGlossary = 0;
function pickGlossary(idx){
  currentGlossary = idx;
  const root = byId('glossary');
  const g = glossaryGroups[idx];
  root.querySelector('#glossaryGrid').innerHTML = g.terms.map(([name, sub, desc]) =>
    '<div class="term-card"><div><h3>'+name+'</h3><small>'+sub+'</small></div><p>'+desc+'</p></div>'
  ).join('');
  [...root.querySelectorAll('#glossaryControls button')].forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
}
function renderGlossary(){
  const root = byId('glossary');
  if (!root.querySelector('.glossary-wrap')) {
    root.innerHTML = '<div class="glossary-wrap"><div class="controls" style="margin-top:0"><div id="glossaryControls" class="options" role="group" aria-label="选择名词分类">' + glossaryGroups.map(g => '<button type="button">' + g.tab + '</button>').join('') + '</div></div><div id="glossaryGrid" class="glossary-grid"></div><div class="end"><span>市场一部 × 市场二部 · 常用术语速查</span><a class="next" href="#practice">查看场景方案 <b aria-hidden="true">→</b></a></div></div>';
    root.querySelectorAll('#glossaryControls button').forEach((b, i) => b.onclick = () => pickGlossary(i));
  }
  pickGlossary(currentGlossary);
}
function render(){
  const hash=location.hash.slice(1),isQuiz=hash==='practice',isGlossary=hash==='glossary';
  byId('chapter').hidden=isQuiz||isGlossary;byId('tabs').hidden=isQuiz||isGlossary;byId('practice').hidden=!isQuiz;byId('glossary').hidden=!isGlossary;
  byId('pageTitle').textContent=isGlossary?'美国卡车专业名词':(isQuiz?'典型业务场景方案':'美国卡车产品图鉴');
  byId('lead').textContent=isGlossary?'按运输模式、场地服务、计费风控与单证理赔分类速查。':(isQuiz?'按货型、路线与交付要求，快速匹配 HYE 解决方案与避坑要点。':'住宅交付、商业零担、同城派送、托盘计价与主力承运商。');
  [byId('atlasLink'),byId('quizLink'),byId('glossaryLink')].forEach((a,i)=>{
    const active = (i===0 && !isQuiz && !isGlossary) || (i===1 && isQuiz) || (i===2 && isGlossary);
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  if(isGlossary){renderGlossary();}else if(isQuiz){renderCase();}else{
    const key=keys.includes(hash)?hash:'fedex';
    byId('tabs').querySelectorAll('a').forEach(a=>{if(a.hash==='#'+(key==='commercial'?'fedex':key))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    showProduct(key);byId('atlasLink').href='#'+key;
  }
}
window.addEventListener('hashchange',()=>{render();if(location.hash==='#practice')window.scrollTo(0,0);});
render();

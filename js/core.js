// 儲存、日期、金額與各種計算（不碰畫面）
const KEY = 'travel-planner-1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const p2 = n => String(n).padStart(2, '0');
const D = s => new Date(s.length > 10 ? s : s + 'T00:00');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => ymd(new Date());
const addD = (s, n) => { const d = D(s.slice(0, 10)); d.setDate(d.getDate() + n); return ymd(d) + s.slice(10) };
const diffD = (a, b) => Math.round((D(b.slice(0, 10)) - D(a.slice(0, 10))) / 864e5);
const md = s => { const d = D(s.slice(0, 10)); return `${d.getMonth() + 1}/${d.getDate()}（${'日一二三四五六'[d.getDay()]}）` };
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const hm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const dur = m => m < 60 ? m + ' 分' : Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + m % 60 + ' 分' : '');
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0 };
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(D(s));

const blank = () => ({trips:[], cur:'', cfg:{big:false, notify:false, lead:30, rates:{...RATE0}, ratesAt:'2026-12-25', tpls:[], side:false, phr:[], timer:0}});
let S = blank(), undo = [];
const T = () => S.trips.find(t => t.id === S.cur);
const newTrip = o => ({id:uid(), name:'', dest:'', country:'日本', start:today(), end:today(), theme:'city', budget:0, tags:[], people:['我'], items:[], books:[], pack:[], todos:[], spend:[], wish:[], gifts:[], diary:{}, dayNote:{}, bags:[], places:[], sos:{}, passport:'', wx:null, archived:false, ...o});
// 舊資料或匯入檔缺欄位時補齊；日期壞掉的旅程直接擋下
function norm(x) {
  if (!x || !Array.isArray(x.trips)) throw Error('這不是旅程備份檔');
  const ids = o => { if (o && typeof o === 'object') { if ('id' in o && !/^[\w-]+$/.test(o.id)) throw Error('備份檔內容不正確'); Object.values(o).forEach(ids) } };
  ids(x);
  const trips = x.trips.map(t => {
    const n = {...newTrip({}), ...t};
    if (!isDate(n.start) || !isDate(n.end) || n.end < n.start) throw Error('備份檔的旅程日期不正確');
    if (!LAND[n.country]) n.country = '其他國家';
    for (const k of ['items','books','pack','todos','spend','wish','gifts','bags','places','tags','people']) if (!Array.isArray(n[k])) n[k] = [];
    if (!n.people.length) n.people = ['我'];
    n.items = n.items.filter(i => isDate(i.date)); n.spend = n.spend.filter(i => isDate(i.date)); n.books = n.books.filter(b => BT[b.type] && isDate((b.start || '').slice(0, 10)));
    return n;
  });
  const b = blank(), cfg = {...b.cfg, ...x.cfg}; for (const k of ['tpls', 'phr']) if (!Array.isArray(cfg[k])) cfg[k] = []; cfg.timer = num(cfg.timer); cfg.rates = Object.fromEntries(Object.entries(RATE0).map(([k, v]) => [k, num(x.cfg?.rates?.[k]) || v]));
  return {trips, cur:trips.some(t => t.id === x.cur) ? x.cur : trips[0]?.id || '', cfg};
}
let loadErr = '';
function load() { let raw; try { raw = localStorage[KEY]; if (raw) S = norm(JSON.parse(raw)) } catch (e) { loadErr = e.message; try { localStorage[KEY + '-bad'] = raw } catch {} } }
function store() { try { localStorage[KEY] = JSON.stringify(S); return true } catch { return false } }
// 改資料一律走這裡，才能復原
function commit(fn, msg) {
  undo.push(JSON.stringify(S)); if (undo.length > 40) undo.shift();
  const r = fn(); const ok = store(); render();
  if (!ok) toast('存不進去：瀏覽器空間不足或禁止儲存。請先到「備份」下載檔案。'); else if (msg) toast(msg, true);
  return r;
}

// 圖片存 IndexedDB，避免塞滿 localStorage
const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open(KEY, 1); o.onupgradeneeded = () => o.result.createObjectStore('img'); o.onerror = () => no(o.error); o.onsuccess = () => { const tx = o.result.transaction('img', mode), r = fn(tx.objectStore('img')); tx.oncomplete = () => { ok(r.result); o.result.close() }; tx.onerror = tx.onabort = () => no(tx.error) } });
const imgGet = k => idb('readonly', s => s.get(k)), imgPut = (k, v) => idb('readwrite', s => s.put(v, k)), imgKeys = () => idb('readonly', s => s.getAllKeys());
async function shrink(file) {
  const u = URL.createObjectURL(file);
  try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1500 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82) } finally { URL.revokeObjectURL(u) }
}

const days = t => Array.from({length:Math.min(120, diffD(t.start, t.end) + 1)}, (_, i) => addD(t.start, i));
const abroad = t => t.country !== '台灣' || t.tags.includes('出國');
const phase = (t, d = today()) => d < t.start ? 'before' : d > t.end ? 'after' : 'on';
const tcur = t => LAND[t.country].cur;
const twd = (n, c) => num(n) * (S.cfg.rates[c] || 1);
const nt = n => 'NT$ ' + Math.round(n).toLocaleString('en-US');
const money = (n, c) => (c === 'TWD' ? 'NT$ ' : c + ' ') + num(n).toLocaleString('en-US', {maximumFractionDigits:2});
const map = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const web = u => { try { const x = new URL(/^[a-z][a-z\d+.-]*:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) ? x.href : '' } catch { return '' } };

// 某一天的活動＋訂單，照時間排
function dayEv(t, d) {
  const out = t.items.filter(i => i.date === d).map(i => ({...i, k:'item'}));
  for (const b of t.books) {
    const sd = b.start.slice(0, 10), st = b.start.slice(11), ed = (b.end || '').slice(0, 10), et = (b.end || '').slice(11), cat = BT[b.type][2], base = {id:b.id, k:'book', type:b.type, cat, place:b.addr || '', note:b.code ? '代號 ' + b.code : ''};
    if (b.type === 'stay') { if (sd === d) out.push({...base, time:st, title:'入住 ' + b.title}); if (ed === d) out.push({...base, time:et, title:'退房 ' + b.title}) }
    else { if (sd === d) out.push({...base, time:st, end:ed === d ? et : '', title:b.title + (b.from || b.to ? `　${b.from || '？'} → ${b.to || '？'}` : '')}); if (ed && ed !== sd && ed === d) out.push({...base, time:et, title:(b.type === 'car' ? '還車 ' : '抵達 ') + (b.type === 'car' ? b.title : b.to || b.title)}) }
  }
  return out.sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : 0);
}
// 相鄰活動之間：重疊、來不及、空檔
function gaps(ev) {
  const r = {}, x = ev.filter(e => e.time); let last = null;
  for (const e of x) {
    if (last) { const g = mins(e.time) - mins(last.end || last.time), tr = num(e.travel);
      if (last.end && g < 0) r[e.id + e.time] = ['bad', `和「${last.title}」時間重疊`];
      else if (tr && g < tr) r[e.id + e.time] = ['bad', `交通要 ${dur(tr)}，只有 ${dur(g)}，會來不及`];
      else if (last.end && g - tr >= 120) r[e.id + e.time] = ['gap', `空檔 ${dur(g - tr)}`] }
    if (!last || (e.end || e.time) >= (last.end || last.time)) last = e;
  }
  return r;
}
const busy = ev => ev.filter(e => e.k === 'item' || e.type !== 'stay').length > 7 || ev.reduce((s, e) => s + (e.time && e.end > e.time ? mins(e.end) - mins(e.time) : 0) + num(e.travel), 0) > 660;
function noBed(t) {
  return days(t).slice(0, -1).filter(d => !t.books.some(b => { const s = b.start.slice(0, 10), e = (b.end || '').slice(0, 10); return (b.type === 'stay' || b.type === 'flight' || b.type === 'train') && e && s <= d && d < e }));
}
const paid = b => b.pay === '已付清' ? num(b.price) : b.pay === '已付訂金' ? Math.min(num(b.paid), num(b.price)) : 0;
const unpaid = t => t.books.reduce((s, b) => s + twd(num(b.price) - paid(b), b.cur), 0);
const airport = b => { const d = D(b.start); d.setMinutes(d.getMinutes() - (b.intl === '國內線' ? 90 : 180)); return ymd(d) + 'T' + hm(d.getHours() * 60 + d.getMinutes()) };
function costs(t) {
  const cat = Object.fromEntries(SCAT.map(c => [c, 0])); for (const s of t.spend) cat[s.cat in cat ? s.cat : '其他'] += twd(s.amt, s.cur); for (const b of t.books) cat[BT[b.type][2]] += twd(b.price, b.cur);
  const total = Object.values(cat).reduce((a, b) => a + b, 0), d = today(), ph = phase(t, d), left = ph === 'after' ? 0 : diffD(ph === 'on' ? d : t.start, t.end) + 1;
  return {cat, total, rest:num(t.budget) - total, left, daily:left ? (num(t.budget) - total) / left : 0, avg:t.spend.reduce((s, x) => s + twd(x.amt, x.cur), 0) / days(t).length};
}
// 分攤：付的人加、有份的人減，再用最少筆數互抵
function settle(t) {
  const bal = Object.fromEntries(t.people.map(p => [p, 0]));
  const add = (amt, who, share) => { if (!(who in bal) || !amt) return; let sh = (share || []).filter(p => p in bal); if (!sh.length) sh = t.people; bal[who] += amt; for (const p of sh) bal[p] -= amt / sh.length };
  t.spend.forEach(s => add(twd(s.amt, s.cur), s.who, s.share)); t.books.forEach(b => add(twd(paid(b), b.cur), b.who, b.share));
  const minus = [], plus = [], out = []; for (const [p, v] of Object.entries(bal)) (v < 0 ? minus : plus).push([p, Math.abs(v)]);
  minus.sort((a, b) => b[1] - a[1]); plus.sort((a, b) => b[1] - a[1]);
  for (let i = 0, j = 0; i < minus.length && j < plus.length;) { const m = Math.min(minus[i][1], plus[j][1]); if (m >= .5) out.push([minus[i][0], plus[j][0], m]); minus[i][1] -= m; plus[j][1] -= m; if (minus[i][1] < .5) i++; if (plus[j][1] < .5) j++ }
  return {bal, out};
}
function packGen(t) {
  const n = days(t).length, tags = [...t.tags]; if (abroad(t) && !tags.includes('出國')) tags.unshift('出國');
  const have = new Set(t.pack.map(p => p.n));
  for (const g of ['基本', ...tags]) for (const [cat, name, q, bag] of PACK[g] || []) if (!have.has(name)) { have.add(name); t.pack.push({id:uid(), n:name, q:q === 'd' ? Math.min(n, 7) : q, cat, bag, who:'', done:false, back:false}) }
}
function todoGen(t) { const have = new Set(t.todos.map(x => x.n)); for (const [k, n, out] of TODO0) if ((!out || abroad(t)) && !have.has(n)) t.todos.push({id:uid(), n, due:addD(t.start, -k), done:false}) }
const packRule = p => RULES.filter(r => r[0].test(p.n)).map(r => ({msg:r[1], bad:r[2] && p.bag !== r[2]}))[0];
// 需要處理的事，照急迫排：[急不急, 文字, 去哪頁]
function alerts(t) {
  const d = today(), ph = phase(t, d), a = [];
  if (abroad(t) && t.passport && t.passport < addD(t.end, 183)) a.push([2, `護照 ${t.passport} 到期，離回程不到 6 個月，請查目的地規定`, 'papers']);
  if (ph !== 'after') {
    for (const b of t.books) { if (b.cancelBy && b.cancelBy.slice(0, 10) >= d && diffD(d, b.cancelBy) <= 7) a.push([2, `${b.title}：免費取消到 ${md(b.cancelBy)} ${b.cancelBy.slice(11)}`, 'book']) }
    const nb = noBed(t); if (nb.length) a.push([1, `還有 ${nb.length} 晚沒訂住宿：${nb.slice(0, 3).map(md).join('、')}${nb.length > 3 ? '…' : ''}`, 'book']);
    if (unpaid(t) >= 1) a.push([1, `還有 ${nt(unpaid(t))} 的訂單沒付清`, 'book']);
    for (const x of days(t)) { const ev = dayEv(t, x), bad = Object.values(gaps(ev)).filter(g => g[0] === 'bad').length; if (bad) a.push([2, `${md(x)} 有 ${bad} 處時間衝突`, 'plan', x]); else if (busy(ev)) a.push([0, `${md(x)} 排得很滿`, 'plan', x]) }
  }
  const late = t.todos.filter(x => !x.done && x.due && x.due < d); if (late.length && ph !== 'after') a.push([2, `${late.length} 件待辦已經過期`, 'remind']);
  if (num(t.budget) && costs(t).rest < 0) a.push([2, `已超出預算 ${nt(-costs(t).rest)}`, 'money']);
  return a.sort((x, y) => y[0] - x[0]);
}
function nextStep(t) {
  const ph = phase(t), n = days(t).filter(d => !t.items.some(i => i.date === d)), left = t.pack.filter(p => !p.done).length, d = diffD(today(), t.start);
  if (ph === 'after') return Object.values(t.diary).some(x => x.text) ? ['看看這趟花了多少', '花費', 'money'] : ['趁記憶還新，寫幾句旅行日記', '寫日記', 'diary'];
  if (ph === 'on') return ['照著今天的行程走，花費隨手記', '看今天', 'plan'];
  if (d <= 3 && left) return [`快出發了，還有 ${left} 樣東西沒打包`, '去打包', 'pack'];
  if (!t.books.some(b => ['flight','train','car'].includes(b.type))) return ['先把去程、回程的車票或機票記下來', '記票券', 'book'];
  if (noBed(t).length) return [`還有 ${noBed(t).length} 晚沒訂房`, '記住宿', 'book'];
  if (n.length) return [`${n.length} 天還是空的，排幾個想去的地方`, '排行程', 'plan'];
  if (left) return [`還有 ${left} 樣東西沒打包`, '去打包', 'pack'];
  return ['都準備好了，出門前再看一次提醒', '看提醒', 'remind'];
}
// 行事曆檔：當地時間、不綁時區，手機匯入後會在當地時間響
function ics(t) {
  const e = s => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'), z = (d, h) => d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00', L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//travel-planner//TW','CALSCALE:GREGORIAN'], now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const add = (id, s, d, h, eh, loc, trig, al) => { L.push('BEGIN:VEVENT', 'UID:' + id + '@travel-planner', 'DTSTAMP:' + now, 'SUMMARY:' + e(s)); if (h) { L.push('DTSTART:' + z(d, h)); L.push(eh && eh > h ? 'DTEND:' + z(d, eh) : 'DURATION:PT30M') } else L.push('DTSTART;VALUE=DATE:' + d.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addD(d, 1).replace(/-/g, '')); if (loc) L.push('LOCATION:' + e(loc)); L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(al || s), 'TRIGGER:' + trig, 'END:VALARM', 'END:VEVENT') };
  for (const d of days(t)) dayEv(t, d).forEach((x, i) => add(`${x.id}-${d}-${i}`, x.title, d, x.time, x.end, x.place, x.time ? `-PT${S.cfg.lead}M` : 'PT9H'));
  for (const b of t.books) { if (b.type === 'flight') { const a = airport(b); add(b.id + '-ap', '抵達機場：' + b.title, a.slice(0, 10), a.slice(11), '', b.from, '-PT60M') } if (b.cancelBy) add(b.id + '-cx', '免費取消期限：' + b.title, b.cancelBy.slice(0, 10), b.cancelBy.slice(11), '', '', '-P1D') }
  for (const x of t.todos) if (x.due && !x.done) add(x.id, x.n, x.due, '', '', '', 'PT9H');
  L.push('END:VCALENDAR');
  return L.map(l => { const c = [...l], o = []; while (c.length) o.push(c.splice(0, 18).join('')); return o.join('\r\n ') }).join('\r\n') + '\r\n';
}
function planText(t) {
  return [`${t.name}　${md(t.start)}–${md(t.end)}`, ...days(t).flatMap((d, i) => { const ev = dayEv(t, d); return ['', `第 ${i + 1} 天 ${md(d)}${t.dayNote[d] ? '　' + t.dayNote[d] : ''}`, ...(ev.length ? ev.map(e => `${e.time || '時間未定'}　${e.title}${e.place ? '（' + e.place + '）' : ''}`) : ['自由活動'])] })].join('\n');
}
const dayText = (t, d) => [`第 ${diffD(t.start, d) + 1} 天 ${md(d)}${t.dayNote[d] ? '　' + t.dayNote[d] : ''}`, ...(dayEv(t, d).map(e => `${e.time || '時間未定'}　${e.title}${e.place ? '（' + e.place + '）' : ''}`))].join('\n');
// 一句話 → 活動。例：10:00-12:00 清水寺 @清水寺 京都 $500
const GUESS = [['吃', /吃|餐|麵|飯|咖啡|甜點|壽司|火鍋|小吃|飲料|茶|酒|宵夜|點心|拉麵/], ['交通', /搭|車站|機場|車票|捷運|地鐵|計程車|巴士|公車|高鐵|火車|加油|停車|票卡/], ['購物', /買|百貨|商店街|超市|藥妝|市集|伴手禮|紀念品|逛街/], ['體驗', /體驗|課程|門票|樂園|溫泉|表演|泡湯|潛水/], ['住宿', /旅館|飯店|民宿|入住|房費/]];
const guess = (s, d) => (GUESS.find(g => g[1].test(s)) || [d])[0];
function parseItem(s) {
  const o = {time:'', end:'', place:'', cost:0}; let bad = '';
  s = s.trim().replace(/^[-•・*]\s*/, '').replace(/^時間未定/, '').replace(/(\d{1,2})[:：](\d{2})(?:\s*[-–~～到]\s*(\d{1,2})[:：](\d{2}))?/, (_, a, b, c, d) => { if (+a > 23 || +b > 59 || c && (+c > 23 || +d > 59)) { bad = '時間不正確'; return '' } o.time = p2(+a) + ':' + b; if (c) o.end = p2(+c) + ':' + d; return ' ' });
  s = s.replace(/[$＄]\s*([\d,]+(?:\.\d+)?)/, (_, n) => { o.cost = num(n.replace(/,/g, '')); return ' ' }).replace(/[@＠]\s*(.+)$/, (_, p) => { o.place = p.trim(); return '' }).replace(/（([^（）]+)）\s*$/, (_, p) => { o.place ||= p.trim(); return '' });
  o.title = s.trim().replace(/\s+/g, ' ').slice(0, 200); if (!bad && o.end && o.end <= o.time) bad = '結束時間要晚於開始時間'; if (!bad && !o.title) bad = '還沒寫要做什麼';
  o.cat = guess(o.title, '景點'); return {o, bad};
}
const zhNum = s => { if (/^\d+$/.test(s)) return +s; const g = '一二三四五六七八九', [a, b] = s.split('十'); return s.includes('十') ? (a ? g.indexOf(a) + 1 : 1) * 10 + (b ? g.indexOf(b) + 1 : 0) : g.indexOf(s) + 1 };
// 多行行程：遇到「第 2 天」或「1/7」就換天；有標天數時，標題前面的行會略過
function parsePlan(t, text, d0) {
  const L = text.split('\n').map(x => x.trim()).filter(Boolean), H = /^(?:第\s*([\d一二三四五六七八九十]+)\s*天|(\d{1,2})\s*[\/月]\s*(\d{1,2})日?(?=\s|（|$))/, has = L.some(l => H.test(l)), ds = days(t), items = [], err = []; let d = has ? '' : d0;
  for (const l of L) { const h = l.match(H); if (h) { d = h[1] ? ds[zhNum(h[1]) - 1] : ds.find(x => +x.slice(5, 7) === +h[2] && +x.slice(8) === +h[3]); if (!d) err.push(l.slice(0, 20) + '：不在旅程日期內'); continue } if (!d || l === '自由活動') continue; const r = parseItem(l); r.bad ? err.push(l.slice(0, 20) + '：' + r.bad) : items.push({date:d, ...r.o}) }
  return {items, err};
}
function parseSpend(s, cur) {
  const m = [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].pop(); if (!m) return null; const amt = num(m[0].replace(/,/g, '')), c = Object.entries(CURN).find(([k, n]) => s.includes(n) || s.toUpperCase().includes(k));
  let n = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length); if (c) n = n.replace(c[1], '').replace(new RegExp(c[0], 'i'), ''); n = n.replace(/[$＄]|元\s*$/g, '').trim().replace(/\s+/g, ' ');
  const g = guess(n, '其他'); return amt > 0 ? {amt, cur:c ? c[0] : cur, n:n || g, cat:g} : null;
}
// 今天（或下一個）住的地方
const curStay = t => { const d = today(), L = t.books.filter(b => b.type === 'stay').sort((a, b) => a.start < b.start ? -1 : 1); return L.find(b => b.start.slice(0, 10) <= d && d <= (b.end || '').slice(0, 10)) || L.find(b => b.start.slice(0, 10) > d) || L.at(-1) };
const nextEv = t => { const n = new Date(), h = hm(n.getHours() * 60 + n.getMinutes()); return dayEv(t, today()).find(e => e.time && !e.done && e.time >= h) };
function entry(t) {
  const f = t.books.filter(b => b.type === 'flight').sort((a, b) => a.start < b.start ? -1 : 1)[0], s = t.books.filter(b => b.type === 'stay').sort((a, b) => a.start < b.start ? -1 : 1)[0];
  return [['入境日', t.start], ['離境日', t.end], ['停留', days(t).length + ' 天'], ['去程班機', f?.title], ['出發地', f?.from], ['住宿名稱', s?.title], ['住宿地址', s?.addr], ['住宿電話', s?.phone]];
}
function sample() {
  const s = addD(today(), 12), at = (n, h) => addD(s, n) + (h ? 'T' + h : ''), I = (n, time, end, title, place, cat, o) => ({id:uid(), date:at(n), time, end, title, place, cat, cost:0, note:'', rain:'', travel:0, done:false, ...o});
  const B = (type, title, o) => ({id:uid(), type, title, code:'', start:'', end:'', from:'', to:'', addr:'', phone:'', url:'', seat:'', price:0, cur:'JPY', pay:'已付清', paid:0, who:'我', share:[], cancelBy:'', note:'', intl:'國際線', img:false, ...o});
  const t = newTrip({name:'京都五日（範例）', dest:'京都', country:'日本', start:s, end:at(4), theme:'hill', budget:80000, people:['我','小安'], tags:['出國'], passport:addD(s, 900)});
  t.books = [B('flight','去程班機',{code:'SAMPLE1',start:at(0,'08:30'),end:at(0,'12:10'),from:'桃園機場',to:'關西機場',price:21000,cur:'TWD'}), B('stay','四條河原町旅館',{code:'SAMPLE2',start:at(0,'15:00'),end:at(3,'11:00'),addr:'京都 四條河原町',price:54000,pay:'未付款',cancelBy:at(-6,'18:00')}), B('flight','回程班機',{code:'SAMPLE3',start:at(4,'18:00'),end:at(4,'20:10'),from:'關西機場',to:'桃園機場',price:0,cur:'TWD'})];
  t.items = [I(0,'16:30','18:00','錦市場散步','錦市場 京都','吃',{travel:15}), I(1,'08:00','10:00','清水寺','清水寺 京都','景點',{rain:'改去京都國立博物館'}), I(1,'10:30','12:00','二年坂、三年坂','二年坂 京都','購物',{travel:10}), I(1,'15:00','17:00','祇園散步','祇園 京都','景點',{travel:20}), I(2,'07:30','09:30','伏見稻荷大社','伏見稻荷大社','景點',{travel:30}), I(2,'11:00','13:00','宇治抹茶','宇治 京都','吃',{travel:35,cost:3000}), I(3,'09:30','12:00','嵐山竹林','嵐山 竹林小徑','景點',{travel:40})];
  t.wish = [{id:uid(), n:'金閣寺', place:'金閣寺 京都', cat:'景點'}, {id:uid(), n:'鴨川跳烏龜', place:'鴨川デルタ', cat:'體驗'}];
  t.dayNote[at(1)] = '東山走一整天，穿好走的鞋';
  t.spend = [{id:uid(), n:'交通票卡儲值', amt:6000, cur:'JPY', cat:'交通', who:'小安', share:[], date:today()}];
  packGen(t); todoGen(t); t.pack.slice(0, 5).forEach(p => p.done = true); t.todos.forEach(x => { if (x.due < today()) x.done = true });
  return t;
}

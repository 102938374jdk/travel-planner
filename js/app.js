// 互動：對話框、按鈕動作（A）、欄位變更（C）、提醒
let toastT;
function toast(m, can) { const e = $('#toast'); e.innerHTML = `<span>${esc(m)}</span>${can ? '<button type="button" data-a="undo">復原</button>' : ''}`; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => e.className = '', can ? 7000 : 4500) }
const save = (name, text, type) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], {type})); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) };
const fname = t => t.name.replace(/[\\/:*?"<>|]/g, '_');
async function copy(s, m) { try { await navigator.clipboard.writeText(s) } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); document.execCommand('copy'); a.remove() } toast(m) }

// 通用表單。欄位：[鍵, 標籤, 型別, 選項, 分組]；型別加 * 必填、加 = 佔半行
// 有「分組」的欄位先收起來，按「＋」才展開；選項少的下拉改成直接點的小標籤
// steps：[[標題, [鍵…]]…] 一次只問一件事
const QUIET = ['cur', 'pay', 'who', 'share', 'intl', 'date', 'q', 'bag', 'cat'];
function form(title, fs, v, ok, del, steps, edit = !!del) {
  const d = $('#dlg'), fld = ([k, l, ty = 'text', o]) => {
    const req = ty.includes('*') ? ' required' : '', half = ty.includes('='), y = ty.replace(/[*=]/g, '') || 'text', id = 'f-' + k, x = v[k] ?? '';
    const O = (o || []).map?.(c => Array.isArray(c) ? c : [c, c]), pick = y === 'select' && O.length <= 8, multi = y === 'checks', val = pick && !O.some(c => c[0] === x) ? O[0]?.[0] : x;
    const chip = c => `<label class="pk"><input type="${multi ? 'checkbox' : 'radio'}" name="${k}" value="${esc(c[0])}"${(multi ? (x || []).includes(c[0]) : c[0] === val) ? ' checked' : ''}><span>${esc(c[1])}</span></label>`;
    const inp = y === 'theme' ? `<div class="ths" id="${id}">${O.map(c => `<label class="th"><input type="radio" name="${k}" value="${c[0]}"${c[0] === x ? ' checked' : ''}>${AR.scene(c[0])}<span>${c[1]}</span></label>`).join('')}</div>` : pick || multi ? `<div class="pks" id="${id}" role="group" aria-label="${esc(l)}">${O.map(chip).join('')}</div>` : y === 'select' ? `<select id="${id}" name="${k}">${opt(o, x)}</select>` : y === 'textarea' ? `<textarea id="${id}" name="${k}"${typeof o === 'string' ? ` placeholder="${esc(o)}"` : ''}>${esc(x)}</textarea>` : `<input id="${id}" name="${k}" type="${y}"${req}${y === 'number' ? ' step="any" min="0" inputmode="decimal"' : ''}${y === 'file' ? ' accept="image/*"' : ` value="${esc(x)}"`}${y === 'text' ? ' maxlength="200"' : ''}${o && y !== 'file' ? ` placeholder="${esc(o)}"` : ''}>`;
    return `<div class="fld x-${k}${half ? '' : ' full'}">${pick || multi || y === 'theme' ? `<b>${l}</b>` : `<label for="${id}">${l}</label>`}${inp}</div>` };
  const body = L => { const G = [...new Set(L.map(f => f[4]).filter(Boolean))], on = g => edit && L.some(f => f[4] === g && !QUIET.includes(f[0]) && (Array.isArray(v[f[0]]) ? v[f[0]].length : v[f[0]]));
    return `<div class="ff">${L.filter(f => !f[4]).map(fld).join('')}</div>${G.map((g, i) => `<div class="ff grp" data-g="${i}"${on(g) ? '' : ' hidden'}>${L.filter(f => f[4] === g).map(fld).join('')}</div>`).join('')}${G.some(g => !on(g)) ? `<div class="adds"><span class="dim">要記再點：</span>${G.map((g, i) => on(g) ? '' : `<button type="button" class="sm" data-add="${i}">＋ ${esc(g)}</button>`).join('')}</div>` : ''}` };
  const last = steps ? steps.length - 1 : 0;
  d.innerHTML = `<form novalidate><div class="row sp"><h2>${esc(title)}</h2>${steps ? `<div class="dots">${steps.map((s, i) => `<button type="button" data-st="${i}" aria-label="第 ${i + 1} 步：${esc(s[0])}">${i + 1}</button>`).join('')}</div>` : ''}</div>${steps ? steps.map((s, i) => `<section class="stp" data-s="${i}"><h3>${esc(s[0])}</h3>${body(fs.filter(f => s[1].includes(f[0])))}</section>`).join('') : body(fs)}<p class="err" role="alert"></p><div class="act">${del ? '<button type="button" class="del">刪除</button>' : ''}<button type="button" class="no">取消</button>${steps && !edit ? '<button type="button" class="fin">這樣就好，建立</button>' : ''}<button class="go"></button></div></form>`;
  const F = d.querySelector('form'), er = F.querySelector('.err'), fin = F.querySelector('.fin'); let at = 0;
  const go = n => { at = n; er.textContent = ''; F.querySelectorAll('.stp').forEach((s, i) => s.hidden = i !== n); F.querySelectorAll('[data-st]').forEach((x, i) => { x.toggleAttribute('aria-current', i === n); x.disabled = !edit && i > n }); if (fin) fin.hidden = !n || n === last; F.querySelector('.go').textContent = steps && !edit ? n < last ? '下一步' : '建立旅程' : '儲存' };
  const show1 = e => { const s = e.closest('.stp'), g = e.closest('.grp'); if (s && s.hidden) go(+s.dataset.s); if (g?.hidden) open(g) }, open = g => { g.hidden = false; const p = g.parentNode, x = p.querySelector(`[data-add="${g.dataset.g}"]`); x?.remove(); const a = p.querySelector('.adds'); if (a && !a.querySelector('button')) a.remove() };
  const valid = root => { const e = [...root.querySelectorAll('input,select,textarea')].find(e => !e.checkValidity()); if (!e) return true; show1(e); er.textContent = (e.labels?.[0]?.textContent || '') + (e.validity.valueMissing ? '還沒填' : '填的內容不正確'); e.focus(); return false };
  F.querySelectorAll('[data-add]').forEach(x => x.onclick = () => { const g = x.closest('.stp,form').querySelector(`.grp[data-g="${x.dataset.add}"]`); open(g); g.querySelector('input,select,textarea')?.focus() });
  F.querySelectorAll('[data-st]').forEach(x => x.onclick = () => go(+x.dataset.st));
  d.querySelector('.no').onclick = () => d.close(); if (del) d.querySelector('.del').onclick = () => { d.close(); del() };
  const send = async () => { if (!valid(F)) return; const r = {}, fd = new FormData(F); for (const [k, , ty = ''] of fs) r[k] = ty.includes('checks') ? fd.getAll(k) : ty.includes('file') ? fd.get(k) : ty.includes('number') ? num(fd.get(k)) : String(fd.get(k) ?? '').trim(); const B = F.querySelectorAll('.act button'); B.forEach(x => x.disabled = true); let m; try { m = await ok(r) } catch (x) { m = x.message || '沒有存成功' } B.forEach(x => x.disabled = false); if (m) er.textContent = m; else d.close() };
  F.onsubmit = e => { e.preventDefault(); if (steps && !edit && at < last) { if (valid(F.querySelector(`[data-s="${at}"]`))) { go(at + 1); F.querySelector(`[data-s="${at}"] input`)?.focus() } } else send() }; if (fin) fin.onclick = send;
  go(0); d.showModal(); if (!edit) F.querySelector('input:not([type=radio],[type=checkbox]),textarea')?.focus(); return F;
}
const show = h => { $('#dlg').innerHTML = `<div class="in">${h}<div class="act"><button type="button" class="go" data-a="close">關閉</button></div></div>`; $('#dlg').showModal() };
// 新增或修改清單裡的一筆
const put = (k, id, r, msg) => commit(() => { const L = T()[k], x = L.find(i => i.id === id); x ? Object.assign(x, r) : L.push({id:id || uid(), ...r}) }, msg);
const drop = (k, id, msg = '已刪除') => () => commit(() => { T()[k] = T()[k].filter(x => x.id !== id) }, msg);
const get = (k, id) => id ? T()[k].find(x => x.id === id) : null;
const dayOpt = t => days(t).map((d, i) => [d, `第 ${i + 1} 天 ${md(d)}`]);
const curOpt = Object.entries(CURN).map(([k, n]) => [k, `${n} ${k}`]);
const defDay = t => days(t).includes(UI.day) ? UI.day : days(t).includes(today()) ? today() : t.start;

const WHERE = {台灣:/台北|臺北|新北|桃園|[台臺][中南東]|高雄|花蓮|宜蘭|嘉義|新竹|墾丁|澎湖|金門|馬祖|台灣/, 日本:/日本|東京|大阪|京都|沖繩|那霸|北海道|札幌|福岡|名古屋|九州/, 韓國:/韓國|首爾|釜山|濟州/, 泰國:/泰國|曼谷|清邁|普吉/, 越南:/越南|河內|胡志明|峴港|富國島/, 香港:/香港/, 澳門:/澳門/, 新加坡:/新加坡/, 馬來西亞:/馬來西亞|吉隆坡|檳城/, 中國:/上海|北京|廈門/, 美國:/美國|紐約|洛杉磯|舊金山/, 英國:/英國|倫敦/, 法國:/法國|巴黎/, 德國:/德國|柏林|慕尼黑/, 義大利:/義大利|羅馬|米蘭/, 澳洲:/澳洲|雪梨|墨爾本/};
const A = {
  close:() => $('#dlg').close(),
  side() { S.cfg.side = !S.cfg.side; store(); render() },
  paste() { const t = T(), F = form('貼上整份行程', [['x','一行一個活動','textarea','第 1 天\n09:00 清水寺\n12:00-13:00 午餐\n第 2 天\n10:00 嵐山 @嵐山竹林']], {}, r => { const p = parsePlan(t, r.x, defDay(t)); if (p.err.length) return '這幾行看不懂，請改一下：' + p.err.slice(0, 3).join('、'); if (!p.items.length) return '沒有找到活動'; commit(() => { t.items.push(...p.items.map(i => ({id:uid(), note:'', rain:'', travel:0, done:false, ...i}))); UI.day = p.items[0].date }, `加了 ${p.items.length} 個活動`) }); F.querySelector('.ff').insertAdjacentHTML('beforebegin', '<p class="dim">可以從 LINE 或備忘錄整段貼上。寫「第 2 天」或「1/7」就會換天。</p>') },
  copyDay() { copy(dayText(T(), UI.day), '這天的行程已複製') },
  heart(id) { const t = T(), x = get('wish', id), h = x.hearts || []; if (t.people.length < 2) return commit(() => { x.hearts = h.length ? [] : [...t.people] }); form('誰想去「' + x.n + '」？', [['h','點名字','checks',t.people]], {h}, r => { commit(() => { x.hearts = r.h }) }) },
  pg(k) { UI.pg = k; render() },
  taxi() { const t = T(), s = curStay(t); if (!s) return toast('先到「訂單」記一筆住宿'); if (!s.addr) return toast('這筆住宿還沒有地址，請到「訂單」補上'); const g = LAND[t.country].lang, p = PHR.find(x => x[0] === '請載我到這裡'); show(`${p ? `<p class="say sm1" lang="${g || 'zh-TW'}">${esc(g ? p[PL.indexOf(g) + 1] : p[0])}</p>` : ''}<p class="say sm1">${esc(s.title)}</p><p class="say sm1">${esc(s.addr)}</p>${s.phone ? `<p class="say sm1">${esc(s.phone)}</p>` : ''}<p class="dim">地址用當地文字寫，司機最看得懂。</p>`) },
  copyEntry() { copy(entry(T()).filter(x => x[1]).map(x => x[0] + '：' + x[1]).join('\n'), '入境資料已複製') },
  phr(id) { const x = S.cfg.phr.find(p => p.id === id), g = UI.lang || LAND[T().country].lang || 'en'; form(x ? '修改句子' : '自己加一句', [['zh','中文','*'],['tx',PLN[x?.lang || g] + '寫法','*']], x || {}, r => { commit(() => { x ? Object.assign(x, r) : S.cfg.phr.push({id:uid(), lang:g, ...r}) }, '已儲存') }, x && (() => commit(() => { S.cfg.phr = S.cfg.phr.filter(p => p.id !== id) }, '已刪除'))) },
  sayMy(id) { const p = S.cfg.phr.find(x => x.id === id); speak(p.lang, p.tx) }, showMy(id) { const p = S.cfg.phr.find(x => x.id === id); show(`<p class="dim">${esc(p.zh)}</p><p class="say" lang="${esc(p.lang)}">${esc(p.tx)}</p>`) },
  timer(m) { S.cfg.timer = +m ? Date.now() + m * 6e4 : 0; store(); render() },
  sendTrip() { const t = JSON.parse(JSON.stringify(T())); Object.assign(t, {sos:{}, passport:'', diary:{}, places:[], spend:[], wx:null}); t.books.forEach(b => { b.code = ''; b.img = false; b.note = '' }); save(fname(t) + '-旅程.json', JSON.stringify({trip:t}), 'application/json'); toast('已下載，把檔案傳給旅伴') },
  tagPrint() { form('列印行李吊牌', [['n','姓名','*'],['tel','電話','*','建議加國碼，例如 +886 9xx'],['to','目的地','']], {to:T().dest}, r => { $('#book').innerHTML = `<div class="lt">${[1, 2, 3, 4].map(() => `<div><i></i><b>${esc(r.n)}</b><p>${esc(r.tel)}</p><p>${esc(r.to)}</p></div>`).join('')}</div>`; setTimeout(() => print(), 60) }) },
  undo() { const p = undo.pop(); if (!p) return; S = JSON.parse(p); store(); render(); toast('已復原') },
  sample() { commit(() => { const t = sample(); S.trips.push(t); S.cur = t.id; UI.day = '' }, '範例已載入，可以隨意改'); location.hash = 'home' },
  open(id) { commit(() => { S.cur = id; Object.assign(UI, {day:'', cat:'', q:'', bt:'', need:false, back:false, lang:'', wxErr:'', draw:''}) }); undo.pop(); location.hash = 'home' },
  trip(id) {
    const t = S.trips.find(x => x.id === id), v = t || {country:'日本', theme:'city', start:addD(today(), 14), end:addD(today(), 18), tags:[]};
    const F = form(t ? '修改旅程' : '新的旅程', [['dest','想去哪個城市','*','例如：京都'],['country','國家','select',Object.keys(LAND)],['start','哪天出發','*=date'],['end','哪天回來','*=date'],['tags','有這些情況嗎？（可不選，會幫你列行李）','checks',TAGS],['theme','選一張封面','theme',Object.entries(THEMES)],['name','旅程名稱','','不填就用「城市＋天數」','取名字'],['budget','總預算（台幣）','number','','設預算']], v, r => {
      if (r.end < r.start) return '回來日不能早於出發日'; if (diffD(r.start, r.end) > 119) return '一趟最多 120 天'; r.name ||= `${r.dest} ${diffD(r.start, r.end) + 1} 天`;
      commit(() => {
        if (!t) { const n = newTrip(r); packGen(n); todoGen(n); S.trips.push(n); S.cur = n.id; UI.day = ''; return }
        const k = diffD(t.start, r.start), old = t.start; if (r.dest !== t.dest) t.wx = null; Object.assign(t, r);
        if (k) { t.items.forEach(i => i.date = addD(i.date, k)); t.dayNote = Object.fromEntries(Object.entries(t.dayNote).map(([d, x]) => [addD(d, k), x])); t.todos.forEach(x => { if (x.due && !x.done && x.due <= old) x.due = addD(x.due, k) }) }
        packGen(t);
      }, !t ? '旅程建好了，行李和待辦也列好了' : '已更新。改了出發日時，活動會一起平移，訂單時間請自己確認'); if (!t) location.hash = 'home';
    }, null, [['去哪裡玩？', ['dest','country']], ['什麼時候？', ['start','end']], ['這趟的樣子', ['tags','theme','name','budget']]], !!t);
    const f = k => F.querySelector('#f-' + k), end = f('end'), st = f('start'); let len = diffD(v.start, v.end);
    const q = document.createElement('div'); q.className = 'pks'; q.innerHTML = [[0,'當天來回'],[1,'2 天 1 夜'],[2,'3 天 2 夜'],[3,'4 天 3 夜'],[4,'5 天 4 夜'],[6,'7 天 6 夜']].map(x => `<button type="button" class="sm" data-n="${x[0]}">${x[1]}</button>`).join(''); F.querySelector('[data-s="1"] .ff').after(q);
    q.onclick = e => { const n = e.target.dataset.n; if (n && isDate(st.value)) { len = +n; end.value = addD(st.value, len) } };
    st.onchange = () => { if (isDate(st.value)) end.value = addD(st.value, len) }; end.onchange = () => { if (isDate(end.value) && isDate(st.value) && end.value >= st.value) len = diffD(st.value, end.value) };
    f('dest').oninput = () => { const c = Object.keys(WHERE).find(c => WHERE[c].test(f('dest').value)); if (c) f('country').value = c };
  },
  dup(id) { const t = S.trips.find(x => x.id === id); form('複製旅程', [['name','新名稱','*'],['start','新的出發日','*date']], {name:t.name + '（複製）', start:addD(today(), 30)}, r => { commit(() => { const k = diffD(t.start, r.start), c = JSON.parse(JSON.stringify(t)), re = L => L.map(x => ({...x, id:uid(), done:false, back:false})); const n = newTrip({...c, ...r, id:uid(), end:addD(t.end, k), items:re(c.items).map(x => ({...x, date:addD(x.date, k)})), pack:re(c.pack), todos:re(c.todos).map(x => ({...x, due:x.due && addD(x.due, k)})), wish:re(c.wish), gifts:[], books:[], spend:[], diary:{}, bags:[], places:[], wx:null, archived:false, dayNote:Object.fromEntries(Object.entries(c.dayNote).map(([d, x]) => [addD(d, k), x]))}); S.trips.push(n); S.cur = n.id; UI.day = '' }, '已複製行程、行李、待辦；訂單和花費不會複製') }) },
  arch(id) { commit(() => { const t = S.trips.find(x => x.id === id); t.archived = !t.archived }, '已更新') },
  delTrip(id) { commit(() => { S.trips = S.trips.filter(t => t.id !== id); if (S.cur === id) { S.cur = (S.trips.find(t => !t.archived) || S.trips[0])?.id || ''; UI.day = '' } }, '旅程已刪除') },

  day(d) { UI.day = d; UI.cat = ''; render() }, cat(c) { UI.cat = c; render() },
  item(id, pre) {
    const t = T(), x = get('items', id), from = pre && t.wish.find(w => w.id === pre), v = x || {date:defDay(t), cat:'景點', ...(from && {title:from.n, place:from.place, cat:from.cat})};
    form(x ? '修改活動' : '新增活動', [['title','要做什麼','*','例如：清水寺'],['time','幾點開始','=time'],['end','幾點結束','=time'],['cat','類別','select',Object.keys(CATS)],['date','哪一天','select',x && !days(t).includes(x.date) ? [[x.date, md(x.date)], ...dayOpt(t)] : dayOpt(t),x ? '換一天' : md(v.date) + '，要換天'],['place','地點（給地圖用）','','','地點、交通'],['travel','從上一站過來（分鐘）','number','','地點、交通'],['cost',`預估花費（${CURN[tcur(t)]}）`,'number','','花費'],['rain','雨天備案','','','雨天備案'],['note','備註','textarea','','備註']], v, r => {
      if (r.end && !r.time) return '有結束時間，也要填開始時間'; if (r.end && r.end <= r.time) return '結束時間要晚於開始時間；跨夜的活動請不填結束時間';
      commit(() => { const o = x || {id:uid(), done:false}; Object.assign(o, r); if (!x) t.items.push(o); if (from) t.wish = t.wish.filter(w => w.id !== pre); UI.day = r.date; UI.cat = '' }, x ? '活動已更新' : '活動已加入');
    }, x && drop('items', id));
  },
  done(id) { commit(() => { const x = get('items', id); x.done = !x.done }) },
  move(id) { const t = T(), x = get('items', id); form('移動或複製「' + x.title + '」', [['date','到哪一天','select',dayOpt(t)],['how','方式','select',[['m','移過去'],['c','複製一份']]]], {date:defDay(t), how:'m'}, r => { commit(() => { r.how === 'm' ? x.date = r.date : t.items.push({...x, id:uid(), date:r.date, done:false}); UI.day = r.date }, r.how === 'm' ? '已移動' : '已複製') }) },
  shift() { const t = T(), d = UI.day; form('整天延後或提早', [['way','方向','=select',[['1','延後'],['-1','提早']]],['m','幾分鐘','*=number']], {way:'1', m:30}, r => { const k = r.way * Math.round(r.m), L = t.items.filter(i => i.date === d && i.time); if (L.some(i => mins(i.time) + k < 0 || mins(i.end || i.time) + k > 1439)) return '有活動會跨到別天，請縮短時間'; commit(() => L.forEach(i => { i.time = hm(mins(i.time) + k); if (i.end) i.end = hm(mins(i.end) + k) }), '時間已調整，訂單時間不會動') }) },
  swap() { const t = T(), d = UI.day; form(`把 ${md(d)} 和哪天對調`, [['o','另一天','select',dayOpt(t).filter(x => x[0] !== d)]], {}, r => { commit(() => { t.items.forEach(i => { i.date = i.date === d ? r.o : i.date === r.o ? d : i.date }); [t.dayNote[d], t.dayNote[r.o]] = [t.dayNote[r.o] || '', t.dayNote[d] || ''] }, '兩天已對調，訂單時間不會動') }) },
  wish(id) { const x = get('wish', id); form(x ? '修改' : '加到想去清單', [['n','想去哪裡','*'],['cat','類別','select',Object.keys(CATS)],['place','地點（給地圖用）','','','地點']], x || {cat:'景點'}, r => { put('wish', id, r, '已儲存') }, x && drop('wish', id)) },
  wishIn(id) { A.item('', id) },

  bk(id) {
    const x = get('books', id); if (x) return A.bkForm(x.type, id);
    show(`<h2>要記哪一種？</h2><div class="tiles">${Object.entries(BT).map(([k, v]) => `<button type="button" data-a="bkForm|${k}">${ic(v[1])}${v[0]}</button>`).join('')}</div>`);
  },
  bkForm(ty, id) {
    $('#dlg').close(); const t = T(), x = get('books', id), stay = ty === 'stay', mv = ty === 'flight' || ty === 'train', car = ty === 'car', d = defDay(t);
    const v = x ? {...x, img:''} : {start:(stay ? t.start : d) + 'T' + (stay ? '15:00' : '09:00'), end:stay ? (t.end > t.start ? t.end : addD(t.end, 1)) + 'T11:00' : '', cur:tcur(t), pay:'已付清', who:t.people[0], share:[], intl:abroad(t) ? '國際線' : '國內線'};
    const F = [['title', stay ? '住宿名稱' : ty === 'flight' ? '航空公司與班次' : ty === 'train' ? '車種與車次' : ty === 'food' ? '餐廳名稱' : ty === 'car' ? '租車公司' : '名稱','*'], ...(mv || car ? [['from',car ? '取車地點' : '從哪裡','='],['to',car ? '還車地點' : '到哪裡','=']] : []), ['start', stay ? '入住' : car ? '取車時間' : mv ? '出發時間' : '開始時間','*=datetime-local'],['end', stay ? '退房' : car ? '還車時間' : mv ? '抵達時間（當地）' : '結束時間',(stay ? '*' : '') + '=datetime-local'],
      ['code','訂位代號','=','','代號、' + (stay ? '房型' : '座位')],['seat',stay ? '房型' : '座位','=','','代號、' + (stay ? '房型' : '座位')], ...(ty === 'flight' ? [['intl','航線','select',['國際線','國內線'],'改航線']] : []),
      ['price','總金額','=number','','金額、付款'],['cur','幣別','=select',curOpt,'金額、付款'],['pay','付款狀態','select',PAY,'金額、付款'],['paid','訂金付了多少','number','','金額、付款'],['who','誰付的','select',t.people,'金額、付款'], ...(t.people.length > 1 ? [['share','誰分攤（不選＝大家）','checks',t.people,'金額、付款']] : []),
      ['cancelBy','免費取消期限','datetime-local','','取消期限'],['addr','地址（給地圖用）','','','地址、電話、網站'],['phone','電話','','','地址、電話、網站'],['url','訂單網站','','','地址、電話、網站'],['img',x?.img ? '換一張票券截圖' : '票券截圖','file','','票券截圖'],['note','備註','textarea','','備註']];
    form((x ? '修改' : '新增') + BT[ty][0], F, v, async r => {
      if (stay && r.end.slice(0, 10) <= r.start.slice(0, 10)) return '退房日要晚於入住日'; if (!stay && !mv && r.end && r.end < r.start) return '結束時間要晚於開始時間'; if (r.url && !web(r.url)) return '網站網址不正確';
      const k = id || uid(), file = r.img; delete r.img; let img = !!x?.img; if (file?.size) { try { await imgPut('b-' + k, await shrink(file)); img = true } catch { return '圖片讀不出來，請換 JPG 或 PNG' } }
      commit(() => { const o = {type:ty, from:'', to:'', share:[], ...r, img}; x ? Object.assign(x, o) : t.books.push({id:k, ...o}) }, x ? '訂單已更新' : '訂單已加入，行程也排進去了');
    }, x && drop('books', id));
  },
  bt(k) { UI.bt = k; render() }, copy(...c) { copy(c.join('|'), '已複製訂位代號') },

  pk(id) { const t = T(), x = get('pack', id); form(x ? '修改物品' : '新增物品', [['n','物品','*'],['q','數量','number'],['cat','分類','select',[...new Set([...t.pack.map(p => p.cat), '雜物'])],'換分類'],['bag','放哪裡','select',['隨身','行李箱','背包','穿在身上']],['who','誰帶','select',[['','不指定'], ...t.people],'誰帶']], x || {q:1, cat:'雜物', bag:'行李箱'}, r => { r.q = Math.max(1, Math.round(r.q)); put('pack', id, r, '已儲存') }, x && drop('pack', id)) },
  need() { UI.need = !UI.need; render() }, backMode() { UI.back = !UI.back; UI.need = false; render() },
  packGen() { const t = T(), n = t.pack.length; commit(() => packGen(t)); toast(t.pack.length > n ? `補了 ${t.pack.length - n} 樣` : '清單已經完整，沒有缺的', t.pack.length > n) },
  tplSave() { form('存成範本', [['n','範本名稱','*']], {n:'我的行李清單'}, r => { commit(() => { S.cfg.tpls = S.cfg.tpls.filter(x => x.n !== r.n); S.cfg.tpls.push({n:r.n, L:T().pack.map(({n, q, cat, bag}) => ({n, q, cat, bag}))}) }, '範本已存，其他旅程也能用') }) },
  tplUse() { form('套用範本', [['n','哪一份','select',S.cfg.tpls.map(x => x.n)]], {}, r => { commit(() => { const t = T(), h = new Set(t.pack.map(p => p.n)); S.cfg.tpls.find(x => x.n === r.n).L.forEach(p => { if (!h.has(p.n)) t.pack.push({...p, id:uid(), who:'', done:false, back:false}) }) }, '已補上範本裡的東西') }) },
  bag(id) { const x = get('bags', id); form('行李重量', [['n','哪一件','*'],['kg','重量（公斤）','=number'],['lim','限重（公斤）','=number']], x || {n:'托運行李', kg:'', lim:23}, r => { put('bags', id, r, '已儲存') }, x && drop('bags', id)) },

  spend(id) { const t = T(), x = get('spend', id); form(x ? '修改花費' : '記一筆花費', [['amt','金額','*=number'],['cur','幣別','=select',curOpt],['n','買了什麼','*'],['cat','分類','select',SCAT],['who','誰付的','select',t.people,'日期、誰付'],['date','日期','*date','','日期、誰付'], ...(t.people.length > 1 ? [['share','誰分攤（不選＝大家）','checks',t.people,'日期、誰付']] : [])], x || {cur:phase(t) === 'on' ? tcur(t) : 'TWD', cat:'吃', date:today(), who:t.people[0], share:[]}, r => { if (r.amt <= 0) return '金額要大於 0'; put('spend', id, r, '已記下') }, x && drop('spend', id)) },
  budget() { form('總預算', [['budget','台幣','number']], T(), r => { commit(() => T().budget = r.budget, '預算已更新') }) },
  people() { const t = T(); form('旅伴名單', [['p','一行一個人','textarea']], {p:t.people.join('\n')}, r => { const p = [...new Set(r.p.split('\n').map(x => x.trim()).filter(Boolean))]; if (!p.length) return '至少要有一個人'; const gone = t.people.filter(x => !p.includes(x) && (t.spend.some(s => s.who === x || s.share?.includes(x)) || t.books.some(b => b.who === x || b.share?.includes(x)))); if (gone.length) return `${gone.join('、')}還有付款或分攤紀錄，請先修改那些紀錄`; commit(() => t.people = p, '名單已更新') }) },
  csv() { const t = T(), q = s => { s = String(s ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"' }, L = [['日期','項目','分類','金額','幣別','約台幣','付款人','分攤'], ...t.spend.map(s => [s.date, s.n, s.cat, s.amt, s.cur, Math.round(twd(s.amt, s.cur)), s.who, (s.share || []).join('、') || '大家']), ...t.books.filter(b => num(b.price)).map(b => [b.start.slice(0, 10), b.title + '（' + b.pay + '）', BT[b.type][2], b.price, b.cur, Math.round(twd(b.price, b.cur)), b.who, (b.share || []).join('、') || '大家'])]; save(fname(t) + '-花費.csv', '\ufeff' + L.map(r => r.map(q).join(',')).join('\r\n'), 'text/csv'); toast('已下載，可用 Excel 打開') },

  todoEd(id) { const x = get('todos', id); form(x ? '修改提醒' : '新增提醒', [['n','要做什麼','*'],['due','哪天以前','date']], x || {due:today()}, r => { put('todos', id, x ? r : {...r, done:false}, '已儲存') }, x && drop('todos', id)) },
  todoGen() { const t = T(), n = t.todos.length; commit(() => todoGen(t)); toast(t.todos.length > n ? `補了 ${t.todos.length - n} 件` : '常用待辦都在了', t.todos.length > n) },
  ics() { save(fname(T()) + '.ics', ics(T()), 'text/calendar'); toast('已下載行事曆檔') },
  async notify() { if (S.cfg.notify) { S.cfg.notify = false; store(); render(); return toast('提醒已關閉') } let ok = false; try { ok = await Notification.requestPermission() === 'granted' } catch {} S.cfg.notify = true; store(); render(); toast(ok ? '提醒已開啟，請讓網頁開著' : '瀏覽器沒有允許通知，改在網頁裡提醒') },

  async rates() { toast('更新中…'); try { const j = await (await fetch('https://open.er-api.com/v6/latest/TWD', {signal:AbortSignal.timeout(12000)})).json(); if (j.result !== 'success') throw 0; const n = {...S.cfg.rates}; for (const k in RATE0) if (j.rates[k] > 0) n[k] = +(1 / j.rates[k]).toPrecision(5); n.TWD = 1; commit(() => { S.cfg.rates = n; S.cfg.ratesAt = ymd(new Date(j.time_last_update_unix * 1000)) }, '匯率已更新') } catch { toast('更新不了，請確認網路；目前沿用舊匯率') } },
  rateEd() { const k = Object.keys(RATE0).filter(k => k !== 'TWD'); form('1 單位外幣換多少台幣', k.map(c => [c, CURN[c], '*=number']), S.cfg.rates, r => { if (Object.values(r).some(x => x <= 0)) return '匯率要大於 0'; commit(() => { S.cfg.rates = {...r, TWD:1}; S.cfg.ratesAt = today() + '（自訂）' }, '匯率已更新') }) },
  lang(k) { UI.lang = k; render() },
  say(g, n) { speak(g, PHR[n][PL.indexOf(g) + 1]) },
  show(g, n) { const p = PHR[n]; show(`<p class="dim">${p[0]}</p><p class="say" lang="${g}">${esc(p[PL.indexOf(g) + 1])}</p>`) },
  here() { if (!navigator.geolocation) return toast('這個瀏覽器不能定位，請用「自己輸入」'); toast('定位中…'); navigator.geolocation.getCurrentPosition(p => A.spot('', p.coords.latitude.toFixed(6) + ',' + p.coords.longitude.toFixed(6)), () => toast('拿不到位置，請允許定位，或用「自己輸入」'), {enableHighAccuracy:true, timeout:12000}) },
  spot(id, q) { const x = get('places', id); form(x ? '修改位置' : '記住位置', [['n','這是哪裡','*'],['q','地址或座標','*'],['note','備註','','例如：B2 停車場 C 區 15 號']], x || {n:q ? '停車的地方' : '', q:q || ''}, r => { const d = new Date(); put('places', id, x ? r : {...r, at:md(today()) + ' ' + hm(d.getHours() * 60 + d.getMinutes())}, '已記住') }, x && drop('places', id)) },
  gift(id) { const x = get('gifts', id); form('伴手禮', [['n','買什麼','*'],['to','給誰','=','','給誰、多少錢'],['price','預估台幣','=number','','給誰、多少錢']], x || {}, r => { put('gifts', id, r, '已儲存') }, x && drop('gifts', id)) },
  mood(d, m) { commit(() => { const x = T().diary[d] ||= {}; x.mood = x.mood === m ? '' : m }) },
  drawGo() { const v = $('#dr').value, L = v.split('\n').map(x => x.trim()).filter(Boolean); if (!L.length) return toast('先寫幾個選項'); T().draw = v; store(); UI.draw = L[Math.floor(Math.random() * L.length)]; render() },
  drawWho() { const p = T().people; T().draw = $('#dr').value; store(); UI.draw = p[Math.floor(Math.random() * p.length)]; render() },

  copyPlan() { copy(planText(T()), '行程已複製，可以貼到 LINE') },
  print() {
    const t = T(), R = L => `<table>${L.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`, dt = s => s ? md(s) + ' ' + s.slice(11) : '';
    $('#book').innerHTML = `<h1>${esc(t.name)}</h1><p>${esc(t.dest)}　${md(t.start)} 到 ${md(t.end)}　${esc(t.people.join('、'))}</p>${days(t).map((d, i) => `<h2>第 ${i + 1} 天　${md(d)}</h2>${t.dayNote[d] ? `<p>${esc(t.dayNote[d])}</p>` : ''}${R(dayEv(t, d).map(e => [(e.time || '未定') + (e.end ? '–' + e.end : ''), e.title + (e.place ? '（' + e.place + '）' : ''), [e.note, e.rain && '雨天：' + e.rain].filter(Boolean).join('；')]))}`).join('')}${t.books.length ? `<h2>訂單</h2>${R(t.books.map(b => [dt(b.start), b.title, [b.code && '代號 ' + b.code, b.phone, b.addr, b.pay].filter(Boolean).join('；')]))}` : ''}<h2>緊急電話</h2>${R(LAND[t.country].sos)}${t.sos.name || t.sos.tel ? `<p>緊急聯絡人 ${esc(t.sos.name)} ${esc(t.sos.tel)}</p>` : ''}${t.pack.some(p => !p.done) ? `<h2>還沒打包</h2><p>${t.pack.filter(p => !p.done).map(p => '□ ' + esc(p.n)).join('　')}</p>` : ''}`; print();
  },
  async backup() { let img = {}, miss = false; try { for (const k of await imgKeys()) if (imgUsed(k)) img[k] = await imgGet(k) } catch { miss = true } save(`出門記備份-${today()}.json`, JSON.stringify({...S, img}), 'application/json'); toast(miss ? '已下載，但圖片讀不出來，備份裡沒有圖片' : '備份已下載') },
  search() {
    show('<h2>搜尋所有旅程</h2><div class="fld"><label for="gs">關鍵字</label><input id="gs" type="search"></div><ul class="l" id="gr"></ul>'); const i = $('#gs'); i.focus();
    i.oninput = () => { const q = i.value.trim().toLowerCase(), R = []; if (q) for (const t of S.trips) { const add = (L, k, pg, f, dy) => L.forEach(x => { if (Object.entries(x).some(([a, v]) => a !== 'id' && typeof v === 'string' && v.toLowerCase().includes(q))) R.push([t, k, f(x), pg, dy ? x.date : '']) }); if ((t.name + t.dest).toLowerCase().includes(q)) R.push([t, '旅程', t.name, 'home', '']); add(t.items, '行程', 'plan', x => x.title, 1); add(t.books, '訂單', 'book', x => x.title); add(t.wish, '想去', 'plan', x => x.n); add(t.pack, '行李', 'pack', x => x.n); add(t.spend, '花費', 'money', x => x.n); add(t.todos, '待辦', 'remind', x => x.n); add(t.gifts, '伴手禮', 'gifts', x => x.n); add(t.places, '位置', 'spots', x => x.n); Object.entries(t.diary).forEach(([d, x]) => { if ((x.text || '').toLowerCase().includes(q)) R.push([t, '日記', md(d), 'diary', '']) }) }
      $('#gr').innerHTML = R.slice(0, 40).map(r => row(`<b>${esc(r[2])}</b><br><span class="dim">${r[1]}・${esc(r[0].name)}</span>`, b(`goto|${r[0].id}|${r[3]}|${r[4]}`, '前往'))).join('') || (q ? '<li>找不到。</li>' : '') };
  },
  goto(id, pg, d) { $('#dlg').close(); if (S.cur !== id) { A.open(id) } UI.day = d || ''; location.hash = pg; render() }
};
function speak(g, tx) { const s = window.speechSynthesis, vo = s?.getVoices() || [], v = vo.find(x => x.lang.replace('_', '-').startsWith(g)); if (!s || (vo.length && !v)) return toast(`這台裝置沒有${PLN[g]}語音，請用「放大」給對方看`); s.cancel(); const u = new SpeechSynthesisUtterance(tx); u.lang = PLV[g]; if (v) u.voice = v; u.rate = .85; s.speak(u) }
const imgUsed = k => S.trips.some(t => t.books.some(b => b.img && 'b-' + b.id === k) || Object.entries(t.diary).some(([d, x]) => x.img && `d-${t.id}-${d}` === k));

const C = {
  open:(_, e) => { if (e.value === '+') { e.value = S.cur; A.trip() } else A.open(e.value) },
  async tripIn(_, e) { const f = e.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (!j.trip) throw Error('這不是單趟旅程檔'); const n = norm({trips:[j.trip]}).trips[0]; n.id = uid(); commit(() => { S.trips.push(n); S.cur = n.id; UI.day = '' }, `已加入「${n.name}」`); location.hash = 'home' } catch (x) { e.value = ''; toast(x instanceof SyntaxError ? '這個檔案讀不出來' : x.message) } },
  todo:(id, e) => commit(() => { get('todos', id).done = e.checked }),
  pack:(id, e) => commit(() => { get('pack', id)[UI.back ? 'back' : 'done'] = e.checked }),
  gift:(id, e) => commit(() => { get('gifts', id).done = e.checked }),
  tag:(g, e) => commit(() => { const t = T(); t.tags = t.tags.filter(x => x !== g); if (e.checked) { t.tags.push(g); packGen(t) } }, e.checked ? `已補上「${g}」要帶的東西` : ''),
  dayNote:(d, e) => commit(() => { T().dayNote[d] = e.value.trim() }),
  sos:(k, e) => commit(() => { T().sos[k] = e.value.trim() }),
  passport:(_, e) => commit(() => { T().passport = isDate(e.value) ? e.value : '' }),
  diary:(d, e) => commit(() => { (T().diary[d] ||= {}).text = e.value }),
  async dimg(d, e) { const t = T(), f = e.files[0]; if (!f) return; try { await imgPut(`d-${t.id}-${d}`, await shrink(f)); commit(() => { (t.diary[d] ||= {}).img = true }, '照片已存') } catch { toast('圖片讀不出來，請換 JPG 或 PNG') } },
  lead:(_, e) => { S.cfg.lead = num(e.value) || 30; store(); toast('已更新') },
  big:(_, e) => { S.cfg.big = e.checked; store(); render() },
  async restore(_, e) { const f = e.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()), n = norm(j); for (const [k, v] of Object.entries(j.img || {})) if (/^[bd]-[\w-]+$/.test(k) && typeof v === 'string' && v.startsWith('data:image/')) await imgPut(k, v); commit(() => { S = n; UI.day = '' }, `已還原 ${n.trips.length} 趟旅程`); location.hash = 'home' } catch (x) { e.value = ''; toast(x instanceof SyntaxError ? '這個檔案不是備份檔' : x.message) } }
};
async function weather(q) {
  const t = T(); UI.wxErr = ''; toast('查詢中…');
  try {
    const get = async u => { const r = await fetch(u, {signal:AbortSignal.timeout(12000)}); if (!r.ok) throw 0; return r.json() };
    const g = (await get('https://geocoding-api.open-meteo.com/v1/search?count=1&language=zh&name=' + encodeURIComponent(CITY[q] || q))).results?.[0]; if (!g) { UI.wxErr = `找不到「${q}」，試試英文名稱，例如 Kyoto。`; return render() }
    const { daily:d } = await get(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=16`);
    const n = new Date(), wx = {q, name:CITY[q] ? q : g.name, tz:g.timezone, at:md(today()) + ' ' + hm(n.getHours() * 60 + n.getMinutes()), d:d.time.map((x, i) => [x, d.weather_code[i], d.temperature_2m_max[i], d.temperature_2m_min[i], d.precipitation_probability_max[i], (d.sunrise?.[i] || '').slice(11), (d.sunset?.[i] || '').slice(11), d.uv_index_max?.[i]]).filter(x => x[2] !== null && x[3] !== null)};
    if (S.trips.includes(t)) t.wx = wx; store(); $('#toast').className = '';
  } catch { UI.wxErr = '現在連不上天氣服務，請確認網路後再試。' } render();
}
function calc() {
  const v = i => $('#' + i)?.value, n = i => num(v(i)); if (!$('#cv-n')) return;
  const r = S.cfg.rates; $('#o-fx').textContent = money(n('cv-n') * r[v('cv-a')] / r[v('cv-b')], v('cv-b'));
  const all = n('tp-n') * (1 + n('tp-p') / 100), c = Math.max(1, Math.round(n('tp-c'))); $('#o-tip').textContent = `共 ${all.toLocaleString('en-US', {maximumFractionDigits:2})}，每人 ${(all / c).toLocaleString('en-US', {maximumFractionDigits:2})}`;
  const km = n('ol-k'), li = n('ol-e') > 0 ? km / n('ol-e') : 0; $('#o-oil').textContent = `約 ${li.toFixed(1)} 公升，${money(li * n('ol-p'), v('ol-c'))}`;
  const x = n('un-n'), u = {cf:[x * 1.8 + 32, '°F'], fc:[(x - 32) / 1.8, '°C'], kl:[x * 2.20462, '磅'], lk:[x / 2.20462, '公斤'], km:[x / 1.609344, '英里'], mk:[x * 1.609344, '公里'], ci:[x / 2.54, '英吋'], ic:[x * 2.54, '公分']}[v('un-k')]; $('#o-unit').textContent = +u[0].toFixed(2) + ' ' + u[1]; clock();
}
function clock() {
  const E = [...document.querySelectorAll('[data-tz]')], now = new Date(); if (!E.length) return;
  const off = z => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:z, hourCycle:'h23', year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric'}).formatToParts(now).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) };
  E.forEach(e => e.textContent = new Intl.DateTimeFormat('zh-TW', {timeZone:e.dataset.tz, month:'numeric', day:'numeric', weekday:'short', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(now));
  const h = (off(E[1].dataset.tz) - off(E[0].dataset.tz)) / 36e5; $('#o-tz').textContent = h ? `當地比台灣${h > 0 ? '快' : '慢'} ${Math.abs(h)} 小時` : '和台灣沒有時差';
}
// 網頁開著時，每 20 秒看一次有沒有快開始的事
const told = new Set();
const nxText = e => { const n = new Date(), g = mins(e.time) - n.getHours() * 60 - n.getMinutes(); return `${e.time} ${e.title}，${g ? '還有 ' + dur(g) : '現在開始'}` };
function beat() { const z = S.cfg.timer; if (!z) return; const s = Math.ceil((z - Date.now()) / 1000), e = $('#tm'); if (s <= 0) { S.cfg.timer = 0; store(); if (!$('#dlg').open) render(); toast('集合時間到了'); try { if (Notification.permission === 'granted') new Notification('出門記', {body:'集合時間到了'}) } catch {} } else if (e) e.textContent = Math.floor(s / 60) + ':' + p2(s % 60) }
function tick() {
  clock(); const t = T(), nx = $('#nx'); if (nx && t) { const e = nextEv(t); nx.textContent = e ? nxText(e) : '今天的行程都走完了' } if (!S.cfg.notify || !t) return; const d = today(), n = new Date(), m = n.getHours() * 60 + n.getMinutes(), say = (k, x) => { if (told.has(k)) return; told.add(k); toast(x); try { if (Notification.permission === 'granted') new Notification('出門記', {body:x}) } catch {} };
  for (const e of dayEv(t, d)) if (e.time && !e.done) { const g = mins(e.time) - m; if (g >= 0 && g <= S.cfg.lead) return say(d + e.id + e.time, g ? `${dur(g)}後：${e.title}` : `現在：${e.title}`) }
  const due = t.todos.filter(x => !x.done && x.due === d); if (due.length) say('todo' + d, '今天要完成：' + due.map(x => x.n).join('、'));
}

document.addEventListener('click', e => { const x = e.target.closest('[data-a]'); if (!x) return; const [n, ...a] = x.dataset.a.split('|'); A[n](...a) });
document.addEventListener('change', e => { const c = e.target.dataset?.c; if (c) { const [n, a] = c.split('|'); C[n](a, e.target) } });
document.addEventListener('input', e => { const k = e.target.dataset; if (k?.k) calc(); if (k?.i && !e.isComposing) { UI[k.i] = e.target.value; render() } });
document.addEventListener('compositionend', e => { const k = e.target.dataset?.i; if (k) { UI[k] = e.target.value; render() } });
document.addEventListener('submit', e => { const f = e.target.dataset.f, t = T();
  if (f === 'qi') { e.preventDefault(); const r = parseItem(new FormData(e.target).get('q')); if (r.bad) return toast(r.bad); commit(() => { t.items.push({id:uid(), date:UI.day, note:'', rain:'', travel:0, done:false, ...r.o}); UI.cat = '' }, '活動已加入') }
  if (f === 'qs') { e.preventDefault(); const r = parseSpend(new FormData(e.target).get('q'), phase(t) === 'on' ? tcur(t) : 'TWD'); if (!r) return toast('請寫出金額，例如：拉麵 1200'); commit(() => { t.spend.push({id:uid(), date:today(), who:t.people[0], share:[], ...r}) }, `已記下 ${r.n} ${money(r.amt, r.cur)}`) }
  if (e.target.dataset.f === 'wx') { e.preventDefault(); weather(new FormData(e.target).get('q').trim()) } });
addEventListener('hashchange', () => { render(); scrollTo(0, 0) });
// 另一個分頁改了資料就跟著更新，避免互相蓋掉
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { S = norm(JSON.parse(e.newValue)); undo = []; if (!$('#dlg').open) render() } catch {} } });
load(); render(); setInterval(tick, 20000); setInterval(beat, 1000); tick();

import { createModelScene } from './model3d.js';
// MyWardrobe — asosiy ilova (hash router, sahifalar)

/* ---------- holat ---------- */
const LS = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mw_' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('mw_' + k, JSON.stringify(v)); }
};
const store = {
  items: LS.get('items3', null) || structuredClone(DEMO_ITEMS),
  outfits: LS.get('outfits', []),
  looks: LS.get('looks', []),
  plan: LS.get('plan', {}),
  gender: LS.get('gender', 'male'),
  theme: LS.get('theme', 'dark'),
  studio: LS.get('studio3', null),
  body: LS.get('body', { f: { h: 165, w: 58 }, m: { h: 178, w: 74 } }),
  user: LS.get('user', null),
};
const save = (k) => LS.set(k === 'items' ? 'items3' : k, store[k]);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const nm = (it) => (typeof it.name === 'string' ? it.name : (it.name[LANG] || it.name.uz));
const colorName = (hex) => { const c = COLORS.find(c => c.hex === hex) || COLORS.find(c => c.hex === nearestColor(hex)); return c ? c.n[LANG] : hex; };
const byId = (id) => store.items.find(i => i.id === id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const thumb = (it) => it.photo ? `<img src="${it.photo}" alt="">` : svgOf(it);

function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200);
}
function modal(html, onMount) {
  const m = $('#modal'); $('#modalBox').innerHTML = html; m.hidden = false;
  const close = () => { m.hidden = true; };
  m.onclick = (e) => { if (e.target === m) close(); };
  onMount && onMount($('#modalBox'), close);
  return close;
}

/* ---------- AI kombinatsiya generatori ---------- */
const NEUTRAL = ['#f5f5f5', '#f8f8f8', '#15151d', '#111318', '#1f2230', '#222431', '#e8dcc4', '#cbb48f', '#9ca3af', '#4f7bb5', '#6b93c4', '#dbe7f5', '#3a2f2a', '#3b2a20', '#111827', '#111111', '#d9c3a5'];
const isNeutral = (hex) => NEUTRAL.includes(hex);
const OCC_STYLE = { uni: ['casual', 'street'], work: ['formal', 'casual'], date: ['formal', 'casual'], event: ['formal'], walk: ['casual', 'street'], sport: ['sport', 'street', 'casual'], daily: ['casual', 'street', 'sport'] };

function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function pick(arr, r) { return arr[Math.floor(r() * arr.length)]; }

function scoreOutfit(o, occ) {
  const ps = [o.top, o.pants, o.shoes, o.outer].filter(Boolean);
  let s = 78;
  s += ps.filter(p => isNeutral(p.color)).length * 4;
  const styles = OCC_STYLE[occ] || OCC_STYLE.daily;
  s += ps.filter(p => styles.includes(p.style)).length * 2;
  const colors = new Set(ps.map(p => p.color));
  if (colors.size < ps.length) s -= 3;
  s += (ps.reduce((a, p) => a + p.id * 7, 0) % 9) - 6;
  return Math.max(70, Math.min(98, s));
}

function generateOutfits({ occ = 'daily', season = 'all', color = 'all', gender = store.gender, count = 3, seed = 1 } = {}) {
  const r = rng(seed * 9973 + occ.length * 31 + season.length);
  const styles = OCC_STYLE[occ] || OCC_STYLE.daily;
  const okSeason = (i) => season === 'all' || i.season === 'all' || i.season === season;
  const pool = (slot) => store.items.filter(i => SLOT_OF[i.type] === slot && okSeason(i) && !(gender === 'male' && (i.g === 'f' || ['skirt', 'dress', 'heels'].includes(i.type))));
  const prefer = (list) => { const p = list.filter(i => styles.includes(i.style)); return p.length ? p : list; };
  const res = [], seen = new Set();
  for (let k = 0; k < count * 6 && res.length < count; k++) {
    let pants = pick(prefer(pool('pants')), r);
    let top = pants?.type === 'dress' ? null : pick(prefer(pool('top')), r);
    const shoes = pick(prefer(pool('shoes')), r);
    let outer = (season === 'winter' || season === 'autumn' || r() > 0.45) ? pick(prefer(pool('outer')), r) : null;
    if (season === 'summer') outer = null;
    if (!pants || !shoes) break;
    if (!top && pants.type !== 'dress') continue;
    const accs = store.items.filter(i => TYPE_CAT[i.type] === 'acc' && styles.includes(i.style));
    const o = { top, pants, shoes, outer, acc: accs.length && r() > 0.3 ? pick(accs, r) : null };
    if (color !== 'all' && ![top, pants, outer].some(p => p && p.color === color)) continue;
    const key = [top?.id, pants.id, shoes.id, outer?.id].join('-');
    if (seen.has(key)) continue; seen.add(key);
    o.score = scoreOutfit(o, occ); o.occ = occ;
    res.push(o);
  }
  return res.sort((a, b) => b.score - a.score);
}
const outfitIds = (o) => ({ acc: o.acc?.id ?? null, top: o.top?.id ?? null, pants: o.pants?.id ?? null, shoes: o.shoes?.id ?? null, outer: o.outer?.id ?? null, score: o.score, occ: o.occ });
const outfitFromIds = (o) => ({ acc: byId(o.acc), top: byId(o.top), pants: byId(o.pants), shoes: byId(o.shoes), outer: byId(o.outer), score: o.score, occ: o.occ });
function outfitPieces(o) { return [o.outer, o.top, o.pants, o.shoes, o.acc].filter(Boolean); }
function open3D(o) { const st = store.studio || {}; const g = st.gender || 'f'; const ids = outfitIds(o); st.gender = g; st[g] = { outer: ids.outer, top: ids.top, pants: ids.pants, shoes: ids.shoes, acc: ids.acc }; store.studio = st; LS.set('studio3', st); location.hash = '#/studio'; }

/* ---------- sahifalar ---------- */
let cleanup = null;
const pages = {};

pages.home = (q, params) => {
  const w4 = [1, 2, 7, 8].map(byId).filter(Boolean);
  const looks = ['look1', 'look2', 'look3'];
  const whyTabs = [
    { k: 1, ic: '⬡', img: 'assets/img/avatar-hero.jpg', r: 'studio' },
    { k: 2, ic: '✦', img: 'assets/img/robot.jpg', r: 'stylist' },
    { k: 3, ic: '🛒', img: 'assets/img/jacket-bomber.jpg', r: 'shopping' },
    { k: 4, ic: '📊', img: 'assets/img/look2.jpg', r: 'stats' },
  ];
  app.innerHTML = `
  <section class="lp-hero">
    <div class="lp-left">
      <span class="hero-tag"><span class="spark">✦</span> ${t('home.tag')}</span>
      <h1>${t('home.h1a')}<span class="grad-text">${t('home.h1b')}</span></h1>
      <p>${t('home.sub')}</p>
      <div class="cta">
        <a class="btn btn-primary btn-xl" href="#/wardrobe">${t('home.start')} <span>→</span></a>
        <a class="btn btn-outline btn-xl" href="#/studio"><span class="play">▶</span> ${t('home.demo')}</a>
      </div>
      <div class="beta-row">
        <div class="faces">${looks.map(l => `<img src="assets/img/${l}.jpg" alt="">`).join('')}<img src="assets/img/tryon-orig.jpg" alt=""></div>
        <div class="laurel">❦</div>
        <div><b>${t('home.betaBig')}</b><small>${t('home.betaSmall')}</small></div>
        <div class="laurel r">❦</div>
      </div>
    </div>
    <div class="lp-scene">
      <div class="tool-rail">
        ${[['👔', 'outer', 1], ['👕', 'tops'], ['👖', 'pants'], ['👟', 'shoes'], ['👓', 'acc'], ['⌚', 'acc']].map(([ic, c, on]) => `<a href="#/wardrobe" class="${on ? 'on' : ''}" title="${t('cat.' + c)}">${ic}</a>`).join('')}
      </div>
      <div class="glass wardrobe-card">
        <b>${t('home.myWardrobe')}</b>
        <div class="w-grid">${w4.map(i => `<a href="#/wardrobe"><img src="${i.photo}" alt="${esc(nm(i))}"></a>`).join('')}</div>
        <a class="add-tile" href="#/wardrobe"><span>＋</span>${t('home.addItem')}</a>
      </div>
      <div class="model-wrap"><img class="model" src="assets/img/avatar-hero.jpg" alt="MyWardrobe model"></div>
      <div class="glass combos-card">
        <b><span class="spark">✦</span> ${t('home.combos')}</b>
        <div class="c-row"><button class="nav-arrow" id="cPrev">‹</button>
          <div class="c-looks" id="cLooks">${looks.map((l, i) => `<img src="assets/img/${l}.jpg" class="${i === 0 ? 'on' : ''}" alt="">`).join('')}</div>
          <button class="nav-arrow" id="cNext">›</button></div>
      </div>
      <a class="glass v3d-card" href="#/studio"><span class="cube">⬡</span><span><b>${t('home.v3d')}</b><small>${t('home.v3ds')}</small></span><span class="chev">›</span></a>
    </div>
  </section>
  <section class="lp-strip glass" id="features">
    ${[['⌂', 1], ['⬡', 2], ['✦', 3], ['☁', 4], ['▦', 5]].map(([ic, n]) => `<div class="feature"><span class="ic">${ic}</span><div><b>${t('f.' + n)}</b><small>${t('f.' + n + 's')}</small></div></div>`).join('')}
  </section>
  <section class="lp-light">
    <div class="lp-light-head">
      <h2>${t('why.title')} <span class="grad-text">MyWardrobe?</span></h2>
      <div class="pill-tabs" id="whyTabs">${whyTabs.map((w, i) => `<button class="${i === 0 ? 'on' : ''}" data-i="${i}">${w.ic} ${t('why.t' + w.k)}</button>`).join('')}</div>
    </div>
    <div class="why-show" id="whyShow"></div>
    <h2 id="how">${t('how.title')}</h2>
    <div class="steps">${[1, 2, 3, 4].map(n => `<div class="lcard"><b>${t('how.' + n)}</b><p>${t('how.' + n + 's')}</p></div>`).join('')}</div>
    <h2 id="pricing">${t('pr.title')}</h2>
    <div class="pricing">
      <div class="lcard price on"><span class="beta-pill">${t('beta')}</span><h3>${t('pr.free')}</h3><div class="amount">0 so‘m<small>${t('pr.month')}</small></div><p>${t('pr.freeS')}</p>
        <ul>${[1, 2, 3, 4].map(n => `<li>${t('pr.f' + n)}</li>`).join('')}</ul><a class="btn btn-primary" href="#/wardrobe">${t('home.start')} →</a></div>
      <div class="lcard price"><span class="beta-pill soon">${t('pr.soon')}</span><h3>${t('pr.pro')}</h3><div class="amount">—</div><p>${t('pr.proS')}</p>
        <ul>${[1, 2, 3].map(n => `<li>${t('pr.p' + n)}</li>`).join('')}</ul></div>
    </div>
    <div class="slogan">${t('slogan')}</div>
  </section>`;
  const showWhy = (i) => {
    const w = whyTabs[i];
    $('#whyShow').innerHTML = `<div class="why-img"><img src="${w.img}" alt=""></div><div><span class="ic-big">${w.ic}</span><h3>${t('why.' + w.k)}</h3><p>${t('why.' + w.k + 's')}</p><a class="btn btn-primary" href="#/${w.r}">${t('why.open')} →</a></div>`;
    $$('#whyTabs button').forEach((b, j) => b.classList.toggle('on', j === i));
  };
  showWhy(0);
  $('#whyTabs').onclick = (e) => { const b = e.target.closest('button'); if (b) showWhy(+b.dataset.i); };
  let ci = 0; const imgs = $$('#cLooks img');
  const setC = (k) => { ci = (k + imgs.length) % imgs.length; imgs.forEach((im, j) => im.classList.toggle('on', j === ci)); $('.model').src = ci === 0 ? 'assets/img/avatar-hero.jpg' : imgs[ci].src; };
  $('#cPrev').onclick = () => setC(ci - 1); $('#cNext').onclick = () => setC(ci + 1);
  imgs.forEach((im, j) => im.onclick = () => setC(j));
  if (params?.s) setTimeout(() => document.getElementById(params.s)?.scrollIntoView({ behavior: 'smooth' }), 50);
};

pages.wardrobe = (q = '') => {
  let cat = 'all', query = q;
  const cats = ['all', ...['tops', 'shirts', 'pants', 'outer', 'shoes', 'dress', 'acc'].filter(c => store.items.some(i => TYPE_CAT[i.type] === c))];
  app.innerHTML = `
  <div class="page-head">
    <div><h1>${t('w.title')}</h1><p id="wTotal"></p></div>
    <div class="row"><input class="inp" id="wSearch" placeholder="${t('searchPh')}" value="${esc(query)}"><button class="btn btn-primary" id="addBtn">＋ ${t('w.add')}</button></div>
  </div>
  <div class="tabs" id="catTabs" style="margin-bottom:18px">${cats.map(c => `<button class="tab ${c === 'all' ? 'on' : ''}" data-c="${c}">${c === 'all' ? t('w.all') : t('cat.' + c)}</button>`).join('')}</div>
  <div class="cloth-grid" id="grid"></div>`;
  const draw = () => {
    const list = store.items.filter(i => (cat === 'all' || TYPE_CAT[i.type] === cat) && (!query || nm(i).toLowerCase().includes(query.toLowerCase())));
    $('#wTotal').textContent = t('w.total', { n: store.items.length });
    $('#grid').innerHTML = list.length ? list.map(i => `
      <div class="cloth" data-id="${i.id}">
        <button class="fav ${i.fav ? 'on' : ''}" data-fav="${i.id}">${i.fav ? '♥' : '♡'}</button>
        <button class="del" data-del="${i.id}" title="✕">✕</button>
        <div class="pic">${thumb(i)}</div>
        <b>${esc(nm(i))}</b>
        <small><span class="dot" style="background:${i.color}"></span>${colorName(i.color)} · ${t('s.' + i.season)}</small>
      </div>`).join('') : `<p class="muted">${t('w.empty')}</p>`;
  };
  draw();
  $('#catTabs').onclick = (e) => { const b = e.target.closest('.tab'); if (!b) return; cat = b.dataset.c; $$('.tab', $('#catTabs')).forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $('#wSearch').oninput = (e) => { query = e.target.value; draw(); };
  $('#grid').onclick = (e) => {
    const f = e.target.closest('[data-fav]'), d = e.target.closest('[data-del]');
    if (f) { const it = byId(+f.dataset.fav); it.fav = !it.fav; save('items'); draw(); }
    else if (d) { store.items = store.items.filter(i => i.id !== +d.dataset.del); save('items'); toast(t('deleted')); draw(); }
  };
  $('#addBtn').onclick = () => addItemModal(draw);
};

function addItemModal(after) {
  const types = Object.keys(TYPE_CAT);
  modal(`<h3>${t('add.title')}</h3>
    <label>${t('add.photo')}</label><input type="file" accept="image/*" id="fPhoto" class="inp" style="padding-top:6px">
    <p class="muted" id="aiNote" style="font-size:12.5px;margin-top:6px"></p>
    <label>${t('add.name')}</label><input class="inp" id="fName" required>
    <label>${t('add.cat')}</label><select class="sel" id="fType">${types.map(ty => `<option value="${ty}">${t('cat.' + TYPE_CAT[ty])} — ${ty}</option>`).join('')}</select>
    <label>${t('add.color')}</label><div class="swatches" id="fColors">${COLORS.map((c, i) => `<button type="button" class="swatch ${i === 0 ? 'on' : ''}" data-hex="${c.hex}" style="background:${c.hex}" title="${c.n[LANG]}"></button>`).join('')}</div>
    <div class="row" style="gap:12px">
      <div style="flex:1"><label>${t('add.season')}</label><select class="sel" id="fSeason">${['all', 'summer', 'winter', 'spring', 'autumn'].map(s => `<option value="${s}">${t('s.' + s)}</option>`).join('')}</select></div>
      <div style="flex:1"><label>${t('add.style')}</label><select class="sel" id="fStyle">${['casual', 'formal', 'sport', 'street'].map(s => `<option value="${s}">${t('st.' + s)}</option>`).join('')}</select></div>
    </div>
    <div class="actions"><button class="btn btn-ghost" id="mCancel">${t('cancel')}</button><button class="btn btn-primary" id="mSave">${t('save')}</button></div>`,
  (box, close) => {
    let color = COLORS[0].hex, photo = null;
    $('#fColors', box).onclick = (e) => { const s = e.target.closest('.swatch'); if (!s) return; color = s.dataset.hex; $$('.swatch', box).forEach(x => x.classList.toggle('on', x === s)); };
    $('#fPhoto', box).onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      photo = await shrinkImage(file, 400);
      // "AI" tahlil: o'rtacha rangni topib, eng yaqin palitra rangini tanlaymiz
      const hex = await dominantColor(photo); const near = nearestColor(hex);
      color = near; $$('.swatch', box).forEach(x => x.classList.toggle('on', x.dataset.hex === near));
      $('#aiNote', box).textContent = '✦ ' + t('add.ai') + ' — ' + colorName(near);
      if (!$('#fName', box).value) $('#fName', box).value = file.name.replace(/\.[^.]+$/, '').slice(0, 30);
    };
    $('#mCancel', box).onclick = close;
    $('#mSave', box).onclick = () => {
      const name = $('#fName', box).value.trim(); if (!name) { $('#fName', box).focus(); return; }
      const id = Math.max(0, ...store.items.map(i => i.id)) + 1;
      store.items.unshift({ id, type: $('#fType', box).value, color, name, season: $('#fSeason', box).value, style: $('#fStyle', box).value, wears: 0, photo });
      try { save('items'); } catch { photo = null; store.items[0].photo = null; save('items'); }
      close(); toast(t('added')); after && after();
    };
  });
}

function shrinkImage(file, max) {
  return new Promise((res) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.8));
    };
    img.src = url;
  });
}
function dominantColor(src) {
  return new Promise((res) => {
    const img = new Image(); img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d');
      x.drawImage(img, 0, 0, 40, 40); const d = x.getImageData(10, 10, 20, 20).data; let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      res('#' + [r, g, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''));
    }; img.src = src;
  });
}
function nearestColor(hex) {
  const p = (h) => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const a = p(hex);
  return COLORS.map(c => ({ c, d: p(c.hex).reduce((s, v, i) => s + (v - a[i]) ** 2, 0) })).sort((x, y) => x.d - y.d)[0].c.hex;
}

pages.stylist = () => {
  app.innerHTML = `
  <div class="page-head"><div><h1><span class="spark">✦</span> ${t('ai.title')}</h1><p>${t('ai.sub')}</p></div></div>
  <div class="chat-wrap">
    <div class="card bot"><div><img class="robot" src="assets/img/robot.jpg" alt="AI"><h3 style="margin-top:12px">${t('ai.botName')}</h3><p class="muted" style="font-size:13px;margin-top:4px">${t('ai.botSub')}</p></div></div>
    <div class="card chat">
      <div class="msgs" id="msgs"></div>
      <div class="chips" id="chips">${[1, 2, 3, 4, 5].map(n => `<button class="chip" data-q="${n}">${t('ai.q' + n)}</button>`).join('')}</div>
      <form class="chat-in" id="chatForm"><input id="chatIn" placeholder="${t('ai.ph')}" autocomplete="off"><button class="btn btn-primary">${t('ai.send')} ➤</button></form>
    </div>
  </div>`;
  const msgs = $('#msgs');
  let seed = 1;
  const add = (who, html) => { const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const outfitHtml = (o) => `<div class="mini-outfit">${outfitPieces(o).map(p => `<div title="${esc(nm(p))}">${thumb(p)}</div>`).join('')}</div>
     <div style="margin-top:8px;font-size:13px">${outfitPieces(o).map(p => esc(nm(p))).join(' + ')} · <b>${t('o.match', { n: o.score })}</b></div>
     <button class="btn btn-sm btn-ghost" style="margin-top:8px" data-o='${JSON.stringify(outfitIds(o))}'>⬡ ${t('ai.open3d')}</button>`;
  msgs.onclick = (e) => { const b = e.target.closest('[data-o]'); if (b) open3D(outfitFromIds(JSON.parse(b.dataset.o))); };
  add('ai', esc(t('ai.hello')).replace(/\n/g, '<br>'));
  const month = new Date().getMonth();
  const season = [11, 0, 1].includes(month) ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn';
  function answer(text, n) {
    const q = (text || '').toLowerCase();
    let kind = n || (/(rang|color|цвет)/.test(q) ? 4 : /(univer|универ|o‘qish|study)/.test(q) ? 2 : /(mavsum|season|сезон|qish|winter|зим)/.test(q) ? 3 : /(uchrash|date|свидан)/.test(q) ? 5 : /(bugun|today|сегодня)/.test(q) ? 1 : 0);
    const typing = add('ai', '<span class="muted">…</span>');
    setTimeout(() => {
      seed++;
      if (kind === 4) { typing.innerHTML = esc(t('ai.colors')).replace(/\n/g, '<br>'); return; }
      const occ = { 1: 'daily', 2: 'uni', 3: 'daily', 5: 'date', 0: 'daily' }[kind];
      const o = generateOutfits({ occ, season: kind === 3 || kind === 1 ? season : 'all', seed, count: 1 })[0] || generateOutfits({ seed, count: 1 })[0];
      const head = kind === 1 ? t('ai.today', { t: 6, w: t('w.cloudy') }) : kind === 2 ? t('ai.uni') : kind === 3 ? t('ai.season', { s: t('s.' + season).toLowerCase() }) : kind === 5 ? t('ai.date') : t('ai.default');
      typing.innerHTML = esc(head) + (o ? outfitHtml(o) : '');
      msgs.scrollTop = msgs.scrollHeight;
    }, 650);
  }
  $('#chips').onclick = (e) => { const c = e.target.closest('.chip'); if (!c) return; add('me', esc(c.textContent)); answer('', +c.dataset.q); };
  $('#chatForm').onsubmit = (e) => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (!v) return; $('#chatIn').value = ''; add('me', esc(v)); answer(v); };
};

pages.outfits = () => {
  let tab = 'ai', occ = 'uni', season = 'all', color = 'all', seed = 1;
  app.innerHTML = `
  <div class="page-head"><div><h1>${t('o.title')}</h1></div><button class="btn btn-primary" id="genBtn">✦ ${t('o.gen')}</button></div>
  <div class="tabs" id="oTabs" style="margin-bottom:16px">
    <button class="tab on" data-t="ai">${t('o.tab1')}</button><button class="tab" data-t="mine">${t('o.tab2')}</button><button class="tab" data-t="fav">${t('o.tab3')}</button>
  </div>
  <div class="row" id="filters" style="margin-bottom:18px">
    <label class="muted">${t('o.occ')}:</label><select class="sel" id="fOcc">${Object.keys(OCC_STYLE).map(o => `<option value="${o}" ${o === occ ? 'selected' : ''}>${t('occ.' + o)}</option>`).join('')}</select>
    <label class="muted">${t('o.season')}:</label><select class="sel" id="fSea">${['all', 'winter', 'spring', 'summer', 'autumn'].map(s => `<option value="${s}">${t('s.' + s)}</option>`).join('')}</select>
    <label class="muted">${t('o.color')}:</label><select class="sel" id="fCol"><option value="all">${t('w.all')}</option>${COLORS.map(c => `<option value="${c.hex}">${c.n[LANG]}</option>`).join('')}</select>
  </div>
  <div class="outfit-grid" id="oGrid"></div>`;
  const card = (o, i, savedIdx) => `
    <div class="card outfit ${i === 0 && tab === 'ai' ? 'best' : ''}">
      ${savedIdx != null ? `<button class="fav ${store.outfits[savedIdx].fav ? 'on' : ''}" data-favo="${savedIdx}">${store.outfits[savedIdx].fav ? '♥' : '♡'}</button>` : ''}
      <div class="pieces">${outfitPieces(o).slice(0, 4).map(p => `<div title="${esc(nm(p))}">${thumb(p)}</div>`).join('')}</div>
      <span class="score">✓ ${t('o.match', { n: o.score })}</span>
      <h4>${outfitPieces(o).map(p => esc(nm(p))).join(' + ')}</h4>
      <div class="row">
        <button class="btn btn-sm btn-primary" data-3d='${JSON.stringify(outfitIds(o))}'>⬡ ${t('o.view3d')}</button>
        ${savedIdx == null ? `<button class="btn btn-sm btn-ghost" data-save='${JSON.stringify(outfitIds(o))}'>♡ ${t('o.save')}</button>` : ''}
      </div>
    </div>`;
  const draw = () => {
    $('#filters').style.display = tab === 'ai' ? '' : 'none';
    let html;
    if (tab === 'ai') {
      const list = generateOutfits({ occ, season, color, seed, count: 3 });
      html = list.map((o, i) => card(o, i)).join('') || `<p class="muted">${t('w.empty')}</p>`;
    } else {
      const list = store.outfits.map((o, i) => ({ o: outfitFromIds(o), i })).filter(x => tab === 'mine' || store.outfits[x.i].fav).filter(x => x.o.pants && x.o.shoes);
      html = list.map(x => card(x.o, 1, x.i)).join('') || `<p class="muted">${t('o.none')}</p>`;
    }
    $('#oGrid').innerHTML = html;
  };
  draw();
  $('#oTabs').onclick = (e) => { const b = e.target.closest('.tab'); if (!b) return; tab = b.dataset.t; $$('.tab', $('#oTabs')).forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $('#fOcc').onchange = (e) => { occ = e.target.value; draw(); };
  $('#fSea').onchange = (e) => { season = e.target.value; draw(); };
  $('#fCol').onchange = (e) => { color = e.target.value; draw(); };
  $('#genBtn').onclick = () => { tab = 'ai'; $$('.tab', $('#oTabs')).forEach(x => x.classList.toggle('on', x.dataset.t === 'ai')); seed++; draw(); };
  $('#oGrid').onclick = (e) => {
    const a = e.target.closest('[data-3d]'), s = e.target.closest('[data-save]'), f = e.target.closest('[data-favo]');
    if (a) open3D(outfitFromIds(JSON.parse(a.dataset['3d'])));
    if (s) { store.outfits.push({ ...JSON.parse(s.dataset.save), fav: false }); save('outfits'); toast(t('o.saved')); s.disabled = true; s.textContent = '✓'; }
    if (f) { const o = store.outfits[+f.dataset.favo]; o.fav = !o.fav; save('outfits'); draw(); }
  };
};

pages.studio = () => {
  const VIEWS = { f: ['female-model', 'fview1', 'fview2', 'fview3'], m: ['avatar-hero', 'look1', 'look2', 'look3'] };
  const DEF = { f: { outer: 11, top: 19, pants: 20, shoes: 21, acc: 22 }, m: { outer: null, top: 3, pants: 5, shoes: 8, acc: null } };
  const st = store.studio || {};
  let g = st.gender || 'f', view = 0, zoom = 1, timer = null, tab = 'clothes', cat = 'top', bg = st.bg || 'purple';
  const sel = { f: { ...DEF.f, ...(st.f || {}) }, m: { ...DEF.m, ...(st.m || {}) } };
  const CATS = [
    ['top', '👕', 'sc.top', i => SLOT_OF[i.type] === 'top' && i.type !== 'shirt'],
    ['shirt', '👔', 'sc.shirt', i => i.type === 'shirt'],
    ['pants', '👖', 'sc.pants', i => SLOT_OF[i.type] === 'pants'],
    ['outer', '🧥', 'sc.outer', i => SLOT_OF[i.type] === 'outer'],
    ['shoes', '👟', 'sc.shoes', i => SLOT_OF[i.type] === 'shoes'],
    ['acc', '👜', 'sc.acc', i => TYPE_CAT[i.type] === 'acc']
  ];
  const slotOfItem = (i) => i.type === 'shirt' ? 'top' : (SLOT_OF[i.type] || 'acc');
  const fits = (i) => !(g === 'm' && i.g === 'f');
  app.innerHTML = `
  <div class="st3 bg-${bg}" id="st3">
    <aside class="st-side">
      <a class="st-back" href="#/"><span>←</span><b>3D Studio</b></a>
      <nav class="st-menu">
        <button data-m="look">👤 ${t('sm.model')}</button>
        <button data-m="clothes">👕 ${t('sm.clothes')}</button>
        <a href="#/outfits">❖ ${t('nav.outfits')}</a>
        <button data-m="acc">👜 ${t('sm.acc')}</button>
        <button data-m="look">⚙ ${t('sm.bg')}</button>
      </nav>
      <div class="glass score-card"><b>${t('sm.score')}</b><div id="scoreBox"></div></div>
    </aside>
    <section class="st-stage" id="stStage">
      <div class="gender-pill"><button data-g="f">♀ ${t('3d.female')}</button><button data-g="m">♂ ${t('3d.male')}</button></div>
      <div class="mode-pill"><button data-mode="3d" class="on">⬡ 3D</button><button data-mode="photo">📷 ${t('3d.photo')}</button></div>
      <div class="body-chip" id="bodyChip"></div>
      <div class="st-3d" id="st3d"><div class="loader">${t('3d.loading')}</div></div>
      <div class="st-model" id="stPhoto" hidden><img id="stImg" alt="model"></div>
      <p class="drag-hint">🖐 ${t('sm.drag')}</p>
      <div class="st-rail glass">
        <button data-a="spin" title="360°" class="on">⟳<small>360°</small></button>
        <button data-a="zin">＋</button><button data-a="zout">−</button>
        <button data-a="center">✥</button>
        <button data-a="play">▶</button>
      </div>
      <button class="st-arrow l" data-a="prev">‹</button><button class="st-arrow r" data-a="next">›</button>
      <div class="st-views" id="stViews"></div>
    </section>
    <section class="st-right">
      <div class="glass st-tabs"><button data-t="clothes">👕 ${t('sm.tabClothes')}</button><button data-t="acc">👜 ${t('sm.acc')}</button><button data-t="look">☰ ${t('sm.tabLook')}</button></div>
      <div id="stPanel"></div>
      <div class="glass st-combo"><b>${t('sm.selected')}</b><div class="combo-row" id="comboRow"></div></div>
      <button class="btn btn-primary st-save" id="stSave">💾 ${t('sm.save')}</button>
    </section>
  </div>`;
  document.body.classList.add('studio-mode');
  cleanup = () => { clearInterval(timer); if (sc3) sc3.dispose(); document.body.classList.remove('studio-mode'); };
  const persist = () => { store.studio = { gender: g, f: sel.f, m: sel.m, bg }; LS.set('studio3', store.studio); };
  const cur = () => sel[g];
  const curItems = () => ({ outer: byId(cur().outer), top: byId(cur().top), pants: byId(cur().pants), shoes: byId(cur().shoes), acc: byId(cur().acc) });
  let mode = '3d';
  const VIEW3D = ['front', 'side', 'back'];
  const drawStage = () => {
    $$('.gender-pill [data-g]').forEach(b => b.classList.toggle('on', b.dataset.g === g));
    $$('.mode-pill [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
    $('#st3d').hidden = mode !== '3d'; $('#stPhoto').hidden = mode !== 'photo'; $('.drag-hint').hidden = mode !== '3d';
    const img = $('#stImg'); img.src = `assets/img/${VIEWS[g][view]}.jpg`; img.style.transform = `scale(${zoom})`; img.classList.toggle('soft', g === 'm');
    const bd = store.body[g]; const bmi = bd.w / Math.pow(bd.h / 100, 2);
    $('#bodyChip').innerHTML = `📏 ${bd.h} ${t('u.cm')} · ⚖ ${bd.w} ${t('u.kg')} · ${t(bmi < 18.5 ? 'bt.slim' : bmi < 25 ? 'bt.normal' : bmi < 30 ? 'bt.full' : 'bt.plus')}`;
    $('#stViews').innerHTML = mode === '3d'
      ? VIEW3D.map(v => `<button class="v3" data-v3="${v}">${t('3d.' + v)}</button>`).join('')
      : VIEWS[g].slice(1).map((v, i) => `<button class="${view === i + 1 ? 'on' : ''}" data-v="${i + 1}"><img src="assets/img/${v}.jpg" alt=""></button>`).join('');
  };
  const outfitColors = () => { const o = curItems(); return { outer: o.outer, top: o.top, pants: o.pants, shoes: o.shoes }; };
  const hideLoader = () => { const l = $('#st3d .loader'); if (l) l.style.display = 'none'; };
  const showLoader = (txt) => { let l = $('#st3d .loader'); if (!l) { $('#st3d').insertAdjacentHTML('beforeend', '<div class="loader"></div>'); l = $('#st3d .loader'); } l.textContent = txt; l.style.display = ''; };
  let sc3 = null;
  try {
    sc3 = createModelScene($('#st3d'), { gender: g, height: store.body[g].h, weight: store.body[g].w, outfit: {} });
    sc3.setRotate(true);
    sc3.ready.then(() => { hideLoader(); sc3.setOutfit(outfitColors()); }).catch(() => showLoader('3D model yuklanmadi'));
  } catch (e) { mode = 'photo'; }
  const drawScore = () => {
    const o = curItems(); const sc = scoreOutfit(o, 'daily');
    const R = 30, C = 2 * Math.PI * R;
    $('#scoreBox').innerHTML = `<div class="score-ring"><svg viewBox="0 0 80 80"><defs><linearGradient id="sg"><stop offset="0" stop-color="#c084fc"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><circle cx="40" cy="40" r="${R}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/><circle cx="40" cy="40" r="${R}" fill="none" stroke="url(#sg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C * sc / 100} ${C}" transform="rotate(-90 40 40)"/></svg><span>${sc}%</span></div>
      <ul class="score-list">${['sm.c1', 'sm.c2', 'sm.c3', 'sm.c4'].map(k => `<li>${t(k)}</li>`).join('')}</ul>`;
  };
  const drawPanel = () => {
    $$('.st-tabs [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    $$('.st-menu [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === tab));
    const p = $('#stPanel');
    if (tab === 'look') {
      const bd = store.body[g];
      p.innerHTML = `<div class="glass panel"><b>${t('sm.gender')}</b><div class="tabs" style="margin:10px 0 16px"><button class="tab ${g === 'f' ? 'on' : ''}" data-g="f">♀ ${t('3d.female')}</button><button class="tab ${g === 'm' ? 'on' : ''}" data-g="m">♂ ${t('3d.male')}</button></div>
        <b>${t('sm.body')}</b><p class="muted" style="font-size:13px;margin:4px 0 10px">${t('sm.bodyNote')}</p>
        <label class="rng">${t('sm.height')}: <b id="hVal">${bd.h}</b> ${t('u.cm')}<input type="range" id="hIn" min="140" max="210" value="${bd.h}"></label>
        <label class="rng">${t('sm.weight')}: <b id="wVal">${bd.w}</b> ${t('u.kg')}<input type="range" id="wIn" min="38" max="150" value="${bd.w}"></label>
        <b style="display:block;margin-top:16px">${t('sm.bgTitle')}</b><div class="bg-opts">${['purple', 'night', 'light'].map(b => `<button class="bg-opt bg-${b} ${bg === b ? 'on' : ''}" data-bg="${b}"></button>`).join('')}</div></div>`;
      const upd = () => { const h = +$('#hIn').value, w = +$('#wIn').value; $('#hVal').textContent = h; $('#wVal').textContent = w; store.body[g] = { h, w }; save('body'); if (store.user) { const us = LS.get('users', {}); const me = us[store.user.email]; if (me && (me.gender || 'f') === g) { me.h = h; me.w = w; LS.set('users', us); } } if (sc3) sc3.setBody(h, w); drawStage(); };
      $('#hIn').oninput = upd; $('#wIn').oninput = upd;
      return;
    }
    const cats = tab === 'acc' ? CATS.filter(c => c[0] === 'acc') : CATS.filter(c => c[0] !== 'acc');
    if (!cats.find(c => c[0] === cat)) cat = cats[0][0];
    const fn = cats.find(c => c[0] === cat)[3];
    const items = store.items.filter(i => fn(i) && fits(i));
    const chosen = Object.values(cur());
    p.innerHTML = `${cats.length > 1 ? `<div class="cat-chips">${cats.map(([k, ic, lab]) => `<button class="${k === cat ? 'on' : ''}" data-c="${k}"><span>${ic}</span>${t(lab)}</button>`).join('')}</div>` : ''}
      <div class="st-grid">${items.map(i => `<button class="${chosen.includes(i.id) ? 'on' : ''}" data-id="${i.id}" title="${esc(nm(i))}">${thumb(i)}${chosen.includes(i.id) ? '<em>✓</em>' : ''}</button>`).join('') || `<p class="muted">${t('w.empty')}</p>`}</div>`;
  };
  const drawCombo = () => {
    const o = curItems();
    $('#comboRow').innerHTML = ['outer', 'top', 'pants', 'shoes', 'acc'].map(s => o[s] ? `<button data-slot="${s}" title="${esc(nm(o[s]))}">${thumb(o[s])}</button>` : `<span class="empty" data-slot="${s}">＋</span>`).join('');
  };
  const all = () => { drawStage(); drawScore(); drawPanel(); drawCombo(); };
  all();
  const setView = (v) => { view = (v + VIEWS[g].length) % VIEWS[g].length; drawStage(); };
  const setG = (x) => {
    g = x; view = 0; zoom = 1; persist(); all();
    if (sc3) { showLoader(t('3d.loading')); Promise.resolve(sc3.setGender(g)).then(() => { hideLoader(); sc3.setBody(store.body[g].h, store.body[g].w); sc3.setOutfit(outfitColors()); }); }
  };
  const refresh = () => { persist(); drawPanel(); drawCombo(); drawScore(); if (sc3) sc3.setOutfit(outfitColors()); };
  $('#st3').onclick = (e) => {
    const b = e.target.closest('button,a,.empty'); if (!b) return;
    const d = b.dataset;
    if (d.g) setG(d.g);
    else if (d.mode) { mode = d.mode; drawStage(); }
    else if (d.v3) { if (sc3) sc3.view(d.v3); $('[data-a=spin]').classList.remove('on'); }
    else if (d.t) { tab = d.t; drawPanel(); }
    else if (d.m) { tab = d.m; drawPanel(); }
    else if (d.c) { cat = d.c; drawPanel(); }
    else if (d.v) setView(+d.v);
    else if (d.bg) { bg = d.bg; $('#st3').className = 'st3 bg-' + bg; persist(); drawPanel(); }
    else if (d.id) {
      const it = byId(+d.id); const s = slotOfItem(it);
      cur()[s] = cur()[s] === it.id && (s === 'outer' || s === 'acc') ? null : it.id;
      refresh();
    } else if (d.slot) {
      tab = d.slot === 'acc' ? 'acc' : 'clothes'; cat = d.slot; drawPanel();
    } else if (d.a) {
      const a = d.a;
      if (mode === '3d' && sc3) {
        if (a === 'prev') sc3.rotateBy(-Math.PI / 4);
        if (a === 'next') sc3.rotateBy(Math.PI / 4);
        if (a === 'spin' || a === 'play') { sc3.setRotate(!sc3.rotating); $('[data-a=spin]').classList.toggle('on', sc3.rotating); $('[data-a=play]').textContent = sc3.rotating ? '❚❚' : '▶'; }
        if (a === 'zin') sc3.zoom(0.85);
        if (a === 'zout') sc3.zoom(1.18);
        if (a === 'center') sc3.reset();
        return;
      }
      if (a === 'prev') setView(view - 1);
      if (a === 'next' || a === 'spin') setView(view + 1);
      if (a === 'zin') { zoom = Math.min(1.8, zoom + 0.2); drawStage(); }
      if (a === 'zout') { zoom = Math.max(0.7, zoom - 0.2); drawStage(); }
      if (a === 'center') { zoom = 1; view = 0; drawStage(); }
      if (a === 'play') {
        if (timer) { clearInterval(timer); timer = null; b.textContent = '▶'; }
        else { timer = setInterval(() => setView(view + 1), 1200); b.textContent = '❚❚'; }
      }
    }
  };
  $('#stSave').onclick = () => { const o = curItems(); store.outfits.push({ ...outfitIds({ ...o, score: scoreOutfit(o, 'daily'), occ: 'daily' }), fav: true }); save('outfits'); toast(t('o.saved')); };
};

pages.tryon = () => {
  const tops = store.items.filter(i => ['top', 'outer'].includes(SLOT_OF[i.type]));
  let sel = byId(3) || tops[0], photo = 'assets/img/tryon-orig.jpg', demo = true;
  app.innerHTML = `
  <div class="page-head"><div><h1><span class="spark">✦</span> ${t('t.title')}</h1><p>${t('t.sub')}</p></div></div>
  <div class="tryon">
    <label class="upload glass"><input type="file" accept="image/*" id="tFile" hidden>
      <div><div class="ic">🖼</div><b>${t('t.upload')}</b><p class="muted">${t('t.fmt')}</p><span class="btn btn-primary" style="margin-top:14px">${t('t.btn')}</span>
      <p><button type="button" class="btn btn-sm btn-ghost" id="demoBtn" style="margin-top:10px">${t('t.demo')}</button></p></div></label>
    <div class="arrow">→</div>
    <div class="ph" id="orig"></div>
    <div class="ph" id="res"></div>
  </div>
  <div class="glass panel" style="margin-top:18px">
    <b>${t('t.pick')}</b>
    <div class="row" style="margin:12px 0" id="tPick">${tops.map(i => `<button class="slot pick" data-id="${i.id}"><div class="thumb">${thumb(i)}</div></button>`).join('')}</div>
    <p class="muted" style="font-size:12.5px">${t('t.note')}</p>
  </div>`;
  const render = () => {
    $('#orig').innerHTML = `<img src="${photo}" alt=""><span class="cap">${t('t.orig')}</span>`;
    $$('#tPick .pick').forEach(b => b.classList.toggle('on', +b.dataset.id === sel.id));
    const real = demo && sel.id === 3;
    $('#res').innerHTML = real
      ? `<img src="assets/img/tryon-result.jpg" alt=""><span class="cap">${t('t.result')}</span>`
      : `<img src="${photo}" alt="" class="dim"><div class="try-badge">${thumb(sel)}<b>${esc(nm(sel))}</b><small>${t('t.processing')}</small></div><span class="cap">${t('t.result')}</span>`;
  };
  $('#tFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; photo = await shrinkImage(f, 900); demo = false; render(); };
  $('#demoBtn').onclick = (e) => { e.preventDefault(); photo = 'assets/img/tryon-orig.jpg'; demo = true; render(); };
  $('#tPick').onclick = (e) => { const b = e.target.closest('[data-id]'); if (!b) return; sel = byId(+b.dataset.id); render(); };
  render();
};

pages.settings = () => {
  app.innerHTML = `
  <div class="page-head"><div><h1>⚙ ${t('set.title')}</h1></div></div>
  <div class="settings">
    <div class="glass panel profile-card">${store.user ? (() => { const u = LS.get('users', {})[store.user.email] || {}; return `<div class="row"><span class="avatar-big">${esc(store.user.name.slice(0, 1).toUpperCase())}</span><div><b>${esc(store.user.name)}</b><p class="muted" style="font-size:13px">${esc(store.user.email)}</p></div></div>
      <p class="muted" style="margin:12px 0;font-size:13.5px">${u.gender === 'm' ? '♂ ' + t('3d.male') : '♀ ' + t('3d.female')} · 📏 ${u.h || '—'} ${t('u.cm')} · ⚖ ${u.w || '—'} ${t('u.kg')}</p>
      <div class="row"><a class="btn btn-ghost btn-sm" href="#/studio">⬡ 3D Studio</a><button class="btn btn-ghost btn-sm" id="logoutBtn">⎋ ${t('au.logout')}</button></div>`; })()
      : `<b>${t('au.profile')}</b><p class="muted" style="margin:6px 0 12px;font-size:13.5px">${t('au.profileNote')}</p><div class="row"><button class="btn btn-primary btn-sm" data-auth="signup">${t('au.signup')}</button><button class="btn btn-ghost btn-sm" data-auth="login">${t('au.login')}</button></div>`}</div>
    <div class="glass panel"><b>${t('set.lang')}</b><div class="tabs" style="margin-top:12px">${[['uz', '🇺🇿 O‘zbek'], ['en', '🇬🇧 English'], ['ru', '🇷🇺 Русский']].map(([l, n]) => `<button class="tab ${l === LANG ? 'on' : ''}" data-lang="${l}">${n}</button>`).join('')}</div></div>
    <div class="glass panel"><b>${t('set.theme')}</b><div class="tabs" style="margin-top:12px"><button class="tab ${store.theme !== 'light' ? 'on' : ''}" data-theme="dark">☾ ${t('set.dark')}</button><button class="tab ${store.theme === 'light' ? 'on' : ''}" data-theme="light">☀ ${t('set.light')}</button></div></div>
    <div class="glass panel"><b>${t('set.reset')}</b><p class="muted" style="margin:6px 0 12px;font-size:13px">${t('w.total', { n: store.items.length })}</p><button class="btn btn-ghost" id="resetBtn">↺ ${t('set.reset')}</button></div>
    <div class="glass panel"><b>${t('set.about')}</b><p class="muted" style="margin-top:8px;line-height:1.5">${t('set.aboutT')}</p><p style="margin-top:10px" class="grad-text"><b>${t('slogan')}</b></p></div>
  </div>`;
  $$('[data-lang]', app).forEach(b => b.onclick = () => { window.LANG = b.dataset.lang; localStorage.setItem('mw_lang', LANG); applyStatic(); route(); });
  $$('[data-theme]', app).forEach(b => b.onclick = () => { store.theme = b.dataset.theme; save('theme'); document.body.classList.toggle('light', store.theme === 'light'); route(); });
  const lo = $('#logoutBtn'); if (lo) lo.onclick = logout;
  $('#resetBtn').onclick = () => { ['items3', 'outfits', 'plan', 'studio3'].forEach(k => localStorage.removeItem('mw_' + k)); store.items = structuredClone(DEMO_ITEMS); store.outfits = []; store.plan = {}; store.studio = null; toast(t('set.resetDone')); route(); };
};

pages.calendar = () => {
  let mode = 'week', offset = 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const key = (d) => d.toISOString().slice(0, 10);
  const weather = (d) => { const g = rng(d.getDate() * 7919 + d.getMonth() * 104729); g(); g(); const r = g(); const m = d.getMonth(); const base = [3, 6, 12, 18, 24, 30, 33, 31, 25, 17, 10, 5][m]; return { t: Math.round(base + (r - 0.5) * 8), ic: r > 0.7 ? '🌧' : r > 0.4 ? '⛅' : '☀️' }; };
  const seasonOf = (d) => { const m = d.getMonth(); return [11, 0, 1].includes(m) ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; };
  const outfitFor = (d) => {
    const k = key(d); if (store.plan[k]) { const o = outfitFromIds(store.plan[k]); if (o.pants && o.shoes) return o; }
    const occ = ['walk', 'uni', 'work', 'uni', 'date', 'uni', 'walk'][d.getDay()];
    return generateOutfits({ occ, season: d.getDate() % 3 ? 'all' : seasonOf(d), seed: d.getDate() * 13 + d.getMonth() * 211 + d.getFullYear(), count: 1 })[0];
  };
  app.innerHTML = `
  <div class="page-head"><div><h1>${t('c.title')}</h1></div>
    <div class="tabs" id="cMode"><button class="tab on" data-m="week">${t('c.week')}</button><button class="tab" data-m="month">${t('c.month')}</button></div></div>
  <div class="row" style="margin-bottom:16px"><button class="icon-btn" id="prev">‹</button><b id="range" style="min-width:220px;text-align:center;font-size:18px"></b><button class="icon-btn" id="next">›</button></div>
  <div id="cal"></div>`;
  const draw = () => {
    const days = t('c.days'), months = t('c.months');
    if (mode === 'week') {
      const start = new Date(today); start.setDate(today.getDate() - ((today.getDay() + 6) % 7) + offset * 7);
      const ds = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
      $('#range').textContent = `${ds[0].getDate()}–${ds[6].getDate()} ${months[ds[6].getMonth()]}`;
      $('#cal').innerHTML = `<div class="week">${ds.map((d, i) => { const o = outfitFor(d), w = weather(d); return `
        <div class="day ${+d === +today ? 'today' : ''}" data-k="${key(d)}" title="${t('c.change')}">
          <div class="dn">${days[i]}</div><div class="dd">${d.getDate()}</div>
          <div class="look">${o ? [o.outer || o.top, o.pants].filter(Boolean).map(p => thumb(p)).join('') : ''}</div>
          <div class="w">${w.ic} ${w.t}°</div></div>`; }).join('')}</div>
        <p class="muted" style="margin-top:14px;font-size:13px">↻ ${t('c.change')}</p>`;
    } else {
      const base = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      $('#range').textContent = `${months[base.getMonth()]} ${base.getFullYear()}`;
      const pad = (base.getDay() + 6) % 7, n = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      $('#cal').innerHTML = `<div class="month">${days.map(d => `<b style="text-align:center;padding:4px;font-size:13px" class="muted">${d}</b>`).join('')}${'<span></span>'.repeat(pad)}${[...Array(n)].map((_, i) => { const d = new Date(base.getFullYear(), base.getMonth(), i + 1); const w = weather(d); return `<div class="${store.plan[key(d)] ? 'has' : ''} ${+d === +today ? 'today' : ''}" data-k="${key(d)}"><b>${i + 1}</b><span>${w.ic} ${w.t}°</span></div>`; }).join('')}</div>`;
    }
  };
  draw();
  $('#cMode').onclick = (e) => { const b = e.target.closest('.tab'); if (!b) return; mode = b.dataset.m; offset = 0; $$('#cMode .tab').forEach(x => x.classList.toggle('on', x === b)); draw(); };
  $('#prev').onclick = () => { offset--; draw(); }; $('#next').onclick = () => { offset++; draw(); };
  $('#cal').onclick = (e) => {
    const el = e.target.closest('[data-k]'); if (!el) return; const d = new Date(el.dataset.k + 'T00:00:00');
    const opts = generateOutfits({ occ: 'daily', season: seasonOf(d), seed: Date.now() % 1000, count: 3 });
    modal(`<h3>${d.getDate()} ${t('c.months')[d.getMonth()]} — ${t('c.plan')}</h3>
      <div class="outfit-grid" style="grid-template-columns:repeat(3,1fr);gap:10px">${opts.map((o, i) => `<button class="card outfit" data-i="${i}" style="padding:8px"><div class="pieces" style="margin:0">${outfitPieces(o).slice(0, 4).map(p => `<div>${thumb(p)}</div>`).join('')}</div><span class="score" style="margin-top:6px">${o.score}%</span></button>`).join('')}</div>
      <div class="actions"><button class="btn btn-ghost" id="mc">${t('cancel')}</button></div>`, (box, close) => {
      $('#mc', box).onclick = close;
      box.querySelector('.outfit-grid').onclick = (ev) => { const b = ev.target.closest('[data-i]'); if (!b) return; store.plan[el.dataset.k] = outfitIds(opts[+b.dataset.i]); save('plan'); close(); toast(t('c.planned')); draw(); };
    });
  };
};

pages.shopping = () => {
  const samples = [
    { id: 'n1', type: 'jacket', color: '#111318', photo: 'assets/img/jacket-bomber.jpg', name: { uz: 'Qora bomber kurtka', en: 'Black bomber jacket', ru: 'Чёрный бомбер' }, style: 'street', season: 'autumn' },
    { id: 'n2', type: 'tshirt', color: '#f5f5f5', photo: 'assets/img/tee-white.jpg', name: { uz: 'Oq futbolka', en: 'White T-shirt', ru: 'Белая футболка' }, style: 'casual', season: 'all' },
    { id: 'n3', type: 'jeans', color: '#4f7bb5', photo: 'assets/img/jeans-blue.jpg', name: { uz: 'Ko‘k jinsi', en: 'Blue jeans', ru: 'Синие джинсы' }, style: 'casual', season: 'all' },
  ];
  let item = samples[0];
  app.innerHTML = `
  <div class="page-head"><div><h1>${t('sh.title')}</h1><p>${t('sh.sub')}</p></div></div>
  <div class="shop">
    <div class="card" style="text-align:center">
      <div class="pic" id="shPic" style="aspect-ratio:1;border-radius:14px;background:rgba(255,255,255,.06);display:grid;place-items:center;overflow:hidden"></div>
      <b style="display:block;margin-top:10px">${t('sh.photo')}</b><small class="muted">${t('sh.or')}</small>
      <label class="btn btn-primary" style="margin-top:12px;width:100%;justify-content:center">${t('sh.btn')}<input type="file" accept="image/*" id="shFile" hidden></label>
      <select class="sel" id="shType" style="width:100%;margin-top:10px">${Object.keys(SLOT_OF).map(ty => `<option value="${ty}">${t('cat.' + TYPE_CAT[ty])} — ${ty}</option>`).join('')}</select>
      <p class="muted" style="margin:14px 0 8px;font-size:13px">${t('sh.pick')}</p>
      <div class="row" id="shSamples" style="justify-content:center">${samples.map(s => `<button class="slot" data-s="${s.id}" style="padding:4px"><div class="thumb">${thumb(s)}</div></button>`).join('')}</div>
    </div>
    <div class="card" id="shRes"></div>
    <div class="card"><div class="pairs" id="shPairs"></div></div>
  </div>`;
  const analyze = () => {
    $('#shPic').innerHTML = item.photo ? `<img src="${item.photo}" style="width:100%;height:100%;object-fit:cover">` : `<div style="width:80%">${svgOf(item)}</div>`;
    $('#shType').value = item.type;
    const slot = SLOT_OF[item.type];
    const dup = store.items.find(i => i.type === item.type && i.color === item.color);
    const others = store.items.filter(i => SLOT_OF[i.type] && SLOT_OF[i.type] !== slot);
    const fit = others.filter(i => isNeutral(i.color) || isNeutral(item.color));
    const score = dup ? 48 : Math.min(97, 70 + fit.length * 2 - (isNeutral(item.color) ? 0 : 8));
    const combos = Math.max(1, Math.floor(fit.length / 2));
    $('#shRes').innerHTML = `<h3>${t('sh.result')}</h3><div style="margin:14px 0">${dup ? `<span class="result-bad">⚠ ${t('sh.nofit', { n: score })}</span>` : `<span class="result-ok">✓ ${t('sh.fits', { n: score })}</span>`}</div>
      <ul class="checks">${dup ? `<li style="color:#fb7185">${t('sh.dup')}: ${esc(nm(dup))}</li>` : ''}<li>${t('sh.c1', { n: fit.length })}</li><li>${t('sh.c2', { n: combos })}</li><li>${t('sh.c3')}</li></ul>
      <a class="btn btn-primary" href="#/outfits">${t('sh.see')} →</a>`;
    $('#shPairs').innerHTML = fit.slice(0, 6).map(i => `<div title="${esc(nm(i))}">${thumb(i)}</div>`).join('');
  };
  analyze();
  $('#shSamples').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; item = samples.find(s => s.id === b.dataset.s); analyze(); };
  $('#shType').onchange = (e) => { item = { ...item, type: e.target.value }; analyze(); };
  $('#shFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const p = await shrinkImage(f, 400); const c = nearestColor(await dominantColor(p)); item = { id: 'up', type: $('#shType').value, color: c, name: f.name, photo: p, style: 'casual', season: 'all' }; analyze(); };
};

pages.stats = () => {
  const items = store.items, n = items.length;
  const active = items.filter(i => i.wears >= 10).length, rare = items.filter(i => i.wears > 0 && i.wears < 10).length, never = items.filter(i => !i.wears).length;
  const pct = (x) => n ? Math.round(x / n * 100) : 0;
  const top = [...items].sort((a, b) => b.wears - a.wears).slice(0, 4);
  const cats = ['tops', 'shirts', 'pants', 'outer', 'shoes', 'dress', 'acc'].map(c => ({ c, v: items.filter(i => TYPE_CAT[i.type] === c).length })).filter(c => c.v);
  const maxC = Math.max(1, ...cats.map(c => c.v));
  const R = 60, C = 2 * Math.PI * R; const segs = [[active, '#a855f7'], [rare, '#ec4899'], [never, '#4b5563']]; let off = 0;
  const donut = `<svg viewBox="0 0 160 160" width="170" height="170"><g transform="rotate(-90 80 80)">${segs.map(([v, c]) => { const l = n ? v / n * C : 0; const s = `<circle cx="80" cy="80" r="${R}" fill="none" stroke="${c}" stroke-width="18" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}"/>`; off += l; return s; }).join('')}</g><text x="80" y="80" text-anchor="middle" fill="currentColor" font-size="26" font-weight="800">${pct(active)}%</text><text x="80" y="100" text-anchor="middle" fill="#a9a1cc" font-size="11">${t('sx.activeL')}</text></svg>`;
  const colorCount = {}; items.forEach(i => { const c = nearestColor(i.color); colorCount[c] = (colorCount[c] || 0) + 1; });
  app.innerHTML = `
  <div class="page-head"><div><h1>${t('sx.title')}</h1></div></div>
  <div class="kpis">
    <div class="card kpi"><b>${n}</b><small>${t('sx.total')}</small></div>
    <div class="card kpi"><b>${active}</b><small>${t('sx.active')}</small></div>
    <div class="card kpi"><b>${rare + never}</b><small>${t('sx.rare')}</small></div>
    <div class="card kpi"><b>${store.outfits.length + 6}</b><small>${t('sx.outfits')}</small></div>
  </div>
  <div class="stats-grid">
    <div class="card"><h3 style="margin-bottom:14px">${t('sx.usage')}</h3><div class="donut-wrap">${donut}
      <ul class="legend"><li><span class="dot" style="background:#a855f7"></span>${t('sx.activeL')} (${pct(active)}%)</li><li><span class="dot" style="background:#ec4899"></span>${t('sx.rareL')} (${pct(rare)}%)</li><li><span class="dot" style="background:#4b5563"></span>${t('sx.never')} (${pct(never)}%)</li></ul></div></div>
    <div class="card"><h3 style="margin-bottom:14px">${t('sx.top')}</h3><ul class="top-list">${top.map(i => `<li><div class="thumb">${thumb(i)}</div><b>${esc(nm(i))}</b><span>${t('sx.times', { n: i.wears })}</span></li>`).join('')}</ul></div>
    <div class="card"><h3 style="margin-bottom:14px">${t('sx.byCat')}</h3><div class="bars">${cats.map(c => `<div style="height:${c.v / maxC * 100}%"><em>${c.v}</em><span>${t('cat.' + c.c).split(' ')[0]}</span></div>`).join('')}</div><div style="height:20px"></div></div>
    <div class="card"><h3 style="margin-bottom:14px">${t('sx.colors')}</h3><div class="row">${Object.entries(colorCount).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div style="text-align:center"><div style="width:44px;height:44px;border-radius:12px;background:${c};border:1px solid var(--line)"></div><small class="muted">${colorName(c)} · ${v}</small></div>`).join('')}</div>
      <p class="muted" style="margin-top:16px;font-size:13.5px">💡 ${t('sx.tip', { n: rare + never })}</p></div>
  </div>`;
};


/* ---------- Kirish / Ro'yxatdan o'tish (demo, brauzerda saqlanadi) ---------- */
async function hashPw(pw) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mw:' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch { let h = 0; for (const c of 'mw:' + pw) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
}
function drawUser() {
  const u = store.user;
  document.body.classList.toggle('logged-in', !!u);
  const chip = $('#userChip');
  chip.innerHTML = u ? `<span>${esc(u.name.slice(0, 1).toUpperCase())}</span>` : '';
  chip.title = u ? u.name : '';
}
function authModal(kind = 'login') {
  const signup = kind === 'signup';
  modal(`<div class="auth-box">
    <div class="tabs auth-tabs"><button class="tab ${!signup ? 'on' : ''}" data-k="login">${t('au.login')}</button><button class="tab ${signup ? 'on' : ''}" data-k="signup">${t('au.signup')}</button></div>
    <h3>${signup ? t('au.signupTitle') : t('au.loginTitle')}</h3>
    <form id="authForm" novalidate>
      ${signup ? `<label>${t('au.name')}</label><input class="inp" name="name" required minlength="2" autocomplete="name">` : ''}
      <label>${t('au.email')}</label><input class="inp" name="email" type="email" required autocomplete="email">
      <label>${t('au.pass')}</label><input class="inp" name="pass" type="password" required minlength="6" autocomplete="${signup ? 'new-password' : 'current-password'}">
      ${signup ? `<label>${t('sm.gender')}</label><div class="tabs" id="auG"><button type="button" class="tab on" data-g="f">♀ ${t('3d.female')}</button><button type="button" class="tab" data-g="m">♂ ${t('3d.male')}</button></div>
      <div class="row" style="gap:12px"><div style="flex:1"><label>${t('sm.height')} (${t('u.cm')})</label><input class="inp" name="h" type="number" min="120" max="220" value="165"></div>
      <div style="flex:1"><label>${t('sm.weight')} (${t('u.kg')})</label><input class="inp" name="w" type="number" min="30" max="200" value="58"></div></div>
      <p class="muted" style="font-size:12.5px;margin-top:8px">${t('au.bodyWhy')}</p>` : ''}
      <p class="auth-err" id="authErr"></p>
      <div class="actions"><button type="button" class="btn btn-ghost" id="auCancel">${t('cancel')}</button><button class="btn btn-primary">${signup ? t('au.signup') : t('au.login')}</button></div>
      <p class="muted" style="font-size:12px;margin-top:12px">🔒 ${t('au.demo')}</p>
    </form></div>`, (box, close) => {
    let gsel = 'f';
    $('.auth-tabs', box).onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { close(); authModal(b.dataset.k); } };
    $('#auCancel', box).onclick = close;
    const gg = $('#auG', box);
    if (gg) gg.onclick = (e) => { const b = e.target.closest('[data-g]'); if (!b) return; gsel = b.dataset.g; $$('.tab', gg).forEach(x => x.classList.toggle('on', x === b)); const f = $('#authForm', box); f.h.value = gsel === 'f' ? 165 : 178; f.w.value = gsel === 'f' ? 58 : 74; };
    $('#authForm', box).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target; const err = $('#authErr', box);
      const email = f.email.value.trim().toLowerCase(), pass = f.pass.value;
      if (signup && f.name.value.trim().length < 2) return err.textContent = t('au.eName');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err.textContent = t('au.eEmail');
      if (pass.length < 6) return err.textContent = t('au.ePass');
      const users = LS.get('users', {}); const hash = await hashPw(pass);
      if (signup) {
        if (users[email]) return err.textContent = t('au.eExists');
        const h = Math.min(220, Math.max(120, +f.h.value || 165)), w = Math.min(200, Math.max(30, +f.w.value || 58));
        users[email] = { name: f.name.value.trim(), hash, gender: gsel, h, w, created: Date.now() };
        LS.set('users', users);
        store.body[gsel] = { h: Math.min(210, Math.max(140, h)), w: Math.min(150, Math.max(38, w)) }; save('body');
        store.studio = { ...(store.studio || {}), gender: gsel }; LS.set('studio3', store.studio);
      } else {
        if (!users[email] || users[email].hash !== hash) return err.textContent = t('au.eWrong');
        const u = users[email]; if (u.gender) { store.studio = { ...(store.studio || {}), gender: u.gender }; LS.set('studio3', store.studio); }
      }
      store.user = { email, name: users[email].name }; save('user');
      close(); drawUser(); toast(t('au.welcome', { n: users[email].name }));
      location.hash = signup ? '#/studio' : (location.hash || '#/wardrobe'); route();
    };
  });
}
function logout() { store.user = null; save('user'); drawUser(); toast(t('au.bye')); location.hash = '#/'; }

/* ---------- router ---------- */
function applyStatic() {
  document.documentElement.lang = LANG;
  $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $$('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
  $('#langFlag').textContent = { uz: '🇺🇿', en: '🇬🇧', ru: '🇷🇺' }[LANG];
  $('#langCode').textContent = LANG.toUpperCase();
  $$('#langMenu button').forEach(b => b.classList.toggle('on', b.dataset.lang === LANG));
}
function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const [path, qs] = (location.hash.replace(/^#\/?/, '') || '').split('?');
  const name = pages[path] ? path : 'home';
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  document.body.classList.toggle('landing', name === 'home');
  // chap menyuda faqat joriy sahifa belgilanadi
  $$('#sidebar a').forEach(a => a.classList.toggle('active', a.dataset.route === name));
  $('#sidebar').classList.remove('open');
  pages[name](params.q || '', params);
  document.title = (name === 'home' ? '' : t('nav.' + name) + ' · ') + 'MyWardrobe';
  if (!params.s) window.scrollTo(0, 0);
}

document.body.classList.toggle('light', store.theme === 'light');
$('#themeBtn').onclick = () => { store.theme = store.theme === 'light' ? 'dark' : 'light'; save('theme'); document.body.classList.toggle('light', store.theme === 'light'); };
$('#langBtn').onclick = (e) => { e.stopPropagation(); $('#langMenu').classList.toggle('open'); };
document.addEventListener('click', () => $('#langMenu').classList.remove('open'));
$('#langMenu').onclick = (e) => { const b = e.target.closest('[data-lang]'); if (!b) return; window.LANG = b.dataset.lang; localStorage.setItem('mw_lang', LANG); applyStatic(); route(); };
$('#menuToggle').onclick = () => $('#sidebar').classList.toggle('open');
$('#globalSearch').onkeydown = (e) => { if (e.key === 'Enter') { $('#searchPop').hidden = true; location.hash = '#/wardrobe?q=' + encodeURIComponent(e.target.value); } };
$('#searchBtn').onclick = (e) => { e.stopPropagation(); const p = $('#searchPop'); p.hidden = !p.hidden; if (!p.hidden) $('#globalSearch').focus(); };
$('#searchPop').onclick = (e) => e.stopPropagation();
$('#bellBtn').onclick = (e) => {
  e.stopPropagation(); const p = $('#notifPop'); p.hidden = !p.hidden; $('#bellBtn em')?.remove();
  p.innerHTML = `<b>${t('nt.title')}</b><a href="#/calendar">🌤 ${t('nt.1')}</a><a href="#/outfits">✦ ${t('nt.2')}</a><a href="#/stats">📊 ${t('nt.3')}</a>`;
};
document.addEventListener('click', () => { $('#notifPop').hidden = true; });
document.addEventListener('click', () => { $('#searchPop').hidden = true; });
window.addEventListener('hashchange', route);
document.addEventListener('click', (e) => { const a = e.target.closest('[data-auth]'); if (a) { e.preventDefault(); authModal(a.dataset.auth); } });
$('#userChip').onclick = (e) => { e.preventDefault(); location.hash = '#/settings'; };
applyStatic();
drawUser();
route();

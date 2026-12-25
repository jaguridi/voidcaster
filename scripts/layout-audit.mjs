#!/usr/bin/env node
// Opens every screen of the built game in a real, headless Chrome at many
// window sizes and looks for what a player would complain about:
//   cut      text that is cropped and cannot be scrolled to
//   covered  text with something else drawn on top
//   out      a button that is partly outside the screen and cannot be reached
//   scroll   a finger that drags over the content and nothing moves
//   hand     a card that cannot be brought whole and readable to the front
// Usage: npm run build && npm run test:layout -- [--dist dir] [--only text] [--size 375x812] [--shots dir] [--json file]
// Needs Chrome or Edge installed. No dependencies: it speaks CDP directly.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (typeof WebSocket === 'undefined') { // Node 20 and 21 keep it behind a flag.
  const again = spawnSync(process.execPath, ['--experimental-websocket', '--no-warnings', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(again.status ?? 1);
}
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const dist = path.resolve(arg('dist', path.join(root, 'dist')));
const only = arg('only', ''), sizeOnly = arg('size', ''), shots = arg('shots', ''), json = arg('json', '');
const WORKERS = Number(arg('workers', 6));

// Inner window sizes, browser bars already taken off where they matter.
const TOUCH = ['320x568', '360x640', '375x667', '375x812', '390x700', '412x915', '768x1024', '820x1180', '568x320', '667x375', '740x360', '844x390', '932x430', '1024x768'];
const MOUSE = ['700x900', '900x700', '1024x600', '1280x600', '1280x720', '1366x650', '1440x900', '1536x730', '1920x950', '2560x1300'];
const sizes = [...TOUCH.map(s => [s, true]), ...MOUSE.map(s => [s, false])].filter(([s]) => !sizeOnly || sizeOnly.split(',').includes(s)).map(([s, touch]) => { const [w, h] = s.split('x').map(Number); return { w, h, touch, label: `${s} ${touch ? 'táctil' : 'ratón'}` }; });

// Parallel runs can share one file of screens: --fixtures file (made with scripts/layout-fixtures.ts).
const given = arg('fixtures', ''), fixtureFile = given || path.join(os.tmpdir(), `voidcaster-screens-${process.pid}.json`);
if (!given) {
  const made = spawnSync(process.execPath, [path.join(root, 'scripts/run-ts.cjs'), path.join(root, 'scripts/layout-fixtures.ts'), fixtureFile], { encoding: 'utf8' });
  if (made.status) { console.error(made.stderr); process.exit(2); }
}
const allFixtures = JSON.parse(fs.readFileSync(fixtureFile, 'utf8'));
if (!given) fs.rmSync(fixtureFile);
const fixtures = allFixtures.filter(f => !only || only.split(',').some(o => f.name.includes(o)));
if (shots) fs.mkdirSync(shots, { recursive: true });

// ---- the built game, served as it will be --------------------------------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (name === '/blank') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html>'); return; }
  const file = path.join(dist, name === '/' ? 'index.html' : name);
  if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ---- Chrome ----------------------------------------------------------------
const chromePath = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!chromePath) { console.error('No encuentro Chrome ni Edge. Indica la ruta en la variable CHROME.'); process.exit(2); }
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'voidcaster-layout-'));
const chrome = spawn(chromePath, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve, reject) => {
  let text = ''; const t = setTimeout(() => reject(new Error('Chrome no arranca')), 20000);
  chrome.stderr.on('data', d => { text += d; const m = text.match(/DevTools listening on (ws:\S+)/); if (m) { clearTimeout(t); resolve(m[1]); } });
});
const ws = new WebSocket(endpoint);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const waiting = new Map(), errors = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { const { r, j } = waiting.get(m.id); waiting.delete(m.id); if (m.error) j(new Error(m.error.message)); else r(m.result); }
  else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? m.params.exceptionDetails.text);
};
const send = (method, params = {}, sessionId) => new Promise((r, j) => { const id = ++seq; waiting.set(id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- what runs inside the page ---------------------------------------------
const PAGE = `(() => {
  const V = window.__v = {};
  const st = el => getComputedStyle(el);
  const cap = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  const area = r => Math.max(0, r.r - r.l) * Math.max(0, r.b - r.t);
  const of = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  // How much of a box a player can get to see, scrolling if there is somewhere to scroll.
  V.reach = (start, box, now) => {
    let see = { ...box }, el = start, fixed = false;
    for (; el && el !== document.documentElement; el = el.parentElement) {
      const s = st(el);
      if (el !== start || s.overflowY !== 'visible') {
        if (!fixed || s.transform !== 'none') {
          const me = of(el.getBoundingClientRect());
          const x = s.overflowX, y = s.overflowY;
          if (el !== document.body && (x !== 'visible' || y !== 'visible')) {
            const goX = !now && /auto|scroll/.test(x) && el.scrollWidth > el.clientWidth + 1, goY = !now && /auto|scroll/.test(y) && el.scrollHeight > el.clientHeight + 1;
            const c = cap(see, me);
            const w = see.r - see.l, h = see.b - see.t;
            see = { l: goX ? me.l : c.l, r: goX ? Math.min(me.r, me.l + w) : c.r, t: goY ? me.t : c.t, b: goY ? Math.min(me.b, me.t + h) : c.b };
          }
        }
      }
      if (s.position === 'fixed') fixed = true;
    }
    const d = document.documentElement, goes = !now && !fixed && d.scrollHeight > innerHeight + 1 && !/hidden|clip/.test(st(d).overflowY) && !/hidden|clip/.test(st(document.body).overflowY);
    return cap(see, { l: 0, t: goes ? -1e5 : 0, r: innerWidth, b: goes ? 1e5 : innerHeight });
  };
  const shown = el => { for (let e = el; e; e = e.parentElement) { const s = st(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < .05) return false; if (e.classList?.contains('sr-only') || e.getAttribute?.('aria-hidden') === 'true') return false; } return true; };
  const where = el => { const c = []; for (let e = el; e && c.length < 3; e = e.parentElement) if (e.className && typeof e.className === 'string') c.push('.' + e.className.trim().split(/\\s+/)[0]); return c.reverse().join(' '); };
  const unclickable = el => st(el).pointerEvents === 'none';
  const pinned = el => { for (let e = el; e; e = e.parentElement) if (/sticky|fixed/.test(st(e).position)) return true; return false; };
  V.audit = () => {
    const out = [], top = [...document.querySelectorAll('.pact.screen, .veil, .coach.read')].pop();
    const scope = top ?? document.body;
    const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    let small = 99, smallAt = '';
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.data.trim(), el = n.parentElement;
      if (!text || !el || !shown(el) || el.closest('option,script,style,.hand,.leaving,.dying')) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      let bad = 0, hidden = 0, lines = 0;
      for (const q of range.getClientRects()) {
        if (q.width < 2) continue; lines++;
        const h = q.height * .2, box = { l: q.left, r: q.right, t: q.top + h, b: q.bottom - h };
        const see = V.reach(el, box);
        if (area(see) < area(box) * .93) { bad++; continue; }
        // Drawn over? Only for what is on screen right now.
        const on = V.reach(el, box, true);
        if (area(on) < area(box) * .99) continue;
        if (unclickable(el)) continue;
        for (const f of [.08, .5, .92]) {
          const hit = document.elementFromPoint(box.l + (box.r - box.l) * f, (box.t + box.b) / 2);
          if (!hit || el.contains(hit) || hit.contains(el) || (pinned(hit) && !pinned(el))) continue; // A pinned bar over content that scrolls is fine.
          hidden++; break;
        }
      }
      if (bad) out.push({ kind: 'cut', at: where(el), text: text.slice(0, 60), detail: bad + ' de ' + lines + ' líneas' });
      else if (hidden) out.push({ kind: 'covered', at: where(el), text: text.slice(0, 60) });
      const size = parseFloat(st(el).fontSize);
      if (size < small && !el.closest('.card')) { small = size; smallAt = where(el); }
    }
    // A card face is a fixed frame: its text must fit inside its own box.
    for (const t of scope.querySelectorAll('.card-text')) if (shown(t) && !t.closest('.leaving') && t.firstElementChild.getBoundingClientRect().height > t.getBoundingClientRect().height + 2 && !t.closest('.hand')) out.push({ kind: 'cut', at: '.card-text', text: t.textContent.slice(0, 60), detail: 'no cabe en la carta' });
    for (const b of scope.querySelectorAll('button,input,select,[role=button]')) {
      if (!shown(b) || b.closest('.hand,.dying')) continue;
      const box = of(b.getBoundingClientRect());
      if (area(box) < 4) continue;
      if (area(V.reach(b.parentElement, box)) < area(box) * .95) out.push({ kind: 'out', at: where(b), text: (b.getAttribute('aria-label') ?? b.textContent).trim().slice(0, 60) });
    }
    // A lesson stays whole on screen and never hides what it talks about, nor the table when it asks for a move.
    const lesson = document.querySelector('.coach-box');
    if (lesson) {
      const b = of(lesson.getBoundingClientRect());
      if (b.l < 0 || b.t < 0 || b.r > innerWidth + 1 || b.b > innerHeight + 1) out.push({ kind: 'out', at: '.coach-box', text: 'la lección se sale de la pantalla' });
      const over = (sel, name, rim = 0) => { for (const e of document.querySelectorAll(sel)) { const q = of(e.getBoundingClientRect()), r = { l: q.l + rim, t: q.t + rim, r: q.r - rim, b: q.b - rim }, share = area(cap(b, r)) / Math.max(1, area(r)); if (share > .03) { out.push({ kind: 'covered', at: '.coach-box', text: 'la lección tapa ' + name, detail: Math.round(share * 100) + ' %' }); return; } } };
      if (!document.querySelector('.coach-ring')) out.push({ kind: 'out', at: '.coach', text: 'la lección no señala nada' });
      over('.coach-ring', 'lo que señala', 8); // The ring stands 8 px outside its subject.
      if (document.querySelector('.coach.act')) { over('.hand .hc', 'una carta'); over('[data-coach="intent"]', 'la intención'); over('[data-coach="end"]', 'el botón de turno'); over('[data-coach="energy"]', 'la energía'); }
    } else if (V.lesson) out.push({ kind: 'error', at: '.coach', text: 'no aparece la lección' });
    const d = document.documentElement;
    if (Math.max(d.scrollWidth, document.body.scrollWidth) > innerWidth + 1) out.push({ kind: 'out', at: 'página', text: 'más ancha que la pantalla' });
    return { issues: out, small, smallAt };
  };
  // Places where a finger would land to move the content: over cards and offers first.
  V.scrollers = () => {
    const top = [...document.querySelectorAll('.pact.screen, .veil, .coach.read')].pop(), scope = top ?? document.body, list = [];
    const boxes = [...scope.querySelectorAll('*'), ...(top ? [top] : [])].filter(e => /auto|scroll/.test(st(e).overflowY) && e.scrollHeight > e.clientHeight + 8 && shown(e));
    if (!top && document.documentElement.scrollHeight > innerHeight + 8 && !/hidden/.test(st(document.documentElement).overflowY)) boxes.push(document.scrollingElement);
    V.boxes = boxes;
    boxes.forEach((b, i) => {
      const seen = new Set(), frame = b === document.scrollingElement ? { l: 0, t: 0, r: innerWidth, b: innerHeight } : cap(of(b.getBoundingClientRect()), { l: 0, t: 0, r: innerWidth, b: innerHeight });
      for (const sel of ['.card', '.node', '.offer', '.ware', '.choice', null]) {
        const el = sel ? [...b.querySelectorAll(sel)].find(e => { const c = cap(of(e.getBoundingClientRect()), frame); return c.b - c.t > 40 && c.r - c.l > 40 && e.contains(document.elementFromPoint((c.l + c.r) / 2, (c.t + c.b) / 2)); }) : b;
        if (!el || seen.has(el)) continue; seen.add(el);
        const c = cap(el === b ? frame : of(el.getBoundingClientRect()), frame);
        list.push({ i, on: sel ?? 'fondo', x: (c.l + c.r) / 2, y: (c.t + c.b) / 2, at: where(b) || 'página' });
      }
    });
    return list;
  };
  V.travel = () => V.boxes.reduce((sum, b) => sum + b.scrollTop, 0); // Whatever is under the finger may take the swipe.
  // Share of a hand card that is in view and on top, and a point where it can be touched.
  V.card = id => {
    const hc = document.querySelector('[data-card="' + CSS.escape(id) + '"]'); if (!hc) return null;
    const card = hc.querySelector('.card'), r = card.getBoundingClientRect(); let seen = 0, all = 0, under = 0, points = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const x = r.left + r.width * (i + .5) / 9, y = r.top + r.height * (j + .5) / 9; all++; const h = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y); if (h && hc.contains(h)) { seen++; points.push([x, y]); } else if (h && h.closest('.hc')) under++; }
    points.sort((a, b) => Math.abs(a[1] - r.top - r.height * .6) - Math.abs(b[1] - r.top - r.height * .6));
    const col = points.filter(p => Math.abs(p[1] - (points[0]?.[1] ?? 0)) < 2).sort((a, b) => a[0] - b[0]);
    const text = card.querySelector('.card-text p'), scale = r.width / (card.offsetWidth || 1);
    const bend = Math.abs(new DOMMatrix(st(hc).transform).b) > .001;
    return { seen: seen / all, free: 1 - under / all, inside: r.left >= -2 && r.right <= innerWidth + 2 && r.top >= -2 && r.bottom <= innerHeight + 2, font: parseFloat(st(text).fontSize) * scale, fits: text.getBoundingClientRect().height <= card.querySelector('.card-text').getBoundingClientRect().height + 3, x: Math.round(r.left), w: r.width, bend, point: col[Math.floor(col.length / 2)] ?? null };
  };
  V.hand = () => [...document.querySelectorAll('.hand .hc[data-card]')].map(e => e.dataset.card);
  V.press = what => {
    const top = [...document.querySelectorAll('.pact.screen, .veil')].pop() ?? document;
    const el = /^[.\\[]/.test(what) ? top.querySelector(what) : (all => all.find(b => b.textContent.trim().startsWith(what)) ?? all.find(b => b.textContent.includes(what)))([...top.querySelectorAll('button,[role=tab]')]);
    if (!el) return false; el.click(); return true;
  };
  // How long the last finger stayed put, as the page saw it. A card opens at 460 ms.
  { let x, y, t = 0, rest = 0; addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; t = performance.now(); rest = 0; }, true); addEventListener('pointermove', e => { if (!rest && Math.hypot(e.clientX - x, e.clientY - y) >= 9) rest = performance.now() - t; }, true); V.rested = () => rest || performance.now() - t; }
  // The first frames of a fight compile its effects; a finger should not land in that hiccup.
  V.calm = () => new Promise(done => { let good = 0, last = performance.now(), end = last + 6000; const tick = now => { good = now - last < 45 ? good + 1 : 0; last = now; if (good > 12 || now > end) done(true); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  V.settled = () => document.fonts.status === 'loaded' && [...document.images].filter(i => i.loading !== 'lazy').every(i => i.complete);
})()`;

// ---- one browser tab ---------------------------------------------------------
async function openTab() {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (m, p) => send(m, p, sessionId);
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('DOMContentLoaded', () => { ${PAGE} })` });
  const run = async code => { const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
  const until = async (code, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(25)) if (await run(code).catch(() => false)) return true; return false; };
  const go = async url => { await cdp('Page.navigate', { url }); await until(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && !!window.__v`); };
  return { cdp, run, until, go };
}

const touch = (tab, type, points) => tab.cdp('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y]) => ({ x, y })) });
/**
 * On a loaded computer this finger can rest for half a second before it moves, and the game is
 * right to take that for a long press. Such a swipe closes the card it opened and starts again.
 */
async function swipe(tab, [x0, y0], [x1, y1], steps = 8, hold = 0) {
  const open = await tab.run(`!!document.querySelector('.inspector')`); // The card detail is also a screen of its own.
  for (let tries = 0; tries < 5; tries++) {
    await touch(tab, 'touchStart', [[x0, y0]]);
    for (let i = 1; i <= steps; i++) {
      await touch(tab, 'touchMove', [[x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps]]);
      await sleep(16);
    }
    if (hold) await sleep(hold);
    await touch(tab, 'touchEnd', []);
    if (open || !await heldTooLong(tab)) return;
  }
}
const heldTooLong = async tab => {
  await sleep(60);
  if (!await tab.run(`!!document.querySelector('.inspector') && __v.rested() > 400`)) return false;
  await tab.run(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await tab.until(`!document.querySelector('.inspector')`, 1500);
  return true;
};

/** Waits until the cards stop moving. */
async function still(tab) {
  const look = () => tab.run(`__v.hand().map(id => { const r = document.querySelector('[data-card="' + CSS.escape(id) + '"] .card').getBoundingClientRect(); return Math.round(r.left) + ':' + Math.round(r.width); }).join()`);
  for (let was = await look(), n = 0; n < 30; n++) { await sleep(50); const now = await look(); if (now === was) return; was = now; }
}

/** Every card in hand must come to the front whole and readable, and a sideways swipe must do something. */
async function auditHand(tab, size, note) {
  await tab.run('__v.calm()');
  const ids = await tab.run('__v.hand()');
  const rest = await Promise.all(ids.map(id => tab.run(`__v.card(${JSON.stringify(id)})`)));
  const visible = rest.map(c => c?.free ?? 0);
  const problems = [];
  const mid = await tab.run(`(() => { const r = document.querySelector('.hand').getBoundingClientRect(); return [r.left, r.right, r.top + r.height * .55]; })()`);
  for (let k = 0; k < ids.length; k++) {
    const id = JSON.stringify(ids[k]);
    let c = await tab.run(`__v.card(${id})`), best = null;
    if (size.touch) {
      for (let tries = 0; tries < 7 && c && (!c.point || c.seen < .5); tries++) {
        // Bring the card to the middle the way a person does: drag that far and let go.
        const before = c.x, room = mid[1] - mid[0] - 70, off = Math.max(-room, Math.min(room, (mid[0] + mid[1]) / 2 - c.x - c.w / 2));
        const from = off < 0 ? mid[1] - 32 : mid[0] + 32;
        await swipe(tab, [from, mid[2]], [from + (Math.abs(off) < 14 ? 14 * Math.sign(off || 1) : off), mid[2]], 8, 80); await still(tab);
        c = await tab.run(`__v.card(${id})`);
        if (Math.abs(c.x - before) < 3) break;
      }
      if (c?.point) { await Promise.all([touch(tab, 'touchStart', [c.point]), touch(tab, 'touchEnd', [])]); await sleep(60); await still(tab); best = await tab.run(`__v.card(${id})`); }
    } else {
      // The mouse goes along the row to where the card rests, through its neighbours; the wheel brings the hidden ones.
      let to = rest[k];
      for (let tries = 0; tries < 9 && to && (!to.point || to.seen < .5); tries++) {
        await tab.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: (mid[0] + mid[1]) / 2, y: mid[2], deltaX: 0, deltaY: to.x + to.w / 2 > (mid[0] + mid[1]) / 2 ? 60 : -60 });
        await still(tab); to = await tab.run(`__v.card(${id})`);
      }
      if (!to?.point) { problems.push({ kind: 'hand', at: 'carta en mano', text: `carta ${k + 1} de ${ids.length}`, detail: 'no se alcanza' }); continue; }
      for (const dx of [-to.w, -to.w / 2, 0]) await tab.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.max(mid[0] + 4, to.point[0] + dx), y: to.point[1] });
      await sleep(40); await still(tab);
      best = await tab.run(`__v.card(${id})`);
    }
    if (!best || best.seen < .97 || !best.inside || best.font < 11 || !best.fits) problems.push({ kind: 'hand', at: 'carta en mano', text: `carta ${k + 1} de ${ids.length}`, detail: !best ? 'no se alcanza' : `se ve ${Math.round(best.seen * 100)} %, letra de ${best.font.toFixed(1)} px${best.inside ? '' : ', se sale de la pantalla'}${best.fits ? '' : ', el texto no cabe'}` });
  }
  if (size.touch && ids.length > 3) {
    // Tap the table to let go of the last card, then slide along the hand.
    const look = () => tab.run(`JSON.stringify(__v.hand().map(id => { const c = __v.card(id); return [c.x, Math.round(c.w)]; }))`);
    const p = await tab.run(`__v.card(${JSON.stringify(ids[Math.floor(ids.length / 2)])})?.point`) ?? [(mid[0] + mid[1]) / 2, mid[2]];
    const seen = new Set([await look()]), front = new Set();
    const rest = Math.min(...JSON.parse([...seen][0]).map(c => c[1]));
    for (let tries = 0; tries < 5; tries++) {
    await touch(tab, 'touchStart', [p]); await sleep(40);
    for (let i = 1; i <= 8; i++) { await touch(tab, 'touchMove', [[p[0] - i * Math.min(26, (p[0] - 12) / 8), p[1]]]); await sleep(20); const now = await look(); if (i > 3) seen.add(now); JSON.parse(now).forEach((c, k) => { if (c[1] > rest * 1.1) front.add(k); }); }
    await touch(tab, 'touchEnd', []);
    if (seen.size >= 3 || front.size >= 2 || !await heldTooLong(tab)) break;
    }
    // Either the row travels with the finger or the card under it comes forward.
    if (seen.size < 3 && front.size < 2) problems.push({ kind: 'scroll', at: 'mano', text: 'deslizar de lado sobre las cartas', detail: 'no se mueven' });
  }
  note.hand = Math.min(...visible);
  return problems;
}

/** Cards must still play: tap twice, drag to a target, drag up. Looking around or lacking energy must not spend anything. */
async function auditPlay(tab, size) {
  const problems = [], fail = (text, detail) => problems.push({ kind: 'play', at: 'mano', text, detail });
  const state = () => tab.run(`({ n: document.querySelectorAll('.hand .hc[data-card]').length, energy: document.querySelector('.orb').textContent, up: document.querySelector('.hc.up .card-name')?.textContent ?? '', names: [...document.querySelectorAll('.hand .hc[data-card] .card-name')].map(e => e.textContent).join() })`);
  const find = name => tab.run(`(() => { const e = [...document.querySelectorAll('.hand .hc[data-card]')].find(e => e.querySelector('.card-name').textContent.startsWith(${JSON.stringify(name)})); return e ? __v.card(e.dataset.card) : null; })()`);
  const down = p => size.touch ? touch(tab, 'touchStart', [p]) : tab.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: p[0], y: p[1], button: 'left', buttons: 1, clickCount: 1 });
  const move = (p, held = true) => size.touch ? touch(tab, 'touchMove', [p]) : tab.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p[0], y: p[1], button: held ? 'left' : 'none', buttons: held ? 1 : 0 });
  const lift = p => size.touch ? touch(tab, 'touchEnd', []) : tab.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p[0], y: p[1], button: 'left', buttons: 0, clickCount: 1 });
  const tap = async p => { if (!size.touch) await move(p, false); await Promise.all([down(p), lift(p)]); await sleep(80); await still(tab); };
  const drag = async (a, b) => { if (!size.touch) await move(a, false); await down(a); for (let i = 1; i <= 10; i++) { await move([a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10]); await sleep(16); } await sleep(40); await lift(b); await sleep(900); await still(tab); };
  const away = () => tap([size.w / 2, 60]);
  /** Brings a card into view the way a player would. */
  const reach = async name => { let c = await find(name); for (let i = 0; i < 8 && c && (!c.point || c.seen < .5); i++) { const r = await tab.run(`(() => { const r = document.querySelector('.hand').getBoundingClientRect(); return [r.left, r.right, r.top + r.height * .55]; })()`), off = Math.max(70 - r[1] + r[0], Math.min(r[1] - r[0] - 70, (r[0] + r[1]) / 2 - c.x - c.w / 2)), from = off < 0 ? r[1] - 32 : r[0] + 32; if (size.touch) await swipe(tab, [from, r[2]], [from + off, r[2]], 8, 80); else await tab.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: (r[0] + r[1]) / 2, y: r[2], deltaX: 0, deltaY: off < 0 ? 60 : -60 }); await still(tab); c = await find(name); } return c?.point; };
  await tab.run('__v.calm()');
  const before = await state();
  let p = await reach('Cadena');
  if (size.touch) await swipe(tab, p, [p[0] - Math.min(150, p[0] - 10), p[1] + 4], 8, 60);
  await away();
  let now = await state();
  if (now.n !== before.n || now.energy !== before.energy) fail('deslizar de lado', 'jugó una carta');
  await tap(await reach('Evasión')); now = await state();
  if (!now.up.startsWith('Evasión') || now.n !== before.n) fail('un toque', `debía levantar la carta (levantada: «${now.up}»)`);
  // With that card raised, dragging its neighbour plays the neighbour.
  const foe = await tab.run(`(() => { const r = [...document.querySelectorAll('[data-foe]')].pop().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .4]; })()`);
  await drag(await reach('Cadena'), foe); now = await state();
  if (now.n !== before.n - 1) fail('arrastrar a un enemigo', 'no jugó la carta');
  else if (now.names.includes('Cadena')) fail('arrastrar a un enemigo', 'jugó otra carta');
  await away(); await tap(await reach('Evasión')); await tap(await reach('Evasión')); await sleep(900); now = await state();
  if (now.n !== before.n - 2 || now.names.includes('Evasión')) fail('segundo toque', 'no jugó la carta');
  const energy = now.energy; await away(); await tap(await reach('Lanzallamas')); now = await state();
  if (now.n !== before.n - 2 || now.energy !== energy) fail('carta sin energía', 'gastó algo');
  if (size.touch && !now.up.startsWith('Lanzallamas')) fail('carta sin energía', 'no se levantó para leerla');
  return problems;
}

/** The same with a card that needs no target, thrown upwards. */
async function auditThrow(tab, size) {
  await tab.run('__v.calm()');
  const c = await tab.run(`(() => { const e = [...document.querySelectorAll('.hand .hc[data-card]')].find(e => e.querySelector('.card-name').textContent.startsWith('Evasión')); return __v.card(e.dataset.card); })()`);
  const n = await tab.run('__v.hand().length'), [x, y] = c.point, to = Math.max(30, y - Math.max(170, size.h * .4));
  const mouse = (type, yy, buttons) => tab.cdp('Input.dispatchMouseEvent', { type, x, y: yy, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  if (size.touch) await swipe(tab, [x, y], [x + 6, to], 10, 40);
  else { await mouse('mouseMoved', y, 0); await mouse('mousePressed', y, 1); for (let i = 1; i <= 10; i++) { await mouse('mouseMoved', y + (to - y) * i / 10, 1); await sleep(16); } await mouse('mouseReleased', to, 0); }
  await sleep(900);
  return await tab.run('__v.hand().length') === n - 1 ? [] : [{ kind: 'play', at: 'mano', text: 'lanzar hacia arriba', detail: 'no jugó la carta' }];
}

async function check(tab, size, f) {
  await tab.cdp('Emulation.setDeviceMetricsOverride', { width: size.w, height: size.h, deviceScaleFactor: shots ? 1.5 : 1, mobile: size.touch, screenOrientation: { type: size.w > size.h ? 'landscapePrimary' : 'portraitPrimary', angle: 0 } });
  await tab.cdp('Emulation.setTouchEmulationEnabled', { enabled: size.touch, maxTouchPoints: 5 });
  const enter = async () => {
    await tab.go(`${origin}/blank`);
    const prefs = { motion: false, muted: true, volume: 0, music: 0, tutorialSeen: true, ...f.prefs };
    await tab.run(`localStorage.clear(); localStorage.setItem('voidcaster_preferences_v1', ${JSON.stringify(JSON.stringify(prefs))}); ${f.meta ? `localStorage.setItem('voidcaster_meta_state_v1', ${JSON.stringify(JSON.stringify(f.meta))});` : ''} ${f.save ? `localStorage.setItem('voidcaster_saved_run_v2', ${JSON.stringify(JSON.stringify(f.save))});` : ''}`);
    await tab.go(`${origin}/`);
    await tab.until(`!!document.querySelector('.title-menu')`);
    const steps = [...(f.save && f.steps?.[0] !== 'stay' ? ['Continuar'] : []), ...(f.steps ?? []).filter(s => s !== 'stay')];
    for (const step of steps) if (!(await tab.until(`__v.press(${JSON.stringify(step)})`, 9000))) throw new Error(`no encuentro «${step}»`);
    await tab.until('__v.settled()', 4000);
  };
  await enter();
  await sleep(f.kind === 'combat' ? 420 : 140);
  const { issues, small, smallAt } = await tab.run(`__v.lesson = ${f.name.startsWith('guia-')}; __v.audit()`);
  if (shots) { const { data } = await tab.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 }); fs.writeFileSync(path.join(shots, `${f.name}__${size.w}x${size.h}.jpg`), Buffer.from(data, 'base64')); }
  const note = { small, smallAt };
  // Only fingers move the page here, as in a real game.
  if (size.touch) for (const s of await tab.run('__v.scrollers()')) {
    // Up first; if it was already at that end, down.
    let moved = false, opened = false;
    for (const by of [-160, 160]) {
      const was = await tab.run('__v.travel()');
      await swipe(tab, [s.x, s.y], [s.x, Math.min(size.h - 4, Math.max(4, s.y + by))], 8, 60); await sleep(120);
      opened ||= f.name !== 'detalle-carta' && await tab.run(`!!document.querySelector('.inspector')`);
      if (moved ||= Math.abs(await tab.run('__v.travel()') - was) >= 5) break;
    }
    if (opened || !moved) issues.push({ kind: 'scroll', at: s.at, text: `deslizar con el dedo sobre ${s.on}`, detail: opened ? 'abre el detalle de la carta' : 'no se mueve' });
    if (opened) break;
  }
  if (f.name === 'botin-cartas' && size.touch) {
    await enter(); await tab.run('__v.calm()');
    const p = await tab.run(`(() => { const r = document.querySelector('.reward-cards .card').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    await touch(tab, 'touchStart', [p]);
    if (!await tab.until(`!!document.querySelector('.inspector')`, 2500)) issues.push({ kind: 'play', at: 'carta', text: 'mantener pulsado', detail: 'no abre el detalle' });
    await touch(tab, 'touchEnd', []);
  }
  if (f.kind === 'combat') issues.push(...await auditHand(tab, size, note));
  if (f.name === 'combate-5-cartas') { await enter(); issues.push(...await auditPlay(tab, size)); await enter(); issues.push(...await auditThrow(tab, size)); }
  return { issues, ...note };
}

// ---- run ---------------------------------------------------------------------
const jobs = sizes.flatMap(size => fixtures.map(f => ({ size, f }))), results = [], started = Date.now();
let next = 0;
try {
  await Promise.all(Array.from({ length: Math.min(WORKERS, jobs.length) }, async () => {
    const tab = await openTab();
    while (next < jobs.length) {
      const { size, f } = jobs[next++];
      const r = await check(tab, size, f).catch(e => ({ issues: [{ kind: 'error', at: f.name, text: String(e.message).slice(0, 160) }] }));
      results.push({ size: size.label, screen: f.name, ...r });
    }
  }));
} finally { ws.close(); chrome.kill(); server.close(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* Windows may hold it a little longer */ } }, 600); }

const issues = results.flatMap(r => r.issues.map(i => ({ ...i, size: r.size, screen: r.screen })));
const groups = new Map();
for (const i of issues) { const key = `${i.kind}|${i.screen}|${i.at}|${i.kind === 'hand' ? '' : i.text}`; const g = groups.get(key) ?? { ...i, sizes: new Set(), n: 0 }; g.sizes.add(i.size); g.n++; groups.set(key, g); }
const LABEL = { cut: 'TEXTO CORTADO', covered: 'TEXTO TAPADO', out: 'FUERA DE PANTALLA', scroll: 'NO SE DESLIZA', hand: 'CARTA ILEGIBLE', play: 'GESTO QUE FALLA', error: 'ERROR' };
for (const kind of Object.keys(LABEL)) {
  const list = [...groups.values()].filter(g => g.kind === kind).sort((a, b) => b.sizes.size - a.sizes.size);
  if (!list.length) continue;
  console.log(`\n${LABEL[kind]} (${issues.filter(i => i.kind === kind).length})`);
  for (const g of list.slice(0, 40)) console.log(`  ${g.screen} · ${g.at} · «${g.text}» ${g.detail ?? ''} · ${g.sizes.size} tamaños: ${[...g.sizes].slice(0, 4).join(', ')}`);
}
const bad = new Set(results.filter(r => r.issues.length).map(r => `${r.size}|${r.screen}`)).size;
const hands = results.filter(r => r.hand !== undefined).sort((a, b) => a.hand - b.hand)[0];
console.log(`\n${results.length} combinaciones (${fixtures.length} pantallas, ${sizes.length} tamaños) en ${Math.round((Date.now() - started) / 1000)} s`);
console.log(`Con algún problema: ${bad}. ${Object.keys(LABEL).map(k => `${LABEL[k].toLowerCase()} ${issues.filter(i => i.kind === k).length}`).join(', ')}`);
if (hands) console.log(`Carta en mano más tapada en reposo: se ve un ${Math.round(hands.hand * 100)} % (${hands.screen}, ${hands.size})`);
if (errors.length) console.log(`Errores de JavaScript: ${errors.length}. ${[...new Set(errors)].slice(0, 5).join(' | ')}`);
if (json) fs.writeFileSync(json, JSON.stringify(results));
process.exitCode = issues.length || errors.length ? 1 : 0;

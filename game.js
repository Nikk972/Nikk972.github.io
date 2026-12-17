"use strict";
/* =========================================================
   NEXUS ARENA - motore di gioco
   ========================================================= */

// ---------- UTILITÀ ----------
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const randItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
// Estrazione casuale che non ripete subito l'ultimo valore per la stessa chiave
const lastPicks = {};
function pickNoRepeat(key, arr) {
  if (arr.length < 2) return arr[0];
  let v, tries = 0;
  do { v = randItem(arr); tries++; } while (v === lastPicks[key] && tries < 10);
  lastPicks[key] = v;
  return v;
}
// Riordina evitando due domande di fila della stessa categoria (se possibile)
function spreadCategories(list) {
  const out = [];
  const rest = [...list];
  while (rest.length) {
    const prev = out.length ? out[out.length - 1].category : null;
    let idx = rest.findIndex((q) => q.category !== prev && q.diff === rest[0].diff);
    if (idx < 0) idx = 0;
    out.push(rest.splice(idx, 1)[0]);
  }
  return out;
}

// ---------- SALVATAGGIO ----------
const STORAGE_KEY = "nexus_arena_save_v1";
const MUSIC = typeof MUSIC_DATA !== "undefined" ? MUSIC_DATA : [];
const ALL_IDS = new Set([...QUIZ_DATA, ...MUSIC].flatMap((c) => c.questions.map((q) => q.id)));

const DATA_VERSION = 2;
function defaultSave() {
  return {
    usedIds: [], cycles: {}, hallOfFame: {}, bestSingle: 0, records: {}, sound: false,
    dataVersion: DATA_VERSION, playerName: "", volume: 0.5, recent: [], leaderboard: {}, secret: "", guest: false,
  };
}
function normalizeSave(d) {
  const s = Object.assign(defaultSave(), d || {});
  s.usedIds = Array.isArray(s.usedIds) ? s.usedIds.filter((id) => ALL_IDS.has(id)) : [];
  if (typeof s.cycles !== "object" || !s.cycles) s.cycles = {};
  if (typeof s.hallOfFame !== "object" || !s.hallOfFame) s.hallOfFame = {};
  if (typeof s.records !== "object" || !s.records) s.records = {};
  if (typeof s.leaderboard !== "object" || !s.leaderboard) s.leaderboard = {};
  if (!Array.isArray(s.recent)) s.recent = [];
  if (typeof s.secret !== "string") s.secret = "";
  s.recent = s.recent.filter((id) => typeof id === "string" && /^[a-z0-9_-]{2,40}$/.test(id));
  if (typeof s.volume !== "number" || isNaN(s.volume)) s.volume = 0.5;
  s.volume = Math.min(1, Math.max(0, s.volume));
  // nuova banca domande: si riparte da zero con i cicli, l'Albo resta
  if (s.dataVersion !== DATA_VERSION) {
    s.usedIds = []; s.cycles = {}; s.recent = []; s.dataVersion = DATA_VERSION;
    if (s.bestSingle && !s.leaderboard.single_classic) s.leaderboard.single_classic = [{ name: s.playerName || "Giocatore", score: s.bestSingle, date: Date.now() }];
  }
  return s;
}
function loadSave() {
  try { return normalizeSave(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch (e) { return defaultSave(); }
}
let saveData = loadSave();

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (e) { /* storage pieno o bloccato */ }
  updateHud();
}

function totalWins() { return Object.values(saveData.hallOfFame).reduce((a, b) => a + b, 0); }
function updateHud(bumpWins = false) {
  $("hud-used").textContent = saveData.usedIds.length;
  const w = $("hud-wins");
  w.textContent = totalWins();
  if (bumpWins) { w.classList.remove("bump"); void w.offsetWidth; w.classList.add("bump"); }
  syncSettingsUi();
}

// ---------- AUDIO (sintetizzato, nessun file) ----------
let audioCtx = null;
function tone(freq, dur, type = "square", vol = 0.06, when = 0) {
  if (!saveData.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime + when;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(Math.max(0.0001, vol * saveData.volume * 2), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch (e) { /* audio non disponibile */ }
}
const SFX = {
  click: () => tone(560, 0.05, "triangle", 0.05),
  select: () => { tone(440, 0.08, "square", 0.04); tone(660, 0.1, "square", 0.04, 0.08); },
  correct: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, "triangle", 0.08, i * 0.07)),
  wrong: () => { tone(200, 0.3, "sawtooth", 0.06); tone(140, 0.42, "sawtooth", 0.06, 0.1); },
  tick: () => tone(1200, 0.04, "square", 0.03),
  whoosh: () => { tone(220, 0.15, "sine", 0.05); tone(440, 0.15, "sine", 0.04, 0.06); },
  coin: () => { tone(988, 0.07, "square", 0.04); tone(1319, 0.16, "square", 0.04, 0.07); },
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.24, "triangle", 0.08, i * 0.12)),
  lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, 0.3, "triangle", 0.06, i * 0.18)),
  zap: () => { for (let i = 0; i < 6; i++) tone(900 + Math.random() * 1600, 0.04, "sawtooth", 0.035, i * 0.05); },
  clang: () => { tone(1568, 0.25, "square", 0.04, 0.18); tone(2093, 0.3, "triangle", 0.05, 0.2); tone(300, 0.08, "sawtooth", 0.04); },
  flip: () => { tone(500, 0.06, "triangle", 0.05); tone(750, 0.06, "triangle", 0.05, 0.12); tone(1000, 0.1, "triangle", 0.05, 0.24); },
};
function toggleSound() {
  saveData.sound = !saveData.sound;
  persist();
  if (saveData.sound) SFX.click();
}

// ---------- IMPOSTAZIONI E PAUSA ----------
const PREFS_DEFAULT = { fx: "full", text: "normal", expl: true, vibe: true };
const prefs = () => Object.assign({}, PREFS_DEFAULT, saveData.prefs || {});
function setPref(k, v) { saveData.prefs = Object.assign(prefs(), { [k]: v }); persist(); applyPrefs(); }
function applyPrefs() {
  const p = prefs();
  document.body.classList.toggle("fx-lite", p.fx === "lite");
  document.body.classList.toggle("text-large", p.text === "large");
  document.body.classList.toggle("no-expl", !p.expl);
  syncSettingsUi();
}
const fxLite = () => REDUCED || prefs().fx === "lite";
function vibrate(pattern) { if (prefs().vibe && navigator.vibrate) { try { navigator.vibrate(pattern); } catch (e) {} } }
function syncSettingsUi() {
  const p = prefs();
  const mark = (id, v) => { const el = $(id); if (el) el.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === String(v))); };
  mark("set-sound", saveData.sound ? 1 : 0);
  mark("set-fx", p.fx);
  mark("set-text", p.text);
  mark("set-expl", p.expl ? 1 : 0);
  mark("set-vibe", p.vibe ? 1 : 0);
}
function initSettings() {
  const bind = (id, fn) => $(id).querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { fn(b.dataset.v); SFX.click(); }));
  bind("set-sound", (v) => { saveData.sound = v === "1"; persist(); syncSettingsUi(); });
  bind("set-fx", (v) => setPref("fx", v));
  bind("set-text", (v) => setPref("text", v));
  bind("set-expl", (v) => setPref("expl", v === "1"));
  bind("set-vibe", (v) => { setPref("vibe", v === "1"); if (v === "1") vibrate(40); });
  if (!("vibrate" in navigator)) $("set-vibe-row").classList.add("hidden");
  applyPrefs();
}

// pausa: si ferma il tempo mentre sono aperte impostazioni o conferma di uscita (non nella Sfida RT, che è dal vivo)
let paused = null;
function pauseGame() {
  if (paused || !inGame() || !Q || Q.answered || Q.opts.rt) return;
  paused = { at: Date.now(), left: timeLeft, blitz: !!Q.opts.blitz, q: Q };
  clearInterval(timerInterval);
  timerInterval = null;
  if (Q.song) try { Q.song.pause(); } catch (e) {}
}
function resumeGame() {
  const p = paused;
  paused = null;
  if (!p || Q !== p.q || Q.answered) return;
  if (p.blitz) { Q.opts.blitz.addTime(Date.now() - p.at); startBlitzTimer(); return; }
  if (p.left > 0) {
    timeLeft = p.left;
    renderTimer();
    timerInterval = setInterval(() => {
      timeLeft--;
      renderTimer();
      if (timeLeft <= 5 && timeLeft > 0) { $("q-timer-wrap").classList.add("urgent"); SFX.tick(); }
      if (timeLeft <= 0) { stopTimer(); onTimeout(); }
    }, 1000);
  }
}
function openSettings() {
  const game = inGame();
  $("settings-leave").classList.toggle("hidden", !game);
  pauseGame();
  $("settings-pause").classList.toggle("hidden", !paused);
  initVolumeControls();
  syncSettingsUi();
  $("settings-modal").classList.add("open");
}
function closeSettings() {
  $("settings-modal").classList.remove("open");
  if (!$("leave-modal").classList.contains("open")) resumeGame();
}
function askLeave() {
  if (!inGame()) return goHome();
  pauseGame();
  const rt = typeof RT !== "undefined" && RT.m;
  $("leave-text").textContent = rt ? "Nella Sfida RT conta come ritiro: vince l'avversario." : "I punti di questa partita non verranno salvati.";
  $("leave-modal").classList.add("open");
}
function closeLeave() { $("leave-modal").classList.remove("open"); resumeGame(); }
function confirmLeave() {
  $("leave-modal").classList.remove("open");
  paused = null;
  leaveArmedUntil = Date.now() + 9999;
  goHome();
}

// ---------- TOAST ----------
function toast(msg, type = "info", ms = 2600) {
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  $("toast-stack").appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, ms);
}

// Conferma a doppio tocco (al posto di confirm())
function armConfirm(btn, label, action) {
  if (btn.dataset.armed) {
    clearTimeout(+btn.dataset.armed);
    delete btn.dataset.armed;
    btn.classList.remove("btn-armed");
    btn.textContent = btn.dataset.label;
    action();
    return;
  }
  btn.dataset.label = btn.textContent;
  btn.textContent = label;
  btn.classList.add("btn-armed");
  btn.dataset.armed = setTimeout(() => {
    delete btn.dataset.armed;
    btn.classList.remove("btn-armed");
    btn.textContent = btn.dataset.label;
  }, 2500);
}

// ---------- EFFETTI: PARTICELLE, FLASH, PUNTI ----------
const FX_COLORS = ["#ffe14d", "#4fd0ff", "#b84dff", "#6be33b", "#ff9b21", "#ffffff"];
const fx = { canvas: null, ctx: null, parts: [], running: false, dpr: 1, gen: 0 };
// telefoni e PC lenti: meno particelle e risoluzione più bassa, stessa resa visiva
const LOW_POWER = matchMedia("(max-width: 700px), (pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4;
const FX_MAX = LOW_POWER ? 170 : 380;

function fxInit() {
  fx.canvas = $("fx-canvas");
  fx.ctx = fx.canvas.getContext("2d", { alpha: true, desynchronized: true });
  fxResize();
  let rz = 0;
  window.addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fxResize); });
}
function fxResize() {
  fx.dpr = Math.min(window.devicePixelRatio || 1, LOW_POWER ? 1.5 : 2);
  fx.canvas.width = Math.round(innerWidth * fx.dpr);
  fx.canvas.height = Math.round(innerHeight * fx.dpr);
}
function fxStart() {
  if (fx.running) return;
  fx.running = true;
  fx.last = performance.now();
  requestAnimationFrame(fxLoop);
}
function fxClear() { fx.gen++; fx.parts.length = 0; }
function fxPush(p) { if (fx.parts.length < FX_MAX) fx.parts.push(p); }
function fxLoop(t) {
  const { ctx, dpr } = fx;
  // passo legato al tempo reale: stessa velocità a 60, 90 o 120 Hz
  const k = Math.min(3, Math.max(0.5, (t - fx.last) / 16.67));
  fx.last = t;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);
  const H = innerHeight + 40;
  let w = 0;
  for (let i = 0; i < fx.parts.length; i++) {
    const p = fx.parts[i];
    p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * k;
    p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k; p.life -= k;
    if (p.life <= 0 || p.y > H) continue;
    fx.parts[w++] = p;
    const c = Math.cos(p.rot) * dpr, sn = Math.sin(p.rot) * dpr;
    ctx.setTransform(c, sn, -sn, c, p.x * dpr, p.y * dpr);
    ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.fillStyle = p.color;
    if (p.shape === "star") {
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? p.size * 0.45 : p.size;
        const a = (j * Math.PI) / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.fill();
    } else {
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    }
  }
  fx.parts.length = w;
  ctx.globalAlpha = 1;
  if (w) requestAnimationFrame(fxLoop);
  else { fx.running = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height); }
}
function burst(x, y, count = 46) {
  if (fxLite()) return;
  if (LOW_POWER) count = Math.ceil(count * 0.6);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 3 + Math.random() * 9;
    fxPush({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, g: 0.35, drag: 0.96,
      size: 7 + Math.random() * 9, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: randItem(FX_COLORS), life: 60 + Math.random() * 40, shape: Math.random() < 0.3 ? "star" : "rect",
    });
  }
  fxStart();
}
function confettiRain(ms = 2600) {
  if (fxLite()) return;
  const end = performance.now() + ms, gen = fx.gen, per = LOW_POWER ? 3 : 6;
  (function spawn() {
    if (gen !== fx.gen || document.hidden) return;
    for (let i = 0; i < per; i++) {
      fxPush({
        x: Math.random() * innerWidth, y: -20, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3,
        g: 0.06, drag: 0.995, size: 8 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        color: randItem(FX_COLORS), life: 260, shape: Math.random() < 0.25 ? "star" : "rect",
      });
    }
    fxStart();
    if (performance.now() < end) requestAnimationFrame(spawn);
  })();
}
function burstFromEl(el, count) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, count);
}
function screenFlash(kind) {
  const f = $("screen-flash");
  f.className = "screen-flash";
  void f.offsetWidth;
  f.className = `screen-flash ${kind}`;
}
function bumpEl(el) { el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }

function animateNumber(el, from, to, dur = 700) {
  if (REDUCED || from === to) { el.textContent = to; return; }
  const t0 = performance.now();
  (function step(now) {
    const k = Math.min(1, (now - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

function floatPoints(fromEl, toEl, delta, onArrive) {
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `float-pts${delta < 0 ? " neg" : ""}`;
  el.textContent = (delta > 0 ? "+" : "") + delta;
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
  el.style.left = x0 + "px";
  el.style.top = y0 + "px";
  document.body.appendChild(el);
  const dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
  if (REDUCED || !el.animate) { el.remove(); onArrive && onArrive(); return; }
  const anim = el.animate([
    { transform: "translate(-50%,-50%) scale(0.3)", opacity: 0 },
    { transform: "translate(-50%,-110%) scale(1.3)", opacity: 1, offset: 0.3 },
    { transform: "translate(-50%,-110%) scale(1.15)", opacity: 1, offset: 0.55 },
    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.45)`, opacity: 0.85 },
  ], { duration: 1150, easing: "cubic-bezier(.5,0,.3,1)" });
  anim.onfinish = () => { el.remove(); onArrive && onArrive(); };
}

// ---------- EFFETTI AL CLIC (uno per modalità) ----------
function boltPath(x1, y1, x2, y2, seg = 7, jit = 10) {
  let d = `M${x1.toFixed(1)},${y1.toFixed(1)}`;
  for (let i = 1; i < seg; i++) {
    const t = i / seg;
    d += ` L${(x1 + (x2 - x1) * t + (Math.random() - 0.5) * jit * 2).toFixed(1)},${(y1 + (y2 - y1) * t + (Math.random() - 0.5) * jit * 2).toFixed(1)}`;
  }
  return d + ` L${x2.toFixed(1)},${y2.toFixed(1)}`;
}
function swordSvg(len) {
  // spada da cartone animato: contorno spesso, colori pieni
  const L = len;
  return `<svg viewBox="-26 ${-L} 52 ${L + 36}" width="${52 * (L + 36) / (L + 36) * 1}" height="${L + 36}" overflow="visible">
    <polygon points="-8,-14 8,-14 8,${-L + 20} 0,${-L} -8,${-L + 20}" fill="#eaf6ff" stroke="#17163a" stroke-width="4" stroke-linejoin="round"/>
    <line x1="-2" y1="-20" x2="-2" y2="${-L + 24}" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <rect x="-22" y="-18" width="44" height="10" rx="5" fill="#ffd23f" stroke="#17163a" stroke-width="4"/>
    <rect x="-5" y="-8" width="10" height="26" rx="4" fill="#8a4dff" stroke="#17163a" stroke-width="4"/>
    <circle cx="0" cy="24" r="7" fill="#ffd23f" stroke="#17163a" stroke-width="4"/>
  </svg>`;
}
function starPoints(cx, cy, r1, r2, n) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = (i * Math.PI) / n - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(" ");
}
function playClickFx(el, kind) {
  if (!el) return;
  const hit = `hit-${kind}`;
  el.classList.remove(hit); void el.offsetWidth; el.classList.add(hit);
  setTimeout(() => el.classList.remove(hit), 900);
  if (kind === "electric") SFX.zap(); else if (kind === "swords") SFX.clang(); else if (kind === "flip") SFX.flip(); else SFX.select();
  if (fxLite()) return;
  if (REDUCED || kind === "flip") return;
  const r = el.getBoundingClientRect();
  const pad = kind === "swords" ? 70 : 44;
  const W = r.width + pad * 2, H = r.height + pad * 2;
  const layer = document.createElement("div");
  layer.className = `fx-layer fx-${kind}`;
  Object.assign(layer.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${W}px`, height: `${H}px` });
  document.body.appendChild(layer);
  const bx = pad, by = pad, bw = r.width, bh = r.height;

  if (kind === "electric") {
    layer.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><g class="bolts"></g></svg>`;
    const g = layer.querySelector(".bolts");
    const edgePoint = () => {
      const side = Math.floor(Math.random() * 4), t = Math.random();
      return side === 0 ? [bx + bw * t, by] : side === 1 ? [bx + bw, by + bh * t] : side === 2 ? [bx + bw * t, by + bh] : [bx, by + bh * t];
    };
    let frames = 0;
    const draw = () => {
      let html = "";
      for (let i = 0; i < 6; i++) {
        const [x1, y1] = edgePoint();
        const ang = Math.atan2(y1 - (by + bh / 2), x1 - (bx + bw / 2)) + (Math.random() - 0.5) * 0.9;
        const len = 22 + Math.random() * (pad - 8);
        html += `<path d="${boltPath(x1, y1, x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len, 5, 7)}"/>`;
      }
      html += `<path class="core" d="${boltPath(bx + 6, by + bh * Math.random(), bx + bw - 6, by + bh * Math.random(), 10, 9)}"/>`;
      g.innerHTML = html;
      if (++frames < 9) setTimeout(draw, 55);
      else g.innerHTML = "";
    };
    draw();
  } else if (kind === "swords") {
    const len = Math.max(90, Math.min(170, H * 0.82));
    layer.innerHTML = `
      <div class="sword sword-l">${swordSvg(len)}</div>
      <div class="sword sword-r">${swordSvg(len)}</div>
      <svg class="clang" viewBox="0 0 120 120"><polygon points="${starPoints(60, 60, 56, 22, 8)}"/></svg>
      <svg class="slash" viewBox="0 0 ${W} ${H}"><path d="M${bx - 10},${by + bh + 6} Q${W / 2},${by - bh * 0.9} ${bx + bw + 10},${by + bh + 6}"/></svg>`;
  } else if (kind === "shock") {
    layer.innerHTML = `<span class="ring" style="inset:${pad}px"></span><span class="ring r2" style="inset:${pad}px"></span><span class="ring r3" style="inset:${pad}px"></span>`;
  } else if (kind === "wave") {
    layer.innerHTML = `<span class="ring" style="inset:${pad}px"></span><span class="ring r2" style="inset:${pad}px"></span>
      <div class="mini-eq" style="left:${pad}px;right:${pad}px;top:${pad - 30}px">${"<i></i>".repeat(9)}</div>`;
  } else if (kind === "clash") {
    layer.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
      <polygon class="burst-star" points="${starPoints(W / 2, H / 2, Math.min(W, H * 2.2) / 2, Math.min(W, H * 2.2) / 3.4, 14)}"/>
      ${Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const r1 = Math.max(bw, bh) / 2 + 6, r2 = r1 + 26; return `<line class="speed" x1="${(W / 2 + Math.cos(a) * r1).toFixed(1)}" y1="${(H / 2 + Math.sin(a) * r1 * 0.5).toFixed(1)}" x2="${(W / 2 + Math.cos(a) * r2).toFixed(1)}" y2="${(H / 2 + Math.sin(a) * r2 * 0.5).toFixed(1)}"/>`; }).join("")}
    </svg>`;
  }
  setTimeout(() => layer.remove(), 950);
}

// ---------- CARICAMENTO PARTITA ----------
async function showLoading(modeText, sub, cls, fx) {
  if (REDUCED || window.NEXUS_FAST) return;
  if (prefs().fx === "lite") { await sleep(250); return; }
  const el = $("loading");
  const title = "NEXUS ARENA".split("").map((c, i) => (c === " " ? '<span class="gap"></span>' : `<span style="--i:${i}" class="${i > 5 ? "y" : ""}">${c}</span>`)).join("");
  el.innerHTML = `<div class="ld-logo">${title}</div><div class="ld-tag">TRIVIA</div>
    <div class="ld-mode ${cls}" id="ld-mode">${esc(modeText)}</div><div class="ld-sub">${esc(sub)}</div><div class="ld-bar"><i></i></div>`;
  el.className = "loading";
  SFX.whoosh();
  await sleep(1250);
  playClickFx($("ld-mode"), fx);
  if (fx === "electric" || fx === "shock" || fx === "wave") setTimeout(() => { if ($("ld-mode")) playClickFx($("ld-mode"), fx); }, 480);
  await sleep(900);
  el.classList.add("out");
  await sleep(420);
  el.className = "loading hidden";
  el.innerHTML = "";
}

// Sovrimpressione VS / Daily Double
async function showOverlay({ left = "", right = "", center = "VS", dd = false }) {
  const ov = $("overlay");
  $("ov-left").textContent = left;
  $("ov-right").textContent = right;
  $("ov-center").textContent = center;
  ov.className = "overlay" + (dd ? " dd" : "");
  // riavvia le animazioni
  [...ov.children].forEach((c) => { c.style.animation = "none"; void c.offsetWidth; c.style.animation = ""; });
  SFX.whoosh();
  await sleep(REDUCED ? 500 : 1800);
  ov.className = "overlay hidden";
}

// ---------- IMMAGINI DA WIKIPEDIA ----------
const IMG_CACHE_KEY = "nexus_img_cache_v1";
const WIKI_API = "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=1000&pilicense=free&pilimit=50&titles=";
let imgCache = {};
try { imgCache = JSON.parse(localStorage.getItem(IMG_CACHE_KEY)) || {}; } catch (e) { imgCache = {}; }
function saveImgCache() { try { localStorage.setItem(IMG_CACHE_KEY, JSON.stringify(imgCache)); } catch (e) {} }

async function fetchWikiThumbs(titles) {
  const todo = [...new Set(titles.filter((t) => t && !(t in imgCache)))];
  for (let i = 0; i < todo.length; i += 50) {
    const chunk = todo.slice(i, i + 50);
    try {
      const res = await fetch(WIKI_API + encodeURIComponent(chunk.join("|")));
      const data = await res.json();
      const q = data.query || {};
      const final = {};
      chunk.forEach((t) => (final[t] = t));
      const follow = (list) => (list || []).forEach((n) => { for (const t in final) if (final[t] === n.from) final[t] = n.to; });
      follow(q.normalized);
      follow(q.redirects);
      const byTitle = {};
      Object.values(q.pages || {}).forEach((p) => (byTitle[p.title] = p.thumbnail ? p.thumbnail.source : null));
      chunk.forEach((t) => { if (final[t] in byTitle) imgCache[t] = byTitle[final[t]]; });
      saveImgCache();
    } catch (e) { /* offline: si riprova la prossima volta */ }
  }
}
function prefetchImages(questions) {
  fetchWikiThumbs(questions.filter((q) => !q.image).map((q) => q.img)).then(() => {
    questions.slice(0, 4).forEach((q) => { const src = q.image || imgCache[q.img]; if (src) { const im = new Image(); im.src = src; } });
  });
}
async function resolveImage(q) {
  if (q.image) return q.image;
  if (!q.img) return null;
  if (!(q.img in imgCache)) await fetchWikiThumbs([q.img]);
  return imgCache[q.img] || null;
}
// Da console: nexusCheckImages() elenca le domande senza foto
window.nexusCheckImages = async function () {
  imgCache = {};
  const all = QUIZ_DATA.flatMap((c) => c.questions);
  await fetchWikiThumbs(all.map((q) => q.img));
  const missing = all.filter((q) => !q.image && !imgCache[q.img]).map((q) => `${q.id} -> ${q.img}`);
  console.log(missing.length ? "Senza foto:\n" + missing.join("\n") : "Tutte le domande hanno una foto.");
  return missing;
};

// ---------- ANTEPRIME AUDIO (Apple Music, poi Deezer) ----------
const AUDIO_CACHE_KEY = "nexus_audio_cache_v2";
let audioCache = {};
try { audioCache = JSON.parse(localStorage.getItem(AUDIO_CACHE_KEY)) || {}; } catch (e) { audioCache = {}; }
function saveAudioCache() { try { localStorage.setItem(AUDIO_CACHE_KEY, JSON.stringify(audioCache)); } catch (e) {} }
const songPlayer = new Audio();
songPlayer.preload = "auto";
songPlayer.volume = saveData.volume;
const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
let audioUnlocked = false;
// Su iPhone/Android l'audio va "sbloccato" con un primo tocco
document.addEventListener("pointerdown", () => {
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    if (!songPlayer.src) {
      songPlayer.src = SILENT_WAV;
      const p = songPlayer.play();
      if (p && p.catch) p.then(() => songPlayer.pause()).catch(() => {});
    }
  } catch (e) {}
}, { once: false, passive: true });

const normTxt = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const DAY = 86400000;

function jsonp(url, timeout = 6000) {
  return new Promise((resolve) => {
    const cb = "nexusCb_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const done = (val) => { clearTimeout(timer); delete window[cb]; script.remove(); resolve(val); };
    const timer = setTimeout(() => done(null), timeout);
    window[cb] = (data) => done(data);
    script.onerror = () => done(null);
    script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb;
    document.head.appendChild(script);
  });
}

// Sceglie il brano giusto: stesso artista, titolo che combacia, mai un titolo che sia una risposta
function chooseTrack(list, artist, title, avoid, getA, getT, getU) {
  const na = normTxt(artist), nt = normTxt(title);
  const ok = list.filter((r) => {
    if (!getU(r)) return false;
    const ra = normTxt(getA(r));
    if (!(ra.includes(na) || na.includes(ra))) return false;
    const rt = normTxt(getT(r));
    return !avoid.some((a) => a && a.length > 2 && rt.includes(a) && !(nt && nt.includes(a)));
  });
  if (!ok.length) return null;
  if (nt) {
    const exact = ok.find((r) => { const rt = normTxt(getT(r)); return rt === nt || rt.startsWith(nt) || nt.startsWith(rt); });
    if (exact) return exact;
    const loose = ok.find((r) => normTxt(getT(r)).includes(nt));
    return loose || null;
  }
  return randItem(ok.slice(0, 8));
}

async function searchApple(artist, title, avoid, country) {
  const term = encodeURIComponent((artist + " " + title).trim());
  const data = await jsonp(`https://itunes.apple.com/search?term=${term}&media=music&entity=song&limit=25&country=${country}`);
  if (!data || !data.results) return undefined;
  const r = chooseTrack(data.results, artist, title, avoid, (x) => x.artistName, (x) => x.trackName, (x) => x.previewUrl);
  return r ? { url: r.previewUrl, link: r.trackViewUrl || null, src: "Apple Music" } : null;
}
async function searchDeezer(artist, title, avoid) {
  const q = title ? `artist:"${artist}" track:"${title}"` : `artist:"${artist}"`;
  const data = await jsonp(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=25&output=jsonp`);
  if (!data || !data.data) return undefined;
  const r = chooseTrack(data.data, artist, title, avoid, (x) => x.artist && x.artist.name, (x) => x.title, (x) => x.preview);
  return r ? { url: r.preview, link: r.link || null, src: "Deezer" } : null;
}

async function lookupSong(q) {
  if (!q || !q.audio) return null;
  const [artist, title = ""] = Array.isArray(q.audio) ? q.audio : [String(q.audio), ""];
  const key = `${artist}|${title}|${q.id}`;
  const c = audioCache[key];
  if (c) {
    const age = Date.now() - (c.t || 0);
    const maxAge = c.none ? DAY : c.src === "Deezer" ? DAY / 4 : 30 * DAY;
    if (age < maxAge) return c.none ? null : c;
  }
  const avoid = q.options.map(normTxt);
  let found = null, reached = false;
  for (const step of [() => searchApple(artist, title, avoid, "IT"), () => searchApple(artist, title, avoid, "US"), () => searchDeezer(artist, title, avoid)]) {
    const r = await step();
    if (r !== undefined) reached = true;
    if (r) { found = r; break; }
  }
  if (found) audioCache[key] = { ...found, t: Date.now() };
  else if (reached) audioCache[key] = { none: true, t: Date.now() };
  saveAudioCache();
  return found;
}
function prefetchSong(q) { if (q && q.music && q.audio) lookupSong(q); }

async function prepareSong(q, token) {
  const btn = $("q-play"), status = $("q-music-status");
  btn.classList.add("hidden");
  status.textContent = q.audio ? "Carico l'anteprima..." : "";
  if (!q.audio) return;
  const song = await lookupSong(q);
  if (!Q || Q.token !== token) return;
  if (!song) { status.textContent = "Anteprima non disponibile"; return; }
  Q.song = song;
  songPlayer.src = song.url;
  songPlayer.volume = saveData.volume;
  btn.textContent = "Ascolta";
  btn.classList.remove("hidden");
  status.textContent = `Anteprima ${song.src}`;
  playSong(true);
}
function playSong(auto = false) {
  if (!Q || !Q.song) return;
  if (songPlayer.src !== Q.song.url) songPlayer.src = Q.song.url;
  const p = songPlayer.play();
  if (p && p.then) {
    p.then(() => { $("q-media").classList.add("playing"); $("q-play").textContent = "Stop"; })
     .catch(() => { if (!auto) toast("Tocca di nuovo per ascoltare", "warn"); });
  }
}
function stopSong() {
  try { songPlayer.pause(); } catch (e) {}
  const m = $("q-media");
  if (m) m.classList.remove("playing");
  const b = $("q-play");
  if (b) b.textContent = "Ascolta";
}
function toggleSongPreview() {
  if (songPlayer.paused) playSong(false); else stopSong();
}
songPlayer.addEventListener("ended", stopSong);

// ---------- VOLUME (parte da metà) ----------
let volSaveTimer = null;
function setVolume(v) {
  const vol = Math.min(1, Math.max(0, +v / 100));
  saveData.volume = vol;
  songPlayer.volume = vol;
  document.querySelectorAll(".vol-range").forEach((r) => { if (+r.value !== Math.round(vol * 100)) r.value = Math.round(vol * 100); r.style.setProperty("--fill", `${Math.round(vol * 100)}%`); });
  document.querySelectorAll(".vol-value").forEach((el) => (el.textContent = `${Math.round(vol * 100)}%`));
  clearTimeout(volSaveTimer);
  volSaveTimer = setTimeout(() => persist(), 300);
}
function initVolumeControls() {
  document.querySelectorAll(".vol-range").forEach((r) => {
    r.value = Math.round(saveData.volume * 100);
    r.style.setProperty("--fill", `${r.value}%`);
    if (r.dataset.bound) return;
    r.dataset.bound = "1";
    r.addEventListener("input", () => setVolume(r.value));
  });
  document.querySelectorAll(".vol-value").forEach((el) => (el.textContent = `${Math.round(saveData.volume * 100)}%`));
}

// ---------- SELECT PERSONALIZZATI ----------
function initCustomSelects(root = document) {
  root.querySelectorAll(".custom-select").forEach((select) => {
    if (select.dataset.bound) return;
    select.dataset.bound = "1";
    const trigger = select.querySelector(".select-trigger");
    const valueLabel = select.querySelector(".select-value");
    const hidden = select.querySelector("input[type='hidden']");
    const options = select.querySelectorAll(".select-option");
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = select.classList.contains("open");
      closeAllSelects();
      if (!wasOpen) { select.classList.add("open"); SFX.click(); }
    });
    options.forEach((opt) => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        options.forEach((o) => o.classList.remove("selected"));
        opt.classList.add("selected");
        valueLabel.textContent = opt.textContent;
        hidden.value = opt.dataset.value;
        select.classList.remove("open");
        SFX.click();
        hidden.dispatchEvent(new Event("change"));
      });
    });
  });
}
function closeAllSelects() { document.querySelectorAll(".custom-select.open").forEach((s) => s.classList.remove("open")); }
document.addEventListener("click", closeAllSelects);

// ---------- NAVIGAZIONE ----------
const GAME_SCREENS = new Set(["question-screen", "jeopardy-screen", "tournament-screen"]);
let musicActive = false;
let activeTab = 0;

function updateNavIndicator(tabIndex = activeTab) {
  activeTab = tabIndex;
  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach((t, i) => t.classList.toggle("active", i === tabIndex));
  const tab = tabs[tabIndex];
  const ind = $("nav-indicator");
  if (tab && ind && tab.offsetWidth) {
    ind.style.width = `${tab.offsetWidth}px`;
    ind.style.transform = `translateX(${tab.offsetLeft - 4}px)`;
  }
}
function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const target = $(id);
  if (!target) return;
  target.classList.add("active");
  initCustomSelects(target);
  document.body.classList.toggle("in-game", GAME_SCREENS.has(id));
  document.body.classList.toggle("on-menu", id === "menu-screen");
  document.body.classList.toggle("theme-music", musicActive && id !== "menu-screen");
  if (id !== "question-screen") stopSong();
  window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
  if (id === "menu-screen") requestAnimationFrame(() => updateNavIndicator(0));
}
function navigateTo(screenId, tabIndex = 0) {
  closeModals(false);
  showScreen(screenId);
  updateNavIndicator(tabIndex);
}
function inGame() { return document.body.classList.contains("in-game"); }
let leaveArmedUntil = 0;
function goHome() {
  if (inGame() && Date.now() > leaveArmedUntil) return askLeave();
  leaveArmedUntil = 0;
  stopTimer();
  stopSong();
  if (inGame()) trackEnd();
  if (typeof rtLeave === "function") rtLeave();
  Q = null;
  musicActive = false;
  navigateTo("menu-screen", 0);
}

// ---------- SISTEMA ANTI-RIPETIZIONE A CICLI ----------
// Ogni categoria prende un colore "rarità" fisso
const RARITY = [
  ["#4c9bff", "#1a4fc4"], ["#cf7dff", "#6418c4"], ["#ffb347", "#c4520b"],
  ["#8ef05a", "#26930f"], ["#ff6a80", "#b0102c"], ["#4fe3e0", "#0f7f9a"],
];
const MUSIC_RARITY = [
  ["#ff5fd9", "#8a1a9e"], ["#a46bff", "#3d148f"], ["#ff7a59", "#a1144f"],
  ["#5fd0ff", "#4a1aa8"], ["#ffd23f", "#b0127a"], ["#3fffc2", "#5a16a0"],
];
const catColor = (cat) => {
  const name = cat && cat.category;
  const mi = MUSIC.findIndex((c) => c.category === name);
  if (mi >= 0) return MUSIC_RARITY[mi % MUSIC_RARITY.length];
  const qi = QUIZ_DATA.findIndex((c) => c.category === name);
  if (qi >= 0) return RARITY[qi % RARITY.length];
  // categorie nuove (solo online): colore fisso ricavato dal nome
  let h = 0;
  for (const ch of String(name || "")) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const pal = cat && cat.section === "music" ? MUSIC_RARITY : RARITY;
  return pal[Math.abs(h) % pal.length];
};
const catStyle = (cat) => { const [a, b] = catColor(cat); return `--cat1:${a};--cat2:${b}`; };
function withMeta(q, cat) { return { ...q, category: cat.category, color: catColor(cat), music: cat.section === "music" || MUSIC.includes(cat) || MUSIC.some((m) => m.category === cat.category) }; }

function resetCategory(cat, silent = false) {
  const ids = new Set(cat.questions.map((q) => q.id));
  saveData.usedIds = saveData.usedIds.filter((id) => !ids.has(id));
  saveData.cycles[cat.category] = (saveData.cycles[cat.category] || 1) + 1;
  persist();
}

// Restituisce `count` domande non ancora usate (copie con categoria), rimescolate
function pickQuestions(cat, { count = 1, diff = null, exclude = new Set() } = {}) {
  const match = (q) => (diff ? q.diff === diff : true) && !exclude.has(q.id);
  let pool = cat.questions.filter((q) => match(q) && !saveData.usedIds.includes(q.id));
  if (pool.length < count) {
    resetCategory(cat);
    pool = cat.questions.filter(match);
    pool = preferNotRecent(pool, count);
  }
  return shuffle(pool).slice(0, count).map((q) => withMeta(q, cat));
}

// Dopo un nuovo ciclo, tiene per ultime le domande viste da poco
function preferNotRecent(pool, count) {
  const recent = new Set(saveData.recent);
  const fresh = pool.filter((q) => !recent.has(q.id));
  return fresh.length >= count ? fresh : pool;
}

// Una domanda da una categoria a caso (mai la stessa categoria due volte di fila)
let lastRandomCat = null;
function randomQuestion(exclude = new Set()) {
  if (Bank.remote) {
    const q = Bank.takeFromPool(exclude);
    if (q) return q;
  }
  const order = shuffle(QUIZ_DATA).sort((a, b) => (a.category === lastRandomCat) - (b.category === lastRandomCat));
  for (const cat of order) {
    lastRandomCat = cat.category;
    const q = pickQuestions(cat, { count: 1, exclude })[0];
    if (q) return q;
  }
  return withMeta(randItem(QUIZ_DATA[0].questions), QUIZ_DATA[0]);
}

function markQuestionUsed(id) {
  if (typeof Bank !== "undefined") Bank.noteSeen(id);
  if (!saveData.usedIds.includes(id)) saveData.usedIds.push(id);
  saveData.recent = [id, ...saveData.recent.filter((x) => x !== id)].slice(0, 150);
  persist();
}
// ---------- SEGNALA ERRORE ----------
const REPORT_REASONS = [
  ["risposta_sbagliata", "Risposta sbagliata"], ["domanda_ambigua", "Domanda ambigua"], ["refuso", "Refuso"],
  ["immagine", "Immagine"], ["audio", "Audio"], ["altro", "Altro"],
];
let reportQ = null;
function openReport() {
  if (!Q) return;
  reportQ = Q.q;
  const reasons = REPORT_REASONS.filter(([k]) => k !== "audio" || reportQ.music);
  $("report-question").textContent = reportQ.q;
  $("report-reasons").innerHTML = reasons.map(([k, label], i) => `<button type="button" class="chip-btn ${i ? "" : "on"}" data-r="${k}">${label}</button>`).join("");
  $("report-reasons").querySelectorAll(".chip-btn").forEach((b) => b.addEventListener("click", () => {
    $("report-reasons").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x === b));
  }));
  $("report-note").value = "";
  $("report-modal").classList.add("open");
}
async function sendReport() {
  if (!reportQ) return;
  const reason = ($("report-reasons").querySelector(".chip-btn.on") || {}).dataset?.r || "altro";
  const btn = $("report-send-btn");
  btn.disabled = true;
  try {
    const auth = onlineReady() ? { p_name: saveData.playerName, p_secret: saveData.secret } : { p_name: null, p_secret: null };
    const r = await sbRpc("report_question", { ...auth, p_question: reportQ.id, p_reason: reason, p_note: $("report-note").value.trim() });
    toast(r === "ok" ? "Grazie! Segnalazione inviata" : "Domanda già segnalata", r === "ok" ? "good" : "info");
    $("report-modal").classList.remove("open");
  } catch (e) {
    toast(/PGRST202|^404/.test(e.message) ? "Segnalazioni non attive: manca lo script dello Step 1" : "Invio non riuscito, riprova", "warn");
  } finally {
    btn.disabled = false;
  }
}

// ---------- STATISTICHE DI GIOCO (partite, tempo, argomenti) ----------
let gameTrack = null;
function trackStart(kind) { gameTrack = { start: Date.now(), cats: {}, kind }; }
function trackAnswer(cat, ok) {
  if (!gameTrack || !cat) return;
  const c = gameTrack.cats[cat] || (gameTrack.cats[cat] = [0, 0]);
  c[1]++;
  if (ok) c[0]++;
}
function trackEnd() {
  if (typeof Bank !== "undefined") Bank.flush();
  if (!gameTrack) return;
  const t = gameTrack;
  gameTrack = null;
  const secs = Math.round((Date.now() - t.start) / 1000);
  if (secs < 5) return;
  onlineGameStats(t.cats, secs);
}

function recordWin(name) {
  if (!name) return;
  const clean = name.trim();
  saveData.hallOfFame[clean] = (saveData.hallOfFame[clean] || 0) + 1;
  persist();
  updateHud(true);
  onlineAddWin(clean);
}

// =========================================================
// MOTORE DOMANDA CONDIVISO
// =========================================================
let Q = null;           // stato della domanda corrente
let lastCorrectPos = -1; // la risposta giusta non resta mai nella stessa posizione due volte di fila
const isMobile = () => window.matchMedia("(max-width: 600px)").matches;
let timerInterval = null;
let timeLeft = 0;
const RING_LEN = 2 * Math.PI * 20;

/*
  opts: {
    label, points, isDouble, playerName, score, progress:[n, tot],
    powerups:{fifty,time} | null,
    onResolve(ok, speedBonus) -> { delta, total, lines[] , combo },
    onContinue()
  }
*/
function presentQuestion(q, opts) {
  markQuestionUsed(q.id);
  stopSong();
  Q = { q, opts, token: {}, answered: false, continued: false, options: [], imgLoaded: false, song: null };
  document.body.classList.remove("fb-open");
  renderLives(opts.lives);

  $("q-category").textContent = opts.label;
  $("q-points").textContent = `${opts.points} PT`;
  $("q-player-name").textContent = opts.playerName || "";
  $("q-score").textContent = opts.score ?? 0;
  setCombo(opts.combo || 1);

  const prog = $("q-progress");
  if (opts.progress) {
    prog.classList.remove("hidden");
    $("q-progress-bar").style.width = `${((opts.progress[0] - 1) / opts.progress[1]) * 100}%`;
    requestAnimationFrame(() => ($("q-progress-bar").style.width = `${(opts.progress[0] / opts.progress[1]) * 100}%`));
  } else prog.classList.add("hidden");

  $("q-double-banner").classList.toggle("hidden", !opts.isDouble);

  const text = $("q-text");
  text.textContent = q.q;
  text.classList.remove("enter"); void text.offsetWidth; text.classList.add("enter");

  // figura: riavvia l'animazione d'ingresso
  const media = $("q-media");
  media.style.animation = "none"; void media.offsetWidth; media.style.animation = "";
  loadQuestionImage(q, Q.token);

  // risposte: rimescolate a ogni presentazione (Vero/Falso restano in ordine)
  const correctIdx = q.answer ?? 0;
  const base = q.options.map((t, i) => ({ t, ok: i === correctIdx }));
  const isTF = q.options.length === 2 && q.options[0] === "Vero";
  if (isTF) Q.options = base;
  else {
    let opts2, tries = 0;
    do { opts2 = shuffle(base); tries++; } while (opts2.findIndex((o) => o.ok) === lastCorrectPos && tries < 8);
    Q.options = opts2;
  }
  lastCorrectPos = Q.options.findIndex((o) => o.ok);

  const grid = $("q-options");
  grid.classList.toggle("tf", isTF);
  grid.classList.toggle("short", !isTF && Q.options.every((o) => o.t.length <= 16));
  grid.innerHTML = Q.options.map((o, i) => `
    <button type="button" class="option-btn stagger-item" style="--i:${i + 3}" data-i="${i}">
      <span class="opt-key">${"ABCD"[i] || i + 1}</span><span class="opt-text">${esc(o.t)}</span>
    </button>`).join("");
  grid.querySelectorAll(".option-btn").forEach((b) => b.addEventListener("click", () => selectChoice(+b.dataset.i)));

  const pw = $("q-powerups");
  if (opts.powerups) {
    pw.classList.remove("hidden");
    $("pw-fifty").disabled = !opts.powerups.fifty || isTF;
    $("pw-time").disabled = !opts.powerups.time || ((opts.timer != null ? opts.timer : +$("timer-setting").value) === 0 && !opts.blitz);
  } else pw.classList.add("hidden");

  $("q-feedback").classList.add("hidden");
  $("q-credit").classList.add("hidden");
  $("question-stage").classList.remove("shake");

  showScreen("question-screen");
  SFX.whoosh();
  startTimer();
}

async function loadQuestionImage(q, token) {
  const media = $("q-media"), img = $("q-img");
  const [c1, c2] = q.color || RARITY[0];
  media.style.setProperty("--cat1", c1);
  media.style.setProperty("--cat2", c2);
  $("q-fallback").innerHTML = `<span class="fb-mark">?</span><span class="fb-cat">${esc(q.category || "")}</span><span class="fb-pts">${q.diff || ""}</span>`;
  img.onload = img.onerror = null;
  if (q.music) {
    media.className = "question-media music";
    $("q-music-pack").textContent = q.category || "";
    prepareSong(q, token);
    return;
  }
  media.className = "question-media loading";
  img.removeAttribute("src");
  img.alt = "";

  const src = await resolveImage(q);
  if (!Q || Q.token !== token) return;
  if (!src) { media.className = "question-media no-img"; return; }
  img.onload = () => { if (Q && Q.token === token) { media.className = "question-media loaded"; Q.imgLoaded = true; } };
  img.onerror = () => { if (Q && Q.token === token) media.className = "question-media no-img"; };
  img.alt = q.img ? `Foto: ${q.img}` : "Immagine della domanda";
  img.decoding = "async";
  img.src = src;
}

function renderLives(lives) {
  const el = $("q-lives");
  if (!lives) { el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  el.innerHTML = Array.from({ length: lives.max }, (_, i) => `<i class="${i < lives.left ? "" : "lost"}"></i>`).join("");
}

function setCombo(mult) {
  const c = $("q-combo");
  if (mult > 1) {
    const txt = `COMBO x${mult}`;
    if (c.textContent !== txt || c.classList.contains("hidden")) {
      c.textContent = txt;
      c.classList.remove("hidden");
      c.style.animation = "none"; void c.offsetWidth; c.style.animation = "";
    }
  } else c.classList.add("hidden");
}

// ---------- TIMER ----------
function renderTimer() {
  const total = Q ? Q.timerTotal : 1;
  $("q-timer").textContent = timeLeft;
  $("q-timer-ring").style.strokeDashoffset = RING_LEN * (1 - Math.max(0, timeLeft) / total);
}
function startTimer() {
  stopTimer();
  const setting = Q && Q.opts.timer != null ? Q.opts.timer : +$("timer-setting").value;
  const ring = $("q-timer-ring");
  ring.style.strokeDasharray = RING_LEN;
  $("q-timer-wrap").classList.remove("urgent");
  if (Q && Q.opts.blitz) return startBlitzTimer();
  if (!setting) {
    timeLeft = 0;
    $("q-timer").textContent = "∞";
    ring.style.strokeDashoffset = 0;
    return;
  }
  Q.timerTotal = setting;
  timeLeft = setting;
  ring.style.transition = "none";
  renderTimer();
  void ring.offsetWidth;
  ring.style.transition = "";
  timerInterval = setInterval(() => {
    timeLeft--;
    renderTimer();
    if (timeLeft <= 5 && timeLeft > 0) { $("q-timer-wrap").classList.add("urgent"); SFX.tick(); }
    if (timeLeft <= 0) { stopTimer(); onTimeout(); }
  }, 1000);
}
// Blitz: un solo conto alla rovescia per tutta la partita
function startBlitzTimer() {
  const b = Q.opts.blitz;
  Q.timerTotal = b.total;
  const tick = () => {
    timeLeft = Math.max(0, Math.ceil((b.end() - Date.now()) / 1000));
    renderTimer();
    $("q-timer-wrap").classList.toggle("urgent", timeLeft <= 10 && timeLeft > 0);
    if (timeLeft <= 0) { stopTimer(); b.onExpire(); }
  };
  tick();
  if (timeLeft > 0) timerInterval = setInterval(tick, 250);
}
function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  $("q-timer-wrap").classList.remove("urgent");
}

// ---------- POWER-UP (solo Singolo) ----------
function usePowerFifty() {
  if (!Q || Q.answered || !Q.opts.powerups || !Q.opts.powerups.fifty) return;
  Q.opts.powerups.fifty = false;
  $("pw-fifty").disabled = true;
  const btns = [...$("q-options").children];
  const wrong = shuffle(btns.filter((b) => !Q.options[+b.dataset.i].ok)).slice(0, 2);
  wrong.forEach((b, k) => setTimeout(() => { b.classList.add("eliminated"); b.disabled = true; SFX.click(); }, k * 180));
}
function usePowerTime() {
  if (!Q || Q.answered || !Q.opts.powerups || !Q.opts.powerups.time || !timerInterval) return;
  Q.opts.powerups.time = false;
  $("pw-time").disabled = true;
  if (Q.opts.blitz) { Q.opts.blitz.addTime(10000); SFX.coin(); return; }
  timeLeft += 10;
  Q.timerTotal = Math.max(Q.timerTotal, timeLeft);
  $("q-timer-wrap").classList.remove("urgent");
  renderTimer();
  SFX.coin();
}

// ---------- RISPOSTA ----------
async function selectChoice(i) {
  if (!Q || Q.answered) return;
  Q.answered = true;
  const tl = timerInterval && !Q.opts.blitz ? timeLeft : 0;
  stopTimer();
  const token = Q.token;
  const btns = [...$("q-options").children];
  btns.forEach((b) => (b.disabled = true));
  $("pw-fifty").disabled = true; $("pw-time").disabled = true;
  const chosen = btns[i];
  chosen.classList.add("picked");
  playClickFx(chosen, Q.opts.fx || "shock");

  await sleep(REDUCED ? 120 : 700);   // un attimo di suspense
  if (!Q || Q.token !== token) return;

  const ok = Q.options[i].ok;
  chosen.classList.remove("picked");
  btns.forEach((b, j) => {
    if (Q.options[j].ok) b.classList.add("correct");
    else if (j === i) b.classList.add("wrong");
    else if (!b.classList.contains("eliminated")) b.classList.add("dim");
  });
  resolveAnswer(ok, false, chosen, tl);
}

function onTimeout() {
  if (!Q || Q.answered) return;
  Q.answered = true;
  const btns = [...$("q-options").children];
  btns.forEach((b, j) => { b.disabled = true; if (Q.options[j].ok) b.classList.add("correct"); else b.classList.add("dim"); });
  $("pw-fifty").disabled = true; $("pw-time").disabled = true;
  resolveAnswer(false, true, $("q-timer-wrap"), 0);
}

function resolveAnswer(ok, timeout, originEl, tl) {
  const speedBonus = ok && tl > 0 ? tl * 2 : 0;
  const prevScore = +$("q-score").textContent || 0;
  const res = Q.opts.onResolve(ok, speedBonus) || { delta: 0, total: prevScore, lines: [] };

  if (ok) {
    SFX.correct();
    vibrate(30);
    screenFlash("good");
    burstFromEl(originEl, 60);
  } else {
    SFX.wrong();
    vibrate([60, 40, 60]);
    screenFlash("bad");
    const stage = $("question-stage");
    stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
  }

  const scoreEl = $("q-score");
  if (res.delta) {
    floatPoints(originEl, scoreEl, res.delta, () => {
      animateNumber(scoreEl, prevScore, res.total, 600);
      bumpEl(scoreEl);
      if (res.delta > 0) SFX.coin();
    });
  } else scoreEl.textContent = res.total;
  setCombo(res.combo || 1);
  if (res.lives) renderLives(res.lives);

  // credito foto (dopo la risposta, così il link non svela la soluzione)
  const credit = $("q-credit");
  if (Q.song && Q.song.link) {
    credit.innerHTML = `<a href="${esc(Q.song.link)}" target="_blank" rel="noopener">Anteprima: Apple Music</a>`;
    credit.classList.remove("hidden");
  } else if (Q.imgLoaded && !Q.q.image && Q.q.img) {
    credit.innerHTML = `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(Q.q.img.replace(/ /g, "_"))}" target="_blank" rel="noopener">Foto: Wikipedia / Wikimedia Commons</a>`;
    credit.classList.remove("hidden");
  }

  const correctText = Q.options.find((o) => o.ok).t;
  const fb = $("q-feedback");
  const title = ok
    ? pickNoRepeat("fb-ok", ["Esatta!", "Centro!", "Grande!", "Perfetta!", "Che aura!", "Clutch!", "W!", "Easy!", "Cervellone!"])
    : timeout ? pickNoRepeat("fb-time", ["Tempo scaduto!", "Troppo lento!", "AFK?"])
    : pickNoRepeat("fb-ko", ["Sbagliata!", "Mancata!", "Nooo!", "Skill issue", "Quasi!", "Ahia!", "Era facile..."]);
  const deltaTxt = res.delta ? `<div class="fb-answer">${res.delta > 0 ? "+" : ""}${res.delta} punti</div>` : "";
  fb.className = `feedback-panel ${ok ? "good" : "bad"}`;
  fb.innerHTML = `
    <div class="fb-title">${title}</div>
    ${ok ? "" : `<div class="fb-answer">Risposta giusta: ${esc(correctText)}</div>`}
    ${deltaTxt}
    ${res.lines && res.lines.length ? `<div class="fb-lines">${res.lines.map((l, i) => `<span style="--i:${i}">${esc(l)}</span>`).join("")}</div>` : ""}
    ${Q.q.explanation ? `<div class="fb-expl">${esc(Q.q.explanation)}</div>` : ""}
    <button type="button" class="btn-primary" id="continue-btn">Continua</button>
    ${onlineEnabled() ? `<button type="button" class="fb-report" onclick="openReport()">Segnala errore</button>` : ""}`;
  $("continue-btn").addEventListener("click", continueAfterQuestion);
  document.body.classList.add("fb-open");
  const correctBtn = [...$("q-options").children].find((b, j) => Q.options[j].ok);
  setTimeout(() => {
    if (fb.classList.contains("hidden")) return;
    // su telefono il pannello è fisso in basso: si porta in vista la risposta giusta
    if (isMobile()) correctBtn && correctBtn.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
    else fb.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "nearest" });
  }, 250);
  if (Q.opts.blitz) { const tok = Q.token; setTimeout(() => { if (Q && Q.token === tok && !$("report-modal").classList.contains("open")) continueAfterQuestion(); }, (ok ? 900 : 1500) + (Q.q.explanation ? 1200 : 0)); }
}

function continueAfterQuestion() {
  if (!Q || !Q.answered || Q.continued) return;   // niente doppi tocchi
  Q.continued = true;
  stopSong();
  document.body.classList.remove("fb-open");
  SFX.click();
  const next = Q.opts.onContinue;
  next && next();
}

// Tastiera: 1-4 / A-D per rispondere, Invio per continuare
document.addEventListener("keydown", (e) => {
  if (!$("question-screen").classList.contains("active") || !Q) return;
  if (e.target.matches("input, textarea")) return;
  const k = e.key.toLowerCase();
  if (!Q.answered) {
    const idx = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
    if (idx >= 0 && idx < Q.options.length) {
      const b = $("q-options").children[idx];
      if (b && !b.disabled) selectChoice(idx);
    }
  } else if (k === "enter" || k === " ") {
    e.preventDefault();
    continueAfterQuestion();
  }
});

// =========================================================
// 1. SINGOLO e 4. MUSIC CHALLENGE (stesso motore, 3 modalità)
// =========================================================
let singleState = {};
let singleMode = "classic";
let musicMode = "classic";
const BLITZ_SECONDS = 60;

const MODE_INFO = {
  classic: { name: "Classica", desc: () => `${$("rounds-setting").value} domande` },
  survival: { name: "Survival", desc: () => "3 vite" },
  blitz: { name: "Blitz", desc: () => `${BLITZ_SECONDS} secondi` },
};
const modeKey = (music, mode) => `${music ? "music" : "single"}_${mode}`;
const modeLabel = (key) => {
  const [kind, mode] = key.split("_");
  return `${kind === "music" ? "Music" : "Singolo"} · ${MODE_INFO[mode] ? MODE_INFO[mode].name : mode}`;
};

function defaultName() { return saveData.playerName || localStorage.getItem("nexus_last_name") || "Giocatore 1"; }

function modePickerHtml(current) {
  return `<div class="mode-pick">${Object.entries(MODE_INFO).map(([k, m], i) => `
    <button type="button" class="preset-btn stagger-item ${k === current ? "active" : ""}" style="--i:${i}" data-mode="${k}">
      <span>${m.name}</span><small>${m.desc()}</small>
    </button>`).join("")}</div>`;
}
function bindModePicker(onPick) {
  document.querySelectorAll(".mode-pick .preset-btn").forEach((b) => b.addEventListener("click", () => {
    onPick(b.dataset.mode);
    document.querySelectorAll(".mode-pick .preset-btn").forEach((x) => x.classList.toggle("active", x === b));
    SFX.click();
  }));
}

// ---------- FILTRO DIFFICOLTÀ ----------
let setupCats = [], setupMusicCats = [];
function curDiffs() {
  const d = (saveData.diffs || []).filter((x) => [1, 2, 3].includes(x));
  return d.length ? d : [1, 2, 3];
}
function diffPickerHtml() {
  const on = curDiffs();
  return `<div class="chip-row diff-picker" id="diff-picker">${[1, 2, 3].map((d) =>
    `<button type="button" class="chip-btn diff-${d} ${on.includes(d) ? "on" : ""}" data-d="${d}">${LEVEL_NAMES[d]}</button>`).join("")}</div>`;
}
function bindDiffPicker(cats, section) {
  const box = $("diff-picker");
  box.querySelectorAll(".chip-btn").forEach((b) => b.addEventListener("click", () => {
    const d = +b.dataset.d;
    let cur = curDiffs();
    cur = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort();
    if (!cur.length) { toast("Lascia almeno una difficoltà", "warn"); return; }
    saveData.diffs = cur;
    persist();
    SFX.click();
    box.querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", cur.includes(+x.dataset.d)));
    document.querySelectorAll(".cat-tile small").forEach((el, i) => { if (cats[i]) el.textContent = Bank.count(cats[i], cur, section); });
  }));
}

function setupSingle() {
  SFX.click();
  musicActive = false;
  $("setup-title").textContent = "Partita singola";
  let last = [];
  try { last = JSON.parse(localStorage.getItem("nexus_single_cats")) || []; } catch (e) {}
  setupCats = Bank.cats("quiz");
  const names = setupCats.map((c) => c.category);
  last = last.filter((n) => names.includes(n));
  const initial = last.length ? last : names;
  const cats = setupCats.map((c, idx) => `
    <label class="cat-tile stagger-item" style="--i:${idx + 3};${catStyle(c)}">
      <input type="checkbox" class="cat-check" value="${idx}" ${initial.includes(c.category) ? "checked" : ""}>
      <span><b></b>${esc(c.category)}<small>${Bank.count(c, curDiffs(), "quiz")}</small></span>
    </label>`).join("");
  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <span class="setting-label">Nome giocatore</span>
      <input type="text" id="single-player-name" maxlength="20" value="${esc(defaultName())}">
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <span class="setting-label">Modalità</span>
      ${modePickerHtml(singleMode)}
    </div>
    <div class="setup-group stagger-item" style="--i:2">
      <span class="setting-label">Difficoltà</span>
      ${diffPickerHtml()}
    </div>
    <div class="setup-group stagger-item" style="--i:2">
      <div class="picker-head">
        <span class="setting-label">Argomenti</span>
        <span class="picker-tools">
          <button type="button" class="chip-btn" onclick="toggleAllCats(true)">Tutti</button>
          <button type="button" class="chip-btn" onclick="toggleAllCats(false)">Nessuno</button>
        </span>
      </div>
      <div class="cat-checkboxes">${cats}</div>
    </div>`;
  bindModePicker((m) => (singleMode = m));
  bindDiffPicker(setupCats, "quiz");
  $("start-game-btn").onclick = startSingle;
  showScreen("setup-screen");
}

function toggleAllCats(on) {
  document.querySelectorAll(".cat-check").forEach((el) => (el.checked = on));
  SFX.click();
}

// Prepara le domande per una partita da più categorie
// opts.fresh: domande già scelte dal server (niente filtro locale delle già viste)
function buildRun(cats, mode, rounds, opts = {}) {
  const unused = (cat) => cat.questions.filter((q) => opts.fresh || !saveData.usedIds.includes(q.id)).map((q) => withMeta(q, cat));
  const need = mode === "classic" ? rounds : 12;
  let pool = cats.flatMap(unused);
  if (pool.length < need && !opts.fresh) {
    cats.forEach((c) => resetCategory(c, true));
    const recent = new Set(saveData.recent);
    pool = cats.flatMap(unused);
    const fresh = pool.filter((q) => !recent.has(q.id));
    if (fresh.length >= need) pool = fresh;
  }
  pool = shuffle(pool);
  const byDiff = {};
  pool.forEach((q) => (byDiff[q.diff] = byDiff[q.diff] || []).push(q));
  const take = (d, n) => (byDiff[d] || []).splice(0, n);
  const levels = [100, 200, 300, 400, 500];
  let out;
  if (mode === "classic") {
    // stessa quantità di domande per ogni fascia, dalla più facile alla più difficile
    const per = Math.ceil(rounds / levels.length);
    out = levels.flatMap((d) => take(d, per));
    const rest = levels.flatMap((d) => byDiff[d] || []);
    while (out.length < rounds && rest.length) out.push(rest.shift());
    // se avanza, si tolgono domande dalle fasce centrali per tenere sia le facili sia le difficili
    while (out.length > rounds) {
      const mid = out.findIndex((q) => q.diff === 300) >= 0 ? 300 : out.findIndex((q) => q.diff === 200) >= 0 ? 200 : 400;
      const i = out.findIndex((q) => q.diff === mid);
      out.splice(i >= 0 ? i : out.length - 1, 1);
    }
    // difficoltà crescente ma con fasce vicine mescolate: ogni partita parte in modo diverso
    const key = new Map(out.map((q) => [q, q.diff + Math.random() * 160]));
    out.sort((x, y) => key.get(x) - key.get(y));
  } else if (mode === "survival") {
    // rampa: si parte facili e si arriva presto alle domande da 400-500
    out = [...shuffle([...take(100, 3), ...take(200, 3)]), ...shuffle([...take(300, 4), ...take(400, 5)])];
    out.push(...shuffle([...take(500, 999), ...take(400, 999)]));
    out.push(...shuffle([...take(300, 999), ...take(200, 999), ...take(100, 999)]));
  } else {
    out = pool; // Blitz: mix casuale
  }
  return spreadCategories(out);
}

// domande dal server se c'è la banca online, altrimenti dai file del gioco
async function runQuestions(cats, mode, rounds, diffs, music, withPlayer = null) {
  if (Bank.remote) {
    try {
      const qs = await Bank.run(cats, mode, rounds, diffs, music ? "music" : "quiz", withPlayer);
      if (qs && qs.length) return { questions: qs, remote: true };
    } catch (e) { /* rete giù: file locali */ }
  }
  const lv = diffs && diffs.length ? diffs : [1, 2, 3];
  const local = cats.map((c) => (music ? MUSIC : QUIZ_DATA).find((x) => x.category === c.category)).filter(Boolean)
    .map((c) => (lv.length === 3 ? c : { category: c.category, questions: c.questions.filter((q) => lv.includes(levelOf(q))) }))
    .filter((c) => c.questions.length);
  return { questions: buildRun(local, mode, rounds), remote: false };
}

async function startRun({ name, cats, mode, music, diffs }) {
  const rounds = +$("rounds-setting").value;
  const fx = mode === "blitz" ? "electric" : mode === "survival" ? "swords" : music ? "wave" : "shock";
  const sub = music ? `Music Challenge · ${cats.length === 1 ? cats[0].category : "Sfida mista"}` : `Partita singola · ${cats.length >= 10 ? "tutti gli argomenti" : cats.length + (cats.length === 1 ? " argomento" : " argomenti")}`;
  // caricamento e scelta delle domande in parallelo: nessuna attesa in più
  const [got] = await Promise.all([runQuestions(cats, mode, rounds, diffs, music), showLoading(MODE_INFO[mode].name, sub, music ? "music" : mode, fx)]);
  const questions = got.questions;
  if (!questions.length) return toast("Nessuna domanda disponibile con questi filtri", "warn");
  setPlayerName(name, false);
  trackStart("single");
  singleState = {
    player: name, questions, index: 0, score: 0, correct: 0, answered: 0, streak: 0, bestStreak: 0,
    powers: { fifty: true, time: true }, mode, music, categories: cats, diffs, remote: got.remote, refill: null,
    lives: mode === "survival" ? { max: 3, left: 3 } : null,
    blitzEnd: 0, over: false,
  };
  if (!music) prefetchImages(questions.slice(0, 6));
  else questions.slice(0, 2).forEach(prefetchSong);
  if (mode === "blitz") singleState.blitzEnd = Date.now() + BLITZ_SECONDS * 1000 + 600;
  askNextSingle();
}

function startSingle() {
  const name = ($("single-player-name").value || "").trim() || "Giocatore 1";
  const selected = [...document.querySelectorAll(".cat-check:checked")].map((el) => setupCats[+el.value]);
  if (!selected.length) return toast("Scegli almeno un argomento", "warn");
  try { localStorage.setItem("nexus_single_cats", JSON.stringify(selected.map((c) => c.category))); } catch (e) {}
  $("result-again-btn").onclick = setupSingle;
  $("result-again-btn").textContent = "Rigioca";
  startRun({ name, cats: selected, mode: singleMode, music: false, diffs: curDiffs() });
}

function remoteTopUp(s) {
  if (!s.refill) {
    s.refill = Bank.more(s).catch(() => []).then((more) => {
      const have = new Set(s.questions.map((q) => q.id));
      s.questions.push(...more.filter((q) => !have.has(q.id)));
      s.refill = null;
    });
  }
  return s.refill;
}

const comboMult = (streak) => (streak >= 5 ? 2 : streak >= 3 ? 1.5 : 1);

function askNextSingle() {
  const s = singleState;
  if (s.over) return;
  // Survival e Blitz con la banca online: si chiedono altre domande prima di finirle
  if (s.remote && s.mode !== "classic" && s.index >= s.questions.length - 5) remoteTopUp(s);
  if (s.index >= s.questions.length) {
    if (s.remote && s.mode !== "classic" && !(s.lives && s.lives.left <= 0)) {
      remoteTopUp(s).then(() => { if (s.over || singleState !== s) return; if (s.index < s.questions.length) askNextSingle(); else finishSingle(); });
      return;
    }
    // in Survival e Blitz, finite le domande si ricomincia il giro
    if (s.mode !== "classic" && !(s.lives && s.lives.left <= 0)) {
      const more = buildRun(s.categories, s.mode, 0).filter((q) => !s.questions.slice(-10).some((x) => x.id === q.id));
      if (more.length) { s.questions.push(...more); }
      else return finishSingle();
    } else return finishSingle();
  }
  const q = s.questions[s.index];
  if (s.music) prefetchSong(s.questions[s.index + 1]);
  else if (s.index % 4 === 0) prefetchImages(s.questions.slice(s.index + 1, s.index + 5));
  presentQuestion(q, {
    label: q.category,
    points: q.diff,
    playerName: s.player,
    score: s.score,
    combo: comboMult(s.streak),
    progress: s.mode === "classic" ? [s.index + 1, s.questions.length] : null,
    powerups: s.powers,
    lives: s.lives,
    fx: s.mode === "blitz" ? "electric" : s.mode === "survival" ? "swords" : s.music ? "wave" : "shock",
    blitz: s.mode === "blitz" ? {
      total: BLITZ_SECONDS,
      end: () => s.blitzEnd,
      addTime: (ms) => { s.blitzEnd += ms; },
      onExpire: () => { if (Q && !Q.answered) { Q.answered = true; [...$("q-options").children].forEach((b) => (b.disabled = true)); } finishSingle(); },
    } : null,
    onResolve(ok, bonus) {
      s.answered++;
      trackAnswer(q.category, ok);
      if (!ok) {
        const lost = s.streak >= 3;
        s.streak = 0;
        const lines = lost ? ["Combo persa"] : [];
        if (s.lives) { s.lives.left--; lines.push(s.lives.left > 0 ? `Vite rimaste: ${s.lives.left}` : "Vite finite"); }
        return { delta: 0, total: s.score, combo: 1, lines, lives: s.lives };
      }
      s.streak++;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.correct++;
      const mult = comboMult(s.streak);
      const delta = Math.round((q.diff + bonus) * mult);
      s.score += delta;
      const lines = [`Base +${q.diff}`];
      if (bonus) lines.push(`Rapidità +${bonus}`);
      if (mult > 1) lines.push(`Combo x${mult}`);
      lines.push(`Serie ${s.streak}`);
      return { delta, total: s.score, combo: mult, lines };
    },
    onContinue() {
      s.index++;
      if (s.lives && s.lives.left <= 0) return finishSingle();
      if (s.mode === "blitz" && Date.now() >= s.blitzEnd) return finishSingle();
      askNextSingle();
    },
  });
}

// stelline: oltre il 50% di risposte giuste 1, dall'80% 2, tutte giuste 3
function starsFor(correct, total) {
  if (!total) return 0;
  const r = correct / total;
  return correct === total ? 3 : r >= 0.8 ? 2 : r > 0.5 ? 1 : 0;
}
const STAR_PATH = "M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36 Z";
function starsHtml(n, ratio) {
  const pct = Math.round((ratio || 0) * 100);
  return `<div class="result-stars" aria-label="${n} stelle su 3">${[0, 1, 2].map((i) => `
    <svg class="rstar ${i < n ? "on" : ""} ${i === 1 ? "mid" : ""}" style="--i:${i}" viewBox="0 0 100 100" aria-hidden="true">
      <path d="${STAR_PATH}" class="rs-back"/><path d="${STAR_PATH}" class="rs-fill"/></svg>`).join("")}
    <div class="rstar-pct">${pct}% giuste</div></div>`;
}
function playStars(n) {
  for (let i = 0; i < n; i++) setTimeout(() => { SFX.coin(); const el = document.querySelectorAll(".rstar.on")[i]; if (el) burstFromEl(el, 14); }, 700 + i * 380);
}
function setResultMark(text, kind) {
  const el = $("result-trophy");
  el.textContent = text;
  el.className = `result-trophy ${kind}`;
}

// ---------- CLASSIFICA ONLINE (Supabase: open source, piano gratuito) ----------
const ONLINE = typeof ONLINE_CONFIG !== "undefined" ? ONLINE_CONFIG : {};
const SB_URL = String(ONLINE.supabaseUrl || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
const SB_KEY = String(ONLINE.supabaseAnonKey || "").trim();
const onlineEnabled = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(SB_URL) && SB_KEY.length > 20;
// Funziona sia con la vecchia chiave "anon" (JWT) sia con la nuova "publishable" (sb_publishable_...)
const sbHeaders = () => Object.assign({ apikey: SB_KEY, "Content-Type": "application/json" }, SB_KEY.startsWith("eyJ") ? { Authorization: `Bearer ${SB_KEY}` } : {});
function playerId() {
  if (!saveData.playerId || !/^p[a-z0-9]{6,40}$/.test(saveData.playerId)) {
    saveData.playerId = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    persist();
  }
  return saveData.playerId;
}
async function sbGet(path) {
  const res = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: sbHeaders(), cache: "no-store" });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}
async function sbRpc(fn, body) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: sbHeaders(), body: JSON.stringify(body) });
  if (!res.ok) {
    let msg = String(res.status);
    try { const j = await res.json(); msg = [res.status, j.code, j.message].filter(Boolean).join(" "); } catch (e) {}
    throw new Error(msg);
  }
  return res.json();
}
// Profilo online: nome + parola segreta. Stessa coppia su un altro dispositivo = stesso giocatore.
async function claimProfile(name, secret, legacy) {
  const body = { p_name: name, p_secret: secret, p_player: playerId() };
  if (legacy) body.p_legacy = legacy;
  const id = await sbRpc("claim_name", body);
  if (typeof id !== "string" || !/^p[a-z0-9]{6,40}$/.test(id)) throw new Error("BAD_ID");
  return id;
}

// La password non viaggia e non resta salvata: si usa il suo hash SHA-256
// (legato allo username, così due password uguali danno hash diversi).
async function hashSecret(name, password) {
  if (!(window.crypto && crypto.subtle)) throw new Error("NO_CRYPTO");
  const data = new TextEncoder().encode(`nexus-arena|${String(name).trim().toLowerCase()}|${password}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return "h1_" + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const isHashed = (s) => typeof s === "string" && s.startsWith("h1_");

// Accesso con hash; gli account nati prima dell'hash si aggiornano da soli (una volta sola)
async function loginWithPassword(name, password) {
  const hash = await hashSecret(name, password);
  try {
    return { id: await claimProfile(name, hash), secret: hash };
  } catch (e) {
    if (!/WRONG_SECRET/.test(e.message)) throw e;
  }
  try {
    return { id: await claimProfile(name, hash, password), secret: hash };
  } catch (e) {
    // database non ancora aggiornato allo Step 1: si entra alla vecchia maniera
    if (/PGRST202|^404/.test(e.message)) return { id: await claimProfile(name, password), secret: password };
    throw e;
  }
}

// all'avvio: chi ha ancora la password in chiaro nel telefono passa all'hash
async function migrateSecret() {
  if (!onlineEnabled() || !saveData.secret || isHashed(saveData.secret) || saveData.guest || !saveData.playerName) return;
  try {
    const r = await loginWithPassword(saveData.playerName, saveData.secret);
    if (isHashed(r.secret)) {
      saveData.secret = r.secret;
      saveData.playerId = r.id;
      persist();
    }
  } catch (e) { /* si riprova al prossimo avvio */ }
}
let lbScope = "sempre";   // "sempre" oppure "settimana"
async function onlineTop(key, limit = 20, scope = "sempre") {
  if (!onlineEnabled()) return null;
  try {
    if (key === "streak") {
      const rows = await sbRpc("streak_board", { p_scope: scope, p_limit: limit });
      return rows.map((r) => ({ id: r.id, name: r.name, score: r.score }));
    }
    if (scope === "settimana" && key !== "wins") {
      const rows = await sbRpc("weekly_board", { p_mode: key, p_limit: limit });
      return rows.map((r) => ({ id: r.id, name: r.name, score: r.score, date: r.at }));
    }
    if (key === "wins") {
      const rows = await sbGet(`wins?select=name,wins,updated_at&order=wins.desc,updated_at.asc&limit=${limit}`);
      return rows.map((r) => ({ id: "n:" + r.name, name: r.name, score: r.wins, date: r.updated_at }));
    }
    const rows = await sbGet(`scores?select=player_id,name,score,updated_at&mode=eq.${encodeURIComponent(key)}&order=score.desc,updated_at.asc&limit=${limit}`);
    return rows.map((r) => ({ id: r.player_id, name: r.name, score: r.score, date: r.updated_at }));
  } catch (e) { return null; }
}
// Salva il punteggio: online resta sempre il record migliore di questo dispositivo
async function onlineSubmit(key, name, score, streak = 0) {
  if (!onlineEnabled() || score <= 0) return null;
  try {
    if (saveData.guest) return { error: "guest" };
    if (!saveData.secret) return { error: "secret" };
    let best, week = null;
    const auth = { p_name: saveData.playerName, p_secret: saveData.secret, p_mode: key, p_score: Math.round(score) };
    try {
      const r = await sbRpc("submit_score_v3", { ...auth, p_streak: streak });
      best = r.best;
      week = r.week_best;
    } catch (e) {
      if (/WRONG_SECRET/.test(e.message)) return { error: "secret" };
      if (!/PGRST202|^404/.test(e.message)) throw e;
      best = await sbRpc("submit_score_v2", auth);    // database non ancora allo Step 1
    }
    const list = await onlineTop(key, 100);
    const pos = list ? list.findIndex((e) => e.id === playerId()) + 1 : 0;
    return { kept: +best > score, best: +best, pos: pos > 0 ? pos : null };
  } catch (e) { return null; }
}
function onlineReady() { return onlineEnabled() && !saveData.guest && !!saveData.secret && !!saveData.playerName; }
async function onlineGameStats(cats, seconds) {
  if (!onlineReady()) return;
  try { await sbRpc("add_game_stats", { p_name: saveData.playerName, p_secret: saveData.secret, p_stats: cats, p_seconds: seconds }); } catch (e) {}
}
async function onlineAddWin(name) {
  if (!onlineEnabled() || !name || (saveData.guest && name === saveData.playerName)) return;
  try { await sbRpc("add_win", { p_name: name }); } catch (e) {}
}

// ---------- PAGINA CLASSIFICHE CON PREMIAZIONE ----------
const BOARD_KEYS = ["single_classic", "single_survival", "single_blitz", "music_classic", "music_survival", "music_blitz", "streak", "wins", "players", "topics"];
const SCOPED_KEYS = (k) => k !== "wins" && !STATS_KEYS.has(k);
const STATS_KEYS = new Set(["players", "topics"]);
let lbKey = "single_classic";
let ceremonyToken = 0;
const boardLabel = (k) => (k === "streak" ? "Serie migliore" : k === "wins" ? "Vittorie" : k === "players" ? "Giocatori" : k === "topics" ? "Argomenti" : modeLabel(k));
const initials = (n) => String(n || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";

function openLeaderboard(key) {
  closeModals(false);
  if (key && BOARD_KEYS.includes(key)) lbKey = key;
  $("lb-tabs").innerHTML = BOARD_KEYS.map((k) => `<button type="button" class="chip-btn ${k === lbKey ? "on" : ""}" data-k="${k}">${esc(boardLabel(k))}</button>`).join("");
  $("lb-tabs").querySelectorAll(".chip-btn").forEach((b) => b.addEventListener("click", () => {
    if (lbKey === b.dataset.k) return;
    lbKey = b.dataset.k;
    $("lb-tabs").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x === b));
    SFX.click();
    renderLeaderboardPage(true);
  }));
  $("lb-scope").innerHTML = [["sempre", "Di sempre"], ["settimana", "Questa settimana"]].map(([k, l]) =>
    `<button type="button" class="chip-btn ${k === lbScope ? "on" : ""}" data-scope="${k}">${l}</button>`).join("");
  $("lb-scope").querySelectorAll(".chip-btn").forEach((b) => b.addEventListener("click", () => {
    if (lbScope === b.dataset.scope) return;
    lbScope = b.dataset.scope;
    $("lb-scope").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x === b));
    SFX.click();
    renderLeaderboardPage(true);
  }));
  musicActive = false;
  showScreen("leaderboard-screen");
  updateNavIndicator(1);
  renderLbFooter();
  renderLeaderboardPage(true);
}
const openStatsModal = () => openLeaderboard();

function podiumHtml(top, me) {
  return [1, 0, 2].map((i) => {
    const e = top[i];
    const rank = i + 1;
    const isMe = e && (e.id === me || (lbKey === "wins" && e.name === saveData.playerName));
    return `<div class="podium-col p${rank}">
      <div class="podium-player ${e ? "" : "empty"} ${isMe ? "me" : ""}">
        <div class="avatar">${e ? esc(initials(e.name)) : "?"}</div>
        <div class="p-name">${e ? esc(e.name) : "Libero"}</div>
        <div class="p-score">${e ? e.score + (lbKey === "wins" ? ` <small>${e.score === 1 ? "vittoria" : "vittorie"}</small>` : lbKey === "streak" ? " <small>di fila</small>" : "") : "&nbsp;"}</div>
      </div>
      <div class="podium-block"><span>${rank}</span></div>
    </div>`;
  }).join("");
}

// premiazione: ogni volta una regia diversa (mai la stessa due volte di fila)
const CINE = {
  spot:    { champ: 2100, rest: 2.3, notes: [[300, 392], [800, 494], [1300, 587]] },
  curtain: { champ: 2700, rest: 2.9, notes: [[200, 330], [700, 330], [1200, 330], [1750, 660]] },
  night:   { champ: 3100, rest: 3.3, notes: [[2300, 523], [2600, 659], [2900, 784]], fireworks: [400, 950, 1500, 2050] },
  cinema:  { champ: 4300, rest: 4.5, notes: [[700, 392], [2000, 494], [3300, 587]], captions: [[200, "Terzo posto"], [1500, "Secondo posto"], [2800, "E il campione è..."]] },
  slam:    { champ: 1800, rest: 2.0, notes: [[350, 196], [800, 220], [1300, 262]], shakes: [450, 900, 1400] },
};
function pickCine() {
  let last = "";
  try { last = localStorage.getItem("nexus_last_cine") || ""; } catch (e) {}
  const pool = Object.keys(CINE).filter((k) => k !== last);
  const v = REDUCED ? "spot" : randItem(pool);
  try { localStorage.setItem("nexus_last_cine", v); } catch (e) {}
  return v;
}
function runCine(v, tok, stage) {
  const c = CINE[v], layer = $("cine-layer");
  const alive = () => tok === ceremonyToken && $("leaderboard-screen").classList.contains("active");
  layer.innerHTML = "";
  if (v === "curtain") {
    layer.innerHTML = `<div class="curtain l"></div><div class="curtain r"></div><div class="cd-num" style="--d:0s">3</div><div class="cd-num" style="--d:.55s">2</div><div class="cd-num" style="--d:1.1s">1</div>`;
  } else if (v === "cinema") {
    layer.innerHTML = `<div class="lbox top"></div><div class="lbox bot"><span id="cine-cap"></span></div>`;
    c.captions.forEach(([t, txt]) => setTimeout(() => { const el = $("cine-cap"); if (alive() && el) { el.textContent = txt; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); } }, t));
  } else if (v === "night") {
    layer.innerHTML = `<div class="night-sky">${Array.from({ length: 26 }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 60}%;--t:${(Math.random() * 2).toFixed(2)}s"></i>`).join("")}</div>`;
    c.fireworks.forEach((t) => setTimeout(() => {
      if (!alive()) return;
      const r = stage.getBoundingClientRect();
      burst(r.left + r.width * (0.2 + Math.random() * 0.6), r.top + r.height * (0.15 + Math.random() * 0.3), 34);
      tone(180 + Math.random() * 120, 0.18, "sawtooth", 0.05);
    }, t));
  } else if (v === "slam") {
    c.shakes.forEach((t) => setTimeout(() => { if (alive()) { stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake"); } }, t));
  }
  c.notes.forEach(([t, f]) => setTimeout(() => { if (alive()) tone(f, 0.25, "triangle", 0.07); }, t));
  setTimeout(() => { if (alive()) { SFX.win(); confettiRain(1800); } }, c.champ);
  $("leaderboard-screen").style.setProperty("--rest-delay", `${c.rest}s`);
}

async function renderLeaderboardPage(replay = true) {
  const tok = ++ceremonyToken;
  const stage = $("ceremony"), status = $("lb-status");
  const statsMode = STATS_KEYS.has(lbKey);
  $("lb-scope").classList.toggle("hidden", !SCOPED_KEYS(lbKey));
  stage.classList.toggle("hidden", statsMode);
  $("lb-rest").classList.toggle("hidden", statsMode);
  $("lb-stats").classList.toggle("hidden", !statsMode);
  $("lb-replay-btn").classList.toggle("hidden", statsMode);
  if (statsMode) return renderStatsTab(tok);
  stage.classList.remove("play", ...Object.keys(CINE).map((k) => "v-" + k), "shake");
  fxClear();
  $("cine-layer").innerHTML = "";
  $("podium").innerHTML = podiumHtml([], null);
  $("lb-rest").innerHTML = "";
  if (!onlineEnabled()) {
    status.textContent = "Classifica online non collegata.";
    void stage.offsetWidth; stage.classList.add("play", "idle");
    return;
  }
  stage.classList.remove("idle");
  status.textContent = "Carico la classifica...";
  const list = await onlineTop(lbKey, 20, lbScope);
  if (tok !== ceremonyToken) return;
  if (!list) { status.textContent = "Classifica non raggiungibile. Riprova tra poco."; return; }
  status.textContent = list.length ? "" : lbScope === "settimana" && SCOPED_KEYS(lbKey) ? "Nessun punteggio questa settimana: il podio è libero." : "Nessun punteggio ancora.";
  const me = playerId();
  $("podium").innerHTML = podiumHtml(list.slice(0, 3), me);
  $("champion-banner").textContent = lbKey === "wins" ? "Re dell'arena" : lbKey === "streak" ? "Inarrestabile" : lbScope === "settimana" ? "Campione della settimana" : "Campione";
  $("lb-rest").innerHTML = list.slice(3).map((e, i) => `
    <li style="--i:${i}" class="${e.id === me ? "me" : ""}"><span class="rank">${i + 4}</span><span class="lb-name">${esc(e.name)}</span><span class="lb-score">${e.score}</span></li>`).join("");
  void stage.offsetWidth;
  stage.classList.toggle("has-champion", list.length > 0);
  const v = replay && list.length ? pickCine() : "spot";
  stage.classList.add("play", "v-" + v);
  if (replay && list.length) runCine(v, tok, stage);
  else $("leaderboard-screen").style.setProperty("--rest-delay", "0s");
}

// ---------- SCHEDE GIOCATORI E ARGOMENTI ----------
const MIN_CAT = 4; // risposte minime in un argomento per contare
function fmtTime(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}
function playerProfile(p) {
  const cats = Object.entries(p.cats || {}).map(([cat, [c, t]]) => ({ cat, c, t, r: c / t }));
  const tc = cats.reduce((a, x) => a + x.c, 0), tt = cats.reduce((a, x) => a + x.t, 0);
  const valid = cats.filter((x) => x.t >= MIN_CAT).sort((a, b) => b.r - a.r || b.t - a.t);
  let balance = null;
  if (valid.length >= 3) {
    const mean = valid.reduce((a, x) => a + x.r, 0) / valid.length;
    const sd = Math.sqrt(valid.reduce((a, x) => a + (x.r - mean) ** 2, 0) / valid.length);
    balance = Math.max(0, Math.min(100, Math.round(100 - sd * 220)));
  }
  return { ...p, acc: tt ? tc / tt : 0, answers: tt, strong: valid.slice(0, 3), weak: valid.length > 3 ? valid[valid.length - 1] : null, balance };
}
function topicLeaders(profiles) {
  const by = {};
  profiles.forEach((p) => Object.entries(p.cats || {}).forEach(([cat, [c, t]]) => {
    if (t < MIN_CAT) return;
    const r = c / t, cur = by[cat];
    if (!cur || r > cur.r || (r === cur.r && t > cur.t)) by[cat] = { name: p.name, tag: p.tag, r, t };
  }));
  return by;
}
function balancedTeams(profiles) {
  const pool = profiles.filter((p) => p.answers >= 10).slice(0, 10).sort((a, b) => b.acc - a.acc);
  if (pool.length < 4) return null;
  const A = [], B = [];
  let sa = 0, sb = 0;
  pool.forEach((p) => { if (sa <= sb) { A.push(p); sa += p.acc; } else { B.push(p); sb += p.acc; } });
  return [A, B].map((t) => ({ list: t, avg: Math.round((t.reduce((a, p) => a + p.acc, 0) / t.length) * 100) }));
}
async function renderStatsTab(tok) {
  const box = $("lb-stats"), status = $("lb-status");
  box.innerHTML = "";
  if (!onlineEnabled()) { status.textContent = "Classifica online non collegata."; return; }
  status.textContent = "Carico le statistiche...";
  let data = null;
  try { data = await sbRpc("player_board", {}); } catch (e) { data = null; }
  if (tok !== ceremonyToken) return;
  if (!Array.isArray(data)) { status.textContent = "Statistiche non disponibili: su Supabase manca lo script della Sfida RT."; return; }
  status.textContent = data.length ? "" : "Nessuna partita registrata ancora.";
  const profiles = data.map(playerProfile);
  const leaders = topicLeaders(profiles);
  const isMe = (p) => p.name.toLowerCase() === String(saveData.playerName || "").toLowerCase();
  if (lbKey === "players") {
    const crowns = (p) => Object.entries(leaders).filter(([, l]) => l.name === p.name).map(([cat]) => cat);
    box.innerHTML = profiles.map((p, i) => {
      const won = crowns(p);
      return `<article class="pcard ${isMe(p) ? "me" : ""}" style="--i:${i}">
        <header><span class="avatar">${esc(initials(p.name))}</span><div><strong>${esc(p.name)}</strong><small>#${p.tag}</small></div>
          <span class="pcard-acc">${Math.round(p.acc * 100)}%</span></header>
        <div class="pcard-nums"><span><b>${p.games}</b> partite</span><span><b>${fmtTime(p.seconds)}</b> di gioco</span><span><b>${p.answers}</b> risposte</span></div>
        ${won.length ? `<div class="pcard-line crown"><em>Domina</em>${won.map((c) => `<span class="tchip">${esc(c)}</span>`).join("")}</div>` : ""}
        ${p.strong.length ? `<div class="pcard-line"><em>Più forte</em>${p.strong.map((x) => `<span class="tchip">${esc(x.cat)} ${Math.round(x.r * 100)}%</span>`).join("")}</div>` : `<div class="pcard-line muted">Servono almeno ${MIN_CAT} risposte per argomento</div>`}
        ${p.weak ? `<div class="pcard-line"><em>Da allenare</em><span class="tchip weak">${esc(p.weak.cat)} ${Math.round(p.weak.r * 100)}%</span></div>` : ""}
        ${p.balance != null ? `<div class="pcard-bal"><em>Equilibrio</em><div class="bal-bar"><i style="width:${p.balance}%"></i></div><b>${p.balance}</b></div>` : ""}
      </article>`;
    }).join("");
    const teams = balancedTeams(profiles);
    if (teams) box.innerHTML += `<article class="pcard teams" style="--i:${profiles.length}"><header><div><strong>Squadre bilanciate</strong><small>in base alla precisione</small></div></header>
      <div class="teams-grid">${teams.map((t, i) => `<div><em>Squadra ${i ? "B" : "A"} · ${t.avg}%</em>${t.list.map((p) => `<span class="tchip">${esc(p.name)}</span>`).join("")}</div>`).join("")}</div></article>`;
  } else {
    const catList = [...Bank.cats("quiz"), ...Bank.cats("music")];
    const allCats = catList.map((c) => c.category);
    box.innerHTML = `<ol class="topic-list">${allCats.map((cat, i) => {
      const l = leaders[cat];
      const c = catList.find((x) => x.category === cat);
      return `<li style="--i:${i};${catStyle(c)}" class="${l && isMe(l) ? "me" : ""}"><span class="t-cat">${esc(cat)}</span>
        ${l ? `<span class="t-lead">${esc(l.name)}</span><span class="t-acc">${Math.round(l.r * 100)}%</span>` : `<span class="t-lead muted">Nessun re</span><span class="t-acc"></span>`}</li>`;
    }).join("")}</ol>`;
  }
}

function renderLbFooter() {
  $("lb-player-name").textContent = saveData.playerName || "?";
  $("lb-player-tag").textContent = saveData.tag && !saveData.guest ? `#${saveData.tag}` : "";
  const cycleLine = (c, i) => {
    const used = c.questions.filter((q) => saveData.usedIds.includes(q.id)).length;
    return `<li class="cat-line" style="${catStyle(c)}"><strong>${esc(c.category)}</strong> · Ciclo ${saveData.cycles[c.category] || 1} (${used}/${c.questions.length})</li>`;
  };
  $("lb-cycles").innerHTML = QUIZ_DATA.map(cycleLine).join("") + MUSIC.map(cycleLine).join("");
}

// ---------- CLASSIFICHE LOCALI ----------
function addToLeaderboard(key, name, score) {
  const list = saveData.leaderboard[key] || [];
  const entry = { name, score, date: Date.now() };
  list.push(entry);
  list.sort((a, b) => b.score - a.score || a.date - b.date);
  saveData.leaderboard[key] = list.slice(0, 10);
  persist();
  const pos = saveData.leaderboard[key].indexOf(entry);
  return pos >= 0 ? pos + 1 : null;
}
const bestOf = (key) => ((saveData.leaderboard[key] || [])[0] || {}).score || 0;

function finishSingle() {
  const s = singleState;
  if (s.over) return;
  s.over = true;
  stopTimer();
  stopSong();
  trackEnd();
  const key = modeKey(s.music, s.mode);
  const n = s.mode === "classic" ? s.questions.length : s.answered;
  const ratio = n ? s.correct / n : 0;
  let stars, won;
  if (s.mode === "survival") won = s.correct >= 10;
  else if (s.mode === "blitz") won = s.correct >= 9;
  else won = s.correct >= Math.ceil(n / 2);
  stars = starsFor(s.correct, n);
  const prevBest = bestOf(key);
  if (s.score > 0) addToLeaderboard(key, s.player, s.score); // record personale del dispositivo
  const record = s.score > prevBest;
  if (key === "single_classic" && s.score > (saveData.bestSingle || 0)) { saveData.bestSingle = s.score; persist(); }
  if (won) recordWin(s.player);

  setResultMark(won ? "#1" : "GG", won ? "win" : "lose");
  const title = won ? `Grande, ${s.player}!`
    : s.mode === "survival" ? `Sopravvissuto a ${s.correct} domande`
    : s.mode === "blitz" ? `${s.correct} risposte giuste in ${BLITZ_SECONDS} secondi`
    : "Partita finita";
  $("result-title").textContent = title;
  $("result-details").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0; text-align:center">
      <div class="result-mode">${esc(modeLabel(key))}</div>
      <div class="result-score" id="final-score">0</div>
      ${starsHtml(stars, ratio)}
      ${record && s.score > 0 ? `<span class="record-badge">Nuovo record personale!</span>` : ""}
      <div class="stat-tiles">
        <div class="stat-tile">Esatte<strong>${s.correct}/${n}</strong></div>
        <div class="stat-tile">Serie migliore<strong>${s.bestStreak}</strong></div>
        <div class="stat-tile">Record<strong>${Math.max(prevBest, s.score)}</strong></div>
      </div>
    </div>`;
  showScreen("result-screen");
  animateNumber($("final-score"), 0, s.score, 1400);
  playStars(stars);
  if (won) { SFX.win(); setTimeout(() => confettiRain(3000), 300); } else SFX.lose();
  if (onlineEnabled() && s.score > 0) {
    const box = document.createElement("div");
    box.className = "setup-group stagger-item lb-box";
    box.style.setProperty("--i", 2);
    box.innerHTML = `<span class="setting-label">Classifica online · ${esc(modeLabel(key))}</span><p class="lb-empty">Invio del punteggio...</p>`;
    $("result-details").appendChild(box);
    onlineSubmit(key, s.player, s.score, s.bestStreak).then(async (r) => {
      const list = await onlineTop(key, 5);
      const note = !r ? "Punteggio non inviato, riprova più tardi."
        : r.error === "guest" ? "Ospite: punteggio non salvato."
        : r.error === "secret" ? "Punteggio non inviato: rientra con username e password da Classifiche."
        : r.kept ? "Il tuo record è già più alto."
        : r.pos ? `Sei #${r.pos} nella classifica online!` : "Punteggio inviato.";
      const mine = playerId();
      box.innerHTML = `<span class="setting-label">Classifica online · ${esc(modeLabel(key))}</span><p class="lb-note">${esc(note)}</p>
        ${list && list.length ? `<ol class="lb-list">${list.slice(0, 5).map((e, i) => `<li class="${e.id === mine ? "me" : ""}"><span class="rank rank-${i + 1}">${i + 1}</span><span class="lb-name">${esc(e.name)}</span><span class="lb-score">${e.score}</span></li>`).join("")}</ol>` : ""}
        <div class="actions-row"><button type="button" class="btn-secondary btn-sm" onclick="openLeaderboard('${key}')">Vedi la premiazione</button></div>`;
    });
  }
}

// ---------- MUSIC CHALLENGE ----------
function setupMusic() {
  SFX.click();
  musicActive = true;
  $("setup-title").textContent = "Music Challenge";
  let last = [];
  try { last = JSON.parse(localStorage.getItem("nexus_music_packs")) || []; } catch (e) {}
  setupMusicCats = Bank.cats("music");
  const names = setupMusicCats.map((c) => c.category);
  last = last.filter((n) => names.includes(n));
  const initial = last.length ? last : names;
  const tiles = setupMusicCats.map((c, idx) => `
    <label class="cat-tile stagger-item" style="--i:${idx + 3};${catStyle(c)}">
      <input type="checkbox" class="music-pack-check" value="${idx}" ${initial.includes(c.category) ? "checked" : ""}>
      <span><b></b>${esc(c.category)}<small>${Bank.count(c, curDiffs(), "music")}</small></span>
    </label>`).join("");

  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <span class="setting-label">Nome giocatore</span>
      <input type="text" id="music-player-name" maxlength="20" value="${esc(defaultName())}">
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <span class="setting-label">Modalità</span>
      ${modePickerHtml(musicMode)}
    </div>
    <div class="setup-group stagger-item" style="--i:2">
      <span class="setting-label">Difficoltà</span>
      ${diffPickerHtml()}
    </div>
    <div class="setup-group stagger-item" style="--i:2">
      <div class="picker-head">
        <span class="setting-label">Generi</span>
        <span class="picker-tools">
          <button type="button" class="chip-btn" onclick="toggleMusicPacks(true)">Sfida mista</button>
          <button type="button" class="chip-btn" onclick="toggleMusicPacks(false)">Nessuno</button>
        </span>
      </div>
      <div class="cat-checkboxes">${tiles}</div>
    </div>
    <div class="setup-group stagger-item" style="--i:3">
      <div class="vol-control"><span class="setting-label">Volume anteprime</span><input type="range" class="vol-range" min="0" max="100" step="5" aria-label="Volume"><span class="vol-value"></span></div>
    </div>`;
  bindModePicker((m) => (musicMode = m));
  bindDiffPicker(setupMusicCats, "music");
  initVolumeControls();
  $("start-game-btn").onclick = startMusic;
  showScreen("setup-screen");
}

function toggleMusicPacks(on) {
  document.querySelectorAll(".music-pack-check").forEach((el) => (el.checked = on));
  SFX.click();
}

function startMusic() {
  const name = ($("music-player-name").value || "").trim() || "Giocatore 1";
  const packs = [...document.querySelectorAll(".music-pack-check:checked")].map((el) => setupMusicCats[+el.value]);
  if (!packs.length) return toast("Scegli almeno un genere", "warn");
  try { localStorage.setItem("nexus_music_packs", JSON.stringify(packs.map((p) => p.category))); } catch (e) {}
  $("result-again-btn").onclick = setupMusic;
  $("result-again-btn").textContent = "Rigioca";
  startRun({ name, cats: packs, mode: musicMode, music: true, diffs: curDiffs() });
}

// =========================================================
// 2. TORNEO
// =========================================================
let tournamentState = {};

function setupTournament() {
  SFX.click();
  musicActive = false;
  $("setup-title").textContent = "Configura torneo";
  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <div class="setting-control">
        <span class="setting-label" style="margin:0">Partecipanti</span>
        <div class="custom-select drop-down">
          <input type="hidden" id="tourney-size" value="4">
          <button type="button" class="select-trigger"><span class="select-value">4 (semifinali + finale)</span><svg class="select-arrow" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
          <div class="select-menu">
            <div class="select-option" data-value="2">2 (finale secca)</div>
            <div class="select-option selected" data-value="4">4 (semifinali + finale)</div>
            <div class="select-option" data-value="8">8 (quarti + semi + finale)</div>
          </div>
        </div>
      </div>
      <div id="tourney-players" class="player-inputs"></div>
    </div>`;
  $("tourney-size").addEventListener("change", renderTourneyInputs);
  renderTourneyInputs();
  $("start-game-btn").onclick = startTournament;
  showScreen("setup-screen");
}

function renderTourneyInputs() {
  const size = +$("tourney-size").value;
  const old = [...document.querySelectorAll(".t-player")].map((el) => el.value);
  let html = "";
  for (let i = 1; i <= size; i++) {
    html += `<input type="text" class="t-player stagger-item" maxlength="20" style="--i:${i}" value="${esc(old[i - 1] || `Giocatore ${i}`)}" placeholder="Nome ${i}">`;
  }
  $("tourney-players").innerHTML = html;
}

async function startTournament() {
  let players = [...document.querySelectorAll(".t-player")].map((el, i) => el.value.trim() || `Giocatore ${i + 1}`);
  // nomi doppi: aggiunge un numero
  const seen = {};
  players = players.map((p) => { seen[p] = (seen[p] || 0) + 1; return seen[p] > 1 ? `${p} ${seen[p]}` : p; });
  players = shuffle(players);

  const rounds = [];
  const first = [];
  for (let i = 0; i < players.length; i += 2) first.push({ p: [players[i], players[i + 1]], s: [0, 0], w: null });
  rounds.push(first);
  let count = first.length;
  while (count > 1) {
    count /= 2;
    rounds.push(Array.from({ length: count }, () => ({ p: [null, null], s: [0, 0], w: null })));
  }
  if (Bank.remote) await Promise.race([Bank.fillPool(), sleep(2500)]);
  trackStart("tournament");
  tournamentState = { rounds, rIdx: 0, mIdx: 0, players };
  $("result-again-btn").onclick = setupTournament;
  $("result-again-btn").textContent = "Rigioca";
  await showLoading("Torneo", `${players.length} giocatori · eliminazione diretta`, "tourney", "clash");
  renderBracket();
  showScreen("tournament-screen");
}

function roundName(rIdx, total) {
  const fromEnd = total - 1 - rIdx;
  return ["Finale", "Semifinali", "Quarti"][fromEnd] || `Turno ${rIdx + 1}`;
}

function renderBracket() {
  const t = tournamentState;
  $("bracket-container").innerHTML = t.rounds.map((round, rIdx) => {
    const matches = round.map((m, mIdx) => {
      const current = rIdx === t.rIdx && mIdx === t.mIdx && m.w === null;
      const row = (k) => {
        const cls = m.p[k] === null ? "tbd" : m.w === null ? "" : m.w === k ? "winner" : "loser";
        return `<div class="match-player ${cls}"><span>${m.p[k] === null ? "In attesa" : esc(m.p[k])}</span><strong>${m.s[k]}</strong></div>`;
      };
      return `<div class="match-card stagger-item ${current ? "current-match" : ""}" style="--i:${rIdx * 2 + mIdx}">${row(0)}${row(1)}</div>`;
    }).join("");
    return `<div class="bracket-round"><h3>${roundName(rIdx, t.rounds.length)}</h3>${matches}</div>`;
  }).join("");
  const m = t.rounds[t.rIdx] && t.rounds[t.rIdx][t.mIdx];
  const btn = $("next-match-btn");
  btn.textContent = "Gioca il match";
  btn.onclick = playTournamentMatch;
}

async function playTournamentMatch() {
  const t = tournamentState;
  const match = t.rounds[t.rIdx][t.mIdx];
  if (!match || match.w !== null) return;
  $("next-match-btn").onclick = null;
  await showOverlay({ left: match.p[0], right: match.p[1], center: "VS" });

  const perPlayer = Math.max(2, Math.floor(+$("rounds-setting").value / 2));
  const used = new Set();
  const queue = [];
  for (let i = 0; i < perPlayer; i++) {
    for (const slot of [0, 1]) {
      const q = randomQuestion(used);
      used.add(q.id);
      queue.push({ slot, q });
    }
  }
  prefetchImages(queue.map((x) => x.q));
  match.s = [0, 0];
  let qi = 0;
  let sudden = null; // risultati della morte improvvisa [ok0, ok1]

  const ask = (slot, q, points, label, after) => {
    presentQuestion(q, {
      label,
      points,
      playerName: `${match.p[slot]}`,
      score: match.s[slot],
      progress: sudden ? null : [qi + 1, queue.length],
      fx: "clash",
      onResolve(ok, bonus) {
        const delta = ok ? points + bonus : 0;
        match.s[slot] += delta;
        const lines = [`${match.p[0]} ${match.s[0]} - ${match.s[1]} ${match.p[1]}`];
        if (bonus) lines.unshift(`Rapidità +${bonus}`);
        return { delta, total: match.s[slot], lines };
      },
      onContinue: () => after(),
    });
  };

  const next = () => {
    if (qi < queue.length) {
      const { slot, q } = queue[qi];
      ask(slot, q, 100, `${q.category} · Tocca a ${match.p[slot]}`, () => { qi++; next(); });
      return;
    }
    if (match.s[0] === match.s[1]) return suddenDeath();
    finishMatch();
  };

  const suddenDeath = () => {
    toast("Pareggio! Morte improvvisa: una domanda a testa", "warn", 3000);
    sudden = [null, null];
    const sdRound = (slot) => {
      const q = randomQuestion(used);
      used.add(q.id);
      const before = match.s[slot];
      ask(slot, q, 100, `Morte improvvisa · ${match.p[slot]}`, () => {
        sudden[slot] = match.s[slot] > before;
        if (slot === 0) return sdRound(1);
        if (sudden[0] !== sudden[1]) return finishMatch();
        sudden = [null, null];
        toast("Ancora pari! Altro giro", "warn");
        sdRound(0);
      });
    };
    sdRound(0);
  };

  const finishMatch = () => {
    match.w = match.s[0] > match.s[1] ? 0 : 1;
    const winner = match.p[match.w];
    const nextR = t.rIdx + 1;
    if (nextR < t.rounds.length) {
      const target = t.rounds[nextR][Math.floor(t.mIdx / 2)];
      target.p[t.mIdx % 2] = winner;
      t.mIdx++;
      if (t.mIdx >= t.rounds[t.rIdx].length) { t.rIdx++; t.mIdx = 0; }
      renderBracket();
      showScreen("tournament-screen");
      toast(`${winner} passa il turno! (${match.s[0]} - ${match.s[1]})`, "good", 3200);
      SFX.win();
      setTimeout(() => confettiRain(1200), 200);
    } else {
      recordWin(winner);
      trackEnd();
      setResultMark("#1", "win");
      $("result-title").textContent = `Campione: ${winner}`;
      $("result-details").innerHTML = `
        <div class="setup-group stagger-item" style="--i:0; text-align:center">
          <div class="result-score">${match.s[0]} - ${match.s[1]}</div>
          <p style="margin-top:10px; font-weight:800">Finale vinta contro ${esc(match.p[1 - match.w])}. Vittoria registrata nell'Albo d'Oro.</p>
        </div>`;
      showScreen("result-screen");
      SFX.win();
      setTimeout(() => confettiRain(3500), 300);
    }
  };

  next();
}

// =========================================================
// 3. JEOPARDY
// =========================================================
let jeopardyState = {};
const JEO_VALUES = [100, 200, 300, 400, 500];
let jeoCats = [];

const JEO_MAX_CATS = 6;
const JEO_MIN_CATS = 2;
const PRESETS = (typeof JEOPARDY_PRESETS !== "undefined" ? JEOPARDY_PRESETS : []);

function setupJeopardy() {
  SFX.click();
  musicActive = false;
  $("setup-title").textContent = "Configura Jeopardy";
  let last = [];
  try { last = JSON.parse(localStorage.getItem("nexus_jeo_cats")) || []; } catch (e) {}
  jeoCats = Bank.cats("quiz");
  const validNames = new Set(jeoCats.map((c) => c.category));
  last = last.filter((n) => validNames.has(n));
  const initial = last.length >= JEO_MIN_CATS ? last : (PRESETS[0] ? PRESETS[0].cats : jeoCats.slice(0, 6).map((c) => c.category));

  const presetBtns = PRESETS.map((p, i) => `
    <button type="button" class="preset-btn stagger-item" style="--i:${i};--cat1:${RARITY[(i + 2) % RARITY.length][0]};--cat2:${RARITY[(i + 2) % RARITY.length][1]}" data-preset="${i}">
      <span>${esc(p.name)}</span><small>${p.cats.length} argomenti</small>
    </button>`).join("") + `
    <button type="button" class="preset-btn preset-random stagger-item" style="--i:${PRESETS.length}" data-preset="random">
      <span>Casuale</span><small>6 a sorpresa</small>
    </button>`;

  const tiles = jeoCats.map((c, idx) => `
    <label class="cat-tile stagger-item" style="--i:${idx};${catStyle(c)}">
      <input type="checkbox" class="jeo-cat" value="${esc(c.category)}" ${initial.includes(c.category) ? "checked" : ""}>
      <span><b></b>${esc(c.category)}</span>
    </label>`).join("");

  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <div class="setting-control">
        <span class="setting-label" style="margin:0">Squadre</span>
        <div class="custom-select drop-down">
          <input type="hidden" id="jeo-count" value="3">
          <button type="button" class="select-trigger"><span class="select-value">3 squadre</span><svg class="select-arrow" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
          <div class="select-menu">
            ${[1, 2, 3, 4, 5, 6].map((n) => `<div class="select-option${n === 3 ? " selected" : ""}" data-value="${n}">${n} ${n === 1 ? "giocatore" : "squadre"}</div>`).join("")}
          </div>
        </div>
      </div>
      <div id="jeo-players" class="player-inputs"></div>
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <span class="setting-label">Combinazioni consigliate</span>
      <div class="preset-row">${presetBtns}</div>
    </div>
    <div class="setup-group stagger-item" style="--i:2">
      <div class="picker-head">
        <span class="setting-label">Oppure scegli tu</span>
        <span class="cat-counter" id="jeo-cat-counter"></span>
      </div>
      <div class="cat-checkboxes">${tiles}</div>
    </div>`;

  $("jeo-count").addEventListener("change", renderJeoInputs);
  document.querySelectorAll(".jeo-cat").forEach((el) => el.addEventListener("change", onJeoCatChange));
  document.querySelectorAll(".preset-btn").forEach((b) => b.addEventListener("click", () => applyJeoPreset(b)));
  renderJeoInputs();
  updateJeoCatCounter();
  $("start-game-btn").onclick = startJeopardy;
  showScreen("setup-screen");
}

function selectedJeoCats() { return [...document.querySelectorAll(".jeo-cat:checked")].map((el) => el.value); }

function updateJeoCatCounter() {
  const n = selectedJeoCats().length;
  const c = $("jeo-cat-counter");
  if (!c) return;
  c.textContent = `${n}/${JEO_MAX_CATS}`;
  c.classList.toggle("full", n === JEO_MAX_CATS);
  c.classList.toggle("low", n < JEO_MIN_CATS);
  bumpEl(c);
  // evidenzia la combinazione attiva, se coincide
  const sel = new Set(selectedJeoCats());
  document.querySelectorAll(".preset-btn").forEach((b) => {
    const p = PRESETS[+b.dataset.preset];
    b.classList.toggle("active", !!p && p.cats.length === sel.size && p.cats.every((x) => sel.has(x)));
  });
}

function onJeoCatChange(e) {
  if (e.target.checked && selectedJeoCats().length > JEO_MAX_CATS) {
    e.target.checked = false;
    toast(`Massimo ${JEO_MAX_CATS} argomenti`, "warn");
    return;
  }
  SFX.click();
  updateJeoCatCounter();
}

function applyJeoPreset(btn) {
  const key = btn.dataset.preset;
  let cats;
  if (key === "random") {
    let tries = 0;
    do { cats = shuffle(jeoCats.map((c) => c.category)).slice(0, JEO_MAX_CATS); tries++; }
    while (tries < 10 && cats.slice().sort().join("|") === lastPicks.jeoRandom);
    lastPicks.jeoRandom = cats.slice().sort().join("|");
  } else cats = PRESETS[+key].cats;
  const set = new Set(cats);
  document.querySelectorAll(".jeo-cat").forEach((el, i) => {
    const on = set.has(el.value);
    if (el.checked !== on) {
      el.checked = on;
      const span = el.nextElementSibling;
      span.style.animation = "none"; void span.offsetWidth;
      span.style.animation = `itemPop 0.45s var(--ease-pop) ${i * 30}ms both`;
    }
  });
  SFX.coin();
  updateJeoCatCounter();
}

function renderJeoInputs() {
  const count = +$("jeo-count").value;
  const old = [...document.querySelectorAll(".j-player")].map((el) => el.value);
  let html = "";
  for (let i = 1; i <= count; i++) {
    html += `<input type="text" class="j-player stagger-item" maxlength="20" style="--i:${i}" value="${esc(old[i - 1] || `Squadra ${i}`)}" placeholder="Nome ${i}">`;
  }
  $("jeo-players").innerHTML = html;
}

async function startJeopardy() {
  const players = [...document.querySelectorAll(".j-player")].map((el, i) => ({ name: el.value.trim() || `Squadra ${i + 1}`, score: 0 }));
  const names = selectedJeoCats();
  if (names.length < JEO_MIN_CATS) return toast(`Scegli almeno ${JEO_MIN_CATS} argomenti`, "warn");
  try { localStorage.setItem("nexus_jeo_cats", JSON.stringify(names)); } catch (e) {}
  // l'ordine delle colonne cambia a ogni partita
  const categories = shuffle((jeoCats.length ? jeoCats : QUIZ_DATA).filter((c) => names.includes(c.category)));
  const used = new Set();
  let remoteCols = null;
  if (Bank.remote) { try { remoteCols = await Bank.jeopardy(categories); } catch (e) { remoteCols = null; } }

  const board = categories.map((cat) => JEO_VALUES.map((val, row) => {
    let q = remoteCols && remoteCols[cat.category] ? remoteCols[cat.category][row] : null;
    const local = QUIZ_DATA.find((c) => c.category === cat.category);
    if (!q && local) q = pickQuestions(local, { count: 1, diff: val, exclude: used })[0];
    if (!q && local) q = pickQuestions(local, { count: 1, exclude: used })[0];
    if (q) used.add(q.id);
    return { category: cat.category, style: catStyle(cat), value: val, question: q, used: !q, dailyDouble: false };
  }));

  // esattamente 2 Daily Double, mai nella riga da 100
  const candidates = shuffle(board.flatMap((col) => col.filter((c) => c.value >= 200 && !c.used)));
  candidates.slice(0, 2).forEach((c) => (c.dailyDouble = true));

  trackStart("jeopardy");
  jeopardyState = { players, turn: Math.floor(Math.random() * players.length), board, remaining: board.flat().filter((c) => !c.used).length, answered: 0 };
  prefetchImages(board.flat().filter((c) => c.question).map((c) => c.question));
  $("result-again-btn").onclick = setupJeopardy;
  $("result-again-btn").textContent = "Rigioca";
  await showLoading("Jeopardy", `${categories.length} argomenti · ${players.length} ${players.length === 1 ? "giocatore" : "squadre"}`, "jeo", "flip");
  renderJeopardy();
  showScreen("jeopardy-screen");
}

function renderJeopardy() {
  const js = jeopardyState;
  $("jeopardy-scoreboard").innerHTML = js.players.map((p, idx) => `
    <div class="player-score-card ${idx === js.turn ? "active-turn" : ""}">
      <div>${esc(p.name)}</div><strong>${p.score}</strong>
    </div>`).join("");
  $("jeopardy-current-player").textContent = js.players[js.turn].name;
  $("jeopardy-grid").style.setProperty("--cols", js.board.length);
  $("jeopardy-grid").innerHTML = js.board.map((col, cIdx) => `
    <div class="jeopardy-col">
      <div class="jeopardy-header stagger-item" style="--i:${cIdx};${col[0].style}">${esc(col[0].category)}</div>
      ${col.map((cell, rIdx) => `
        <button type="button" class="jeopardy-cell stagger-item ${cell.used ? "used" : ""}" style="--i:${cIdx + rIdx + 1}"
          ${cell.used ? "disabled" : `onclick="selectJeopardyCell(${cIdx}, ${rIdx})"`}>${cell.value}</button>`).join("")}
    </div>`).join("");
}

async function selectJeopardyCell(cIdx, rIdx) {
  const js = jeopardyState;
  const cell = js.board[cIdx][rIdx];
  if (!cell || cell.used || js.busy) return;
  js.busy = true;
  const cellBtn = document.querySelector(`.jeopardy-col:nth-child(${cIdx + 1}) .jeopardy-cell:nth-of-type(${rIdx + 1})`);
  if (cellBtn) { playClickFx(cellBtn, "flip"); await sleep(REDUCED ? 0 : 450); }
  cell.used = true;
  js.remaining--;
  const player = js.players[js.turn];
  const points = cell.dailyDouble ? cell.value * 2 : cell.value;

  if (cell.dailyDouble) await showOverlay({ center: "DAILY\nDOUBLE", dd: true });

  presentQuestion(cell.question, {
    label: `${cell.category} · ${player.name}`,
    points,
    isDouble: cell.dailyDouble,
    fx: "flip",
    playerName: player.name,
    score: player.score,
    onResolve(ok) {
      const delta = ok ? points : -Math.floor(points / 2);
      player.score += delta;
      js.answered++;
      return { delta, total: player.score, lines: ok ? [] : [`Penalità -${Math.floor(points / 2)}`] };
    },
    onContinue() {
      js.busy = false;
      js.turn = (js.turn + 1) % js.players.length;
      if (js.remaining <= 0) return finishJeopardy();
      renderJeopardy();
      showScreen("jeopardy-screen");
    },
  });
}

function endJeopardyEarly() {
  armConfirm($("jeo-end-btn"), "Confermi?", finishJeopardy);
}

function finishJeopardy() {
  trackEnd();
  const js = jeopardyState;
  const sorted = [...js.players].sort((a, b) => b.score - a.score);
  const top = sorted.filter((p) => p.score === sorted[0].score);
  const tie = top.length > 1;
  const played = js.answered > 0;
  if (played && !tie) recordWin(sorted[0].name);

  setResultMark(tie ? "PARI" : played ? "#1" : "GG", tie || !played ? "lose" : "win");
  $("result-title").textContent = !played ? "Partita annullata" : tie ? `Pareggio: ${top.map((p) => p.name).join(" e ")}` : `Vince ${sorted[0].name}`;
  $("result-details").innerHTML = sorted.map((p, i) => `
    <div class="podium-row stagger-item" style="--i:${i}">
      <span class="rank rank-${i + 1}">${i + 1}</span><span>${esc(p.name)}</span><span class="pts">${p.score}</span>
    </div>`).join("");
  showScreen("result-screen");
  if (played && !tie) { SFX.win(); setTimeout(() => confettiRain(3200), 300); }
}

// =========================================================
// SYNC & STATISTICHE
// =========================================================
function encodeSave(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
function decodeSave(str) {
  const bin = atob(str.trim());
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function openSyncModal() {
  updateNavIndicator(2);
  $("sync-data").value = encodeSave(saveData);
  $("sync-modal").classList.add("open");
}
async function exportProgress() {
  const code = encodeSave(saveData);
  const area = $("sync-data");
  area.value = code;
  area.select();
  try { await navigator.clipboard.writeText(code); }
  catch (e) { try { document.execCommand("copy"); } catch (e2) {} }
  toast("Codice copiato negli appunti", "good");
}
function importProgress() {
  try {
    const decoded = decodeSave($("sync-data").value);
    if (!decoded || !Array.isArray(decoded.usedIds) || typeof decoded.hallOfFame !== "object") throw new Error("formato");
    const keep = { sound: saveData.sound, volume: saveData.volume, playerName: saveData.playerName };
    saveData = normalizeSave(decoded);
    saveData.sound = keep.sound;
    saveData.volume = keep.volume;
    if (!saveData.playerName) saveData.playerName = keep.playerName;
    persist();
    updateHud(true);
    toast("Progressi e Albo d'Oro importati", "good");
    closeModals();
  } catch (e) {
    toast("Codice non valido", "warn");
  }
}

// ---------- NOME AL PRIMO AVVIO ----------
function setPlayerName(name, announce = true) {
  const clean = String(name || "").trim().slice(0, 20);
  if (!clean) return false;
  saveData.playerName = clean;
  try { localStorage.setItem("nexus_last_name", clean); } catch (e) {}
  persist();
  if (announce) toast(`Benvenuto, ${clean}!`, "good");
  return true;
}
// mode: "new" primo avvio, "change" cambio nome / accesso da altro dispositivo, "protect" nome già in uso senza parola segreta
function openNameModal(canClose = false, mode) {
  const m = $("name-modal");
  mode = mode || (canClose ? "change" : "new");
  m.dataset.closable = canClose ? "1" : "";
  m.dataset.mode = mode;
  const online = onlineEnabled();
  $("name-input").value = saveData.guest ? "" : saveData.playerName || "";
  $("secret-input").value = "";
  $("secret-wrap").classList.toggle("hidden", !online);
  $("name-badge").textContent = mode === "change" ? "Profilo" : "Giocatore";
  $("name-title").textContent = mode === "protect" ? "Scegli una password" : mode === "change" ? "Cambia profilo" : "Username e password";
  $("name-close-btn").classList.toggle("hidden", !canClose);
  document.querySelectorAll(".modal.open").forEach((x) => x.classList.remove("open"));
  m.classList.add("open");
  setTimeout(() => $(mode === "protect" ? "secret-input" : "name-input").focus(), 350);
}
function enterAsGuest() {
  saveData.guest = true;
  saveData.playerName = "Ospite";
  persist();
  $("name-modal").classList.remove("open");
  toast("Partita da ospite", "info");
  if ($("leaderboard-screen").classList.contains("active")) renderLbFooter();
}
let nameBusy = false;
async function confirmName() {
  if (nameBusy) return;
  const name = String($("name-input").value || "").trim().slice(0, 20);
  if (!name) {
    toast("Scrivi uno username", "warn");
    $("name-input").focus();
    return;
  }
  if (onlineEnabled()) {
    const secret = String($("secret-input").value || "");
    if (secret.length < 4 || secret.length > 64) {
      toast("La password deve avere almeno 4 caratteri", "warn");
      $("secret-input").focus();
      return;
    }
    const btn = $("name-ok-btn");
    nameBusy = true;
    btn.disabled = true;
    btn.textContent = "Controllo...";
    const before = playerId();
    try {
      const { id, secret: stored } = await loginWithPassword(name, secret);
      saveData.playerId = id;
      saveData.secret = stored;
      saveData.guest = false;
      setPlayerName(name, false);
      toast(id !== before ? `Bentornato, ${name}!` : `Benvenuto, ${name}!`, "good");
    } catch (e) {
      if (/WRONG_SECRET/.test(e.message)) toast("Password sbagliata per questo username", "bad", 3200);
      else if (/SECRET_INVALID/.test(e.message)) toast("Password non valida (4-64 caratteri)", "warn");
      else if (/NO_CRYPTO/.test(e.message)) toast("Browser troppo vecchio per l'accesso: aggiornalo", "bad", 4000);
      else if (/PGRST202|^404/.test(e.message)) toast("Database da aggiornare: su Supabase manca lo script 2b del README", "bad", 5000);
      else if (/Failed to fetch|NetworkError|Load failed/i.test(e.message)) toast("Connessione non riuscita, riprova tra poco", "warn");
      else toast(`Errore dal database: ${e.message.slice(0, 120)}`, "bad", 6000);
      console.warn("claim_name:", e.message);
      $("secret-input").focus();
      return;
    } finally {
      nameBusy = false;
      btn.disabled = false;
      btn.textContent = "Entra in arena";
    }
  } else {
    saveData.guest = false;
    if (!setPlayerName(name)) return;
  }
  $("name-modal").classList.remove("open");
  SFX.coin();
  if ($("leaderboard-screen").classList.contains("active")) renderLbFooter();
}

function resetHistory() {
  armConfirm($("reset-history-btn"), "Confermi?", () => {
    saveData.usedIds = [];
    saveData.cycles = {};
    saveData.recent = [];
    persist();
    toast("Domande azzerate. Le classifiche restano.", "good");
    renderLbFooter();
  });
}

function closeModals(resetTab = true) {
  document.querySelectorAll(".modal.open").forEach((m) => { if (m.id !== "name-modal" || m.dataset.closable) m.classList.remove("open"); });
  if (resetTab) updateNavIndicator(0);
}
function handleBackdropClick(e, id) {
  if (e.target.id !== id) return;
  if (id === "settings-modal") return closeSettings();
  if (id === "leave-modal") return closeLeave();
  closeModals();
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if ($("leave-modal").classList.contains("open")) return closeLeave();
  if ($("settings-modal").classList.contains("open")) return closeSettings();
  closeModals();
});

// ---------- AVVIO ----------
window.addEventListener("DOMContentLoaded", () => {
  fxInit();
  persist();
  initCustomSelects();
  initVolumeControls();
  const totalQ = [...QUIZ_DATA, ...MUSIC].reduce((a, c) => a + c.questions.length, 0);
  const sub = $("hero-subtitle");
  if (sub) sub.textContent = `${totalQ.toLocaleString("it-IT")} domande`;
  updateNavIndicator(0);
  $("name-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("secret-wrap").classList.contains("hidden") ? confirmName() : $("secret-input").focus(); });
  $("secret-input").addEventListener("keydown", (e) => { if (e.key === "Enter") confirmName(); });
  Bank.init();
  migrateSecret();
  initSettings();
  if (!saveData.playerName || saveData.guest) openNameModal(false, "new");
  else if (onlineEnabled() && !saveData.secret) openNameModal(false, "protect");
  else setTimeout(() => toast(`Bentornato, ${saveData.playerName}!`, "info", 2000), 500);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => updateNavIndicator());
});
window.addEventListener("resize", () => updateNavIndicator());

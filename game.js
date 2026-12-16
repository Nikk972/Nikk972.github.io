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

// ---------- SALVATAGGIO ----------
const STORAGE_KEY = "nexus_arena_save_v1";
const MUSIC = typeof MUSIC_DATA !== "undefined" ? MUSIC_DATA : [];
const ALL_IDS = new Set([...QUIZ_DATA, ...MUSIC].flatMap((c) => c.questions.map((q) => q.id)));

function defaultSave() {
  return { usedIds: [], cycles: {}, hallOfFame: {}, bestSingle: 0, records: {}, sound: false };
}
function normalizeSave(d) {
  const s = Object.assign(defaultSave(), d || {});
  s.usedIds = Array.isArray(s.usedIds) ? s.usedIds.filter((id) => ALL_IDS.has(id)) : [];
  if (typeof s.cycles !== "object" || !s.cycles) s.cycles = {};
  if (typeof s.hallOfFame !== "object" || !s.hallOfFame) s.hallOfFame = {};
  if (typeof s.records !== "object" || !s.records) s.records = {};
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
  const sb = $("sound-btn");
  sb.textContent = saveData.sound ? "Audio on" : "Audio off";
  sb.classList.toggle("on", !!saveData.sound);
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
    g.gain.setValueAtTime(vol, t0);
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
};
function toggleSound() {
  saveData.sound = !saveData.sound;
  persist();
  if (saveData.sound) SFX.click();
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
const fx = { canvas: null, ctx: null, parts: [], running: false, dpr: 1 };

function fxInit() {
  fx.canvas = $("fx-canvas");
  fx.ctx = fx.canvas.getContext("2d");
  fxResize();
  window.addEventListener("resize", fxResize);
}
function fxResize() {
  fx.dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.canvas.width = innerWidth * fx.dpr;
  fx.canvas.height = innerHeight * fx.dpr;
}
function fxStart() {
  if (fx.running) return;
  fx.running = true;
  requestAnimationFrame(fxLoop);
}
function fxLoop() {
  const { ctx, dpr } = fx;
  ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);
  fx.parts = fx.parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
  for (const p of fx.parts) {
    p.vx *= p.drag; p.vy = p.vy * p.drag + p.g;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.translate(p.x * dpr, p.y * dpr);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === "star") {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = (i % 2 ? p.size * 0.45 : p.size) * dpr;
        const a = (i * Math.PI) / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.fill();
    } else {
      ctx.fillRect((-p.size / 2) * dpr, (-p.size / 4) * dpr, p.size * dpr, (p.size / 2) * dpr);
    }
    ctx.restore();
  }
  if (fx.parts.length) requestAnimationFrame(fxLoop);
  else { fx.running = false; ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height); }
}
function burst(x, y, count = 46) {
  if (REDUCED) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 3 + Math.random() * 9;
    fx.parts.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, g: 0.35, drag: 0.96,
      size: 7 + Math.random() * 9, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: randItem(FX_COLORS), life: 60 + Math.random() * 40, shape: Math.random() < 0.3 ? "star" : "rect",
    });
  }
  fxStart();
}
function confettiRain(ms = 2600) {
  if (REDUCED) return;
  const end = performance.now() + ms;
  (function spawn() {
    for (let i = 0; i < 6; i++) {
      fx.parts.push({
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

// ---------- ANTEPRIME AUDIO (Apple Music, 30 secondi) ----------
const AUDIO_CACHE_KEY = "nexus_audio_cache_v1";
let audioCache = {};
try { audioCache = JSON.parse(localStorage.getItem(AUDIO_CACHE_KEY)) || {}; } catch (e) { audioCache = {}; }
const songPlayer = new Audio();
songPlayer.preload = "auto";
songPlayer.volume = 0.8;
let songToken = null;

function lookupSong(term) {
  return new Promise((resolve) => {
    if (term in audioCache) return resolve(audioCache[term]);
    const cb = "nexusSong_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    const done = (val, cache) => {
      clearTimeout(timer);
      delete window[cb];
      script.remove();
      if (cache) { audioCache[term] = val; try { localStorage.setItem(AUDIO_CACHE_KEY, JSON.stringify(audioCache)); } catch (e) {} }
      resolve(val);
    };
    const timer = setTimeout(() => done(null, false), 6000);
    window[cb] = (data) => {
      const r = (data && data.results || []).find((x) => x.previewUrl);
      done(r ? { url: r.previewUrl, link: r.trackViewUrl || null } : null, true);
    };
    script.onerror = () => done(null, false);
    script.src = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=5&country=IT&callback=${cb}`;
    document.head.appendChild(script);
  });
}

async function prepareSong(q, token) {
  const btn = $("q-play"), status = $("q-music-status");
  btn.classList.add("hidden");
  status.textContent = q.audio ? "Carico l'anteprima..." : "";
  if (!q.audio) return;
  const song = await lookupSong(q.audio);
  if (!Q || Q.token !== token) return;
  if (!song) { status.textContent = ""; return; }
  Q.song = song;
  songPlayer.src = song.url;
  btn.textContent = "Ascolta";
  btn.classList.remove("hidden");
  status.textContent = "Anteprima audio";
  // prova a partire da sola (il browser può chiedere un tocco)
  playSong(true);
}
function playSong(auto = false) {
  if (!Q || !Q.song) return;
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
  if (inGame() && Date.now() > leaveArmedUntil) {
    leaveArmedUntil = Date.now() + 2500;
    toast("Tocca di nuovo per uscire dalla partita", "warn", 2400);
    return;
  }
  leaveArmedUntil = 0;
  stopTimer();
  stopSong();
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
  const mi = MUSIC.indexOf(cat);
  if (mi >= 0) return MUSIC_RARITY[mi % MUSIC_RARITY.length];
  return RARITY[Math.max(0, QUIZ_DATA.indexOf(cat)) % RARITY.length];
};
const catStyle = (cat) => { const [a, b] = catColor(cat); return `--cat1:${a};--cat2:${b}`; };
function withMeta(q, cat) { return { ...q, category: cat.category, color: catColor(cat), music: MUSIC.includes(cat) }; }

function resetCategory(cat, silent = false) {
  const ids = new Set(cat.questions.map((q) => q.id));
  saveData.usedIds = saveData.usedIds.filter((id) => !ids.has(id));
  saveData.cycles[cat.category] = (saveData.cycles[cat.category] || 1) + 1;
  persist();
  if (!silent) toast(`Nuovo ciclo per «${cat.category}»: domande rimescolate`, "warn");
}

// Restituisce `count` domande non ancora usate (copie con categoria), rimescolate
function pickQuestions(cat, { count = 1, diff = null, exclude = new Set() } = {}) {
  const match = (q) => (diff ? q.diff === diff : true) && !exclude.has(q.id);
  let pool = cat.questions.filter((q) => match(q) && !saveData.usedIds.includes(q.id));
  if (pool.length < count) {
    resetCategory(cat);
    pool = cat.questions.filter(match);
  }
  return shuffle(pool).slice(0, count).map((q) => withMeta(q, cat));
}

// Una domanda da una categoria a caso, senza ripetere quelle in `exclude`
function randomQuestion(exclude = new Set()) {
  for (const cat of shuffle(QUIZ_DATA)) {
    const q = pickQuestions(cat, { count: 1, exclude })[0];
    if (q) return q;
  }
  return withMeta(randItem(QUIZ_DATA[0].questions), QUIZ_DATA[0]);
}

function markQuestionUsed(id) {
  if (!saveData.usedIds.includes(id)) { saveData.usedIds.push(id); persist(); }
}
function recordWin(name) {
  if (!name) return;
  const clean = name.trim();
  saveData.hallOfFame[clean] = (saveData.hallOfFame[clean] || 0) + 1;
  persist();
  updateHud(true);
}

// =========================================================
// MOTORE DOMANDA CONDIVISO
// =========================================================
let Q = null;           // stato della domanda corrente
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
  Q.options = isTF ? base : shuffle(base);

  const grid = $("q-options");
  grid.classList.toggle("tf", isTF);
  grid.innerHTML = Q.options.map((o, i) => `
    <button type="button" class="option-btn stagger-item" style="--i:${i + 3}" data-i="${i}">
      <span class="opt-key">${"ABCD"[i] || i + 1}</span><span class="opt-text">${esc(o.t)}</span>
    </button>`).join("");
  grid.querySelectorAll(".option-btn").forEach((b) => b.addEventListener("click", () => selectChoice(+b.dataset.i)));

  const pw = $("q-powerups");
  if (opts.powerups) {
    pw.classList.remove("hidden");
    $("pw-fifty").disabled = !opts.powerups.fifty || isTF;
    $("pw-time").disabled = !opts.powerups.time || +$("timer-setting").value === 0;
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
  const setting = +$("timer-setting").value;
  const ring = $("q-timer-ring");
  ring.style.strokeDasharray = RING_LEN;
  $("q-timer-wrap").classList.remove("urgent");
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
  burstFromEl($("pw-fifty"), 18);
}
function usePowerTime() {
  if (!Q || Q.answered || !Q.opts.powerups || !Q.opts.powerups.time || !timerInterval) return;
  Q.opts.powerups.time = false;
  $("pw-time").disabled = true;
  timeLeft += 10;
  Q.timerTotal = Math.max(Q.timerTotal, timeLeft);
  $("q-timer-wrap").classList.remove("urgent");
  renderTimer();
  SFX.coin();
  burstFromEl($("q-timer-wrap"), 18);
}

// ---------- RISPOSTA ----------
async function selectChoice(i) {
  if (!Q || Q.answered) return;
  Q.answered = true;
  const tl = timerInterval ? timeLeft : 0;
  stopTimer();
  const token = Q.token;
  const btns = [...$("q-options").children];
  btns.forEach((b) => (b.disabled = true));
  $("pw-fifty").disabled = true; $("pw-time").disabled = true;
  const chosen = btns[i];
  chosen.classList.add("picked");
  SFX.select();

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
    screenFlash("good");
    burstFromEl(originEl, 60);
  } else {
    SFX.wrong();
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
  const title = ok ? randItem(["Esatta!", "Centro!", "Grande!", "Perfetta!"]) : timeout ? "Tempo scaduto!" : randItem(["Sbagliata!", "Mancata!", "Nooo!"]);
  const deltaTxt = res.delta ? `<div class="fb-answer">${res.delta > 0 ? "+" : ""}${res.delta} punti</div>` : "";
  fb.className = `feedback-panel ${ok ? "good" : "bad"}`;
  fb.innerHTML = `
    <div class="fb-title">${title}</div>
    ${ok ? "" : `<div class="fb-answer">Risposta giusta: ${esc(correctText)}</div>`}
    ${deltaTxt}
    ${res.lines && res.lines.length ? `<div class="fb-lines">${res.lines.map((l, i) => `<span style="--i:${i}">${esc(l)}</span>`).join("")}</div>` : ""}
    <button type="button" class="btn-primary" id="continue-btn">Continua</button>`;
  $("continue-btn").addEventListener("click", continueAfterQuestion);
  setTimeout(() => { if (!fb.classList.contains("hidden")) fb.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "nearest" }); }, 250);
}

function continueAfterQuestion() {
  if (!Q || !Q.answered || Q.continued) return;   // niente doppi tocchi
  Q.continued = true;
  stopSong();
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
// 1. SINGOLO
// =========================================================
let singleState = {};

function setupSingle() {
  SFX.click();
  musicActive = false;
  $("setup-title").textContent = "Partita singola";
  const cats = QUIZ_DATA.map((c, idx) => `
    <label class="cat-tile stagger-item" style="--i:${idx + 2};${catStyle(c)}">
      <input type="checkbox" class="cat-check" value="${idx}" checked>
      <span><b></b>${esc(c.category)}<small>${c.questions.length}</small></span>
    </label>`).join("");
  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <span class="setting-label">Nome giocatore</span>
      <input type="text" id="single-player-name" maxlength="20" value="${esc(localStorage.getItem("nexus_last_name") || "Giocatore 1")}">
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <div class="picker-head">
        <span class="setting-label">Argomenti</span>
        <span class="picker-tools">
          <button type="button" class="chip-btn" onclick="toggleAllCats(true)">Tutti</button>
          <button type="button" class="chip-btn" onclick="toggleAllCats(false)">Nessuno</button>
        </span>
      </div>
      <div class="cat-checkboxes">${cats}</div>
    </div>`;
  $("start-game-btn").onclick = startSingle;
  showScreen("setup-screen");
}

function toggleAllCats(on) {
  document.querySelectorAll(".cat-check").forEach((el) => (el.checked = on));
  SFX.click();
}

function startSingle() {
  const name = ($("single-player-name").value || "").trim() || "Giocatore 1";
  try { localStorage.setItem("nexus_last_name", name); } catch (e) {}
  const selected = [...document.querySelectorAll(".cat-check:checked")].map((el) => QUIZ_DATA[+el.value]);
  if (!selected.length) return toast("Scegli almeno un argomento", "warn");

  const total = +$("rounds-setting").value;
  const unused = (cat) => cat.questions.filter((q) => !saveData.usedIds.includes(q.id)).map((q) => withMeta(q, cat));
  let pool = selected.flatMap(unused);
  if (pool.length < total) {
    selected.forEach((c) => resetCategory(c, true));
    toast("Nuovo ciclo: tutte le domande scelte sono di nuovo disponibili", "warn");
    pool = selected.flatMap(unused);
  }
  // difficoltà crescente, ordine casuale dentro ogni fascia
  const questions = shuffle(pool).slice(0, total).sort((a, b) => a.diff - b.diff);

  singleState = { player: name, questions, index: 0, score: 0, correct: 0, streak: 0, bestStreak: 0, powers: { fifty: true, time: true }, mode: "classic", music: false, lives: null };
  prefetchImages(questions);
  $("result-again-btn").onclick = startSingleAgain;
  singleState.categories = selected;
  askNextSingle();
}
function startSingleAgain() {
  setupSingle();
  // ripristina le categorie dell'ultima partita
  const chosen = new Set((singleState.categories || []).map((c) => QUIZ_DATA.indexOf(c)));
  document.querySelectorAll(".cat-check").forEach((el) => (el.checked = chosen.has(+el.value)));
}

const comboMult = (streak) => (streak >= 5 ? 2 : streak >= 3 ? 1.5 : 1);

function askNextSingle() {
  const s = singleState;
  if (s.index >= s.questions.length) return finishSingle();
  const q = s.questions[s.index];
  presentQuestion(q, {
    label: q.category,
    points: q.diff,
    playerName: s.player,
    score: s.score,
    combo: comboMult(s.streak),
    progress: s.mode === "survival" ? null : [s.index + 1, s.questions.length],
    powerups: s.powers,
    lives: s.lives,
    onResolve(ok, bonus) {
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
      askNextSingle();
    },
  });
}

function setResultMark(text, kind) {
  const el = $("result-trophy");
  el.textContent = text;
  el.className = `result-trophy ${kind}`;
}

function finishSingle() {
  const s = singleState;
  const n = s.mode === "survival" ? s.index : s.questions.length;
  const ratio = n ? s.correct / n : 0;
  const survival = s.mode === "survival";
  const stars = survival
    ? (s.correct >= 20 ? 3 : s.correct >= 10 ? 2 : s.correct >= 5 ? 1 : 0)
    : (ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio >= 0.3 ? 1 : 0);
  const won = survival ? s.correct >= 10 : s.correct >= Math.ceil(n / 2);
  const recKey = s.music ? `music_${s.mode}` : "single";
  const prevRec = recKey === "single" ? (saveData.bestSingle || 0) : (saveData.records[recKey] || 0);
  const record = s.score > prevRec;
  if (record) {
    if (recKey === "single") saveData.bestSingle = s.score; else saveData.records[recKey] = s.score;
    persist();
  }
  const bestNow = Math.max(prevRec, s.score);
  if (won) recordWin(s.player);

  setResultMark(won ? "#1" : "GG", won ? "win" : "lose");
  $("result-title").textContent = won ? `Grande, ${s.player}!` : survival ? `Sopravvissuto a ${s.correct} domande` : "Partita finita";
  $("result-details").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0; text-align:center">
      <div class="result-score" id="final-score">0</div>
      <div class="tier-bars" aria-label="${stars} su 3">${[0, 1, 2].map((i) => `<span style="--i:${i}" class="${i < stars ? "on" : ""}"></span>`).join("")}</div>
      ${record && s.score > 0 ? `<span class="record-badge">Nuovo record!</span>` : ""}
      <div class="stat-tiles">
        <div class="stat-tile">Esatte<strong>${s.correct}/${n}</strong></div>
        <div class="stat-tile">Serie migliore<strong>${s.bestStreak}</strong></div>
        <div class="stat-tile">Record<strong>${bestNow}</strong></div>
      </div>
    </div>`;
  showScreen("result-screen");
  animateNumber($("final-score"), 0, s.score, 1400);
  if (won) { SFX.win(); setTimeout(() => confettiRain(3000), 300); } else SFX.lose();
}

// =========================================================
// 4. MUSIC CHALLENGE
// =========================================================
let musicMode = "classic";

function setupMusic() {
  SFX.click();
  musicActive = true;
  $("setup-title").textContent = "Music Challenge";
  let last = [];
  try { last = JSON.parse(localStorage.getItem("nexus_music_packs")) || []; } catch (e) {}
  const names = MUSIC.map((c) => c.category);
  last = last.filter((n) => names.includes(n));
  const initial = last.length ? last : names;

  const modes = [
    ["classic", "Classica", `${$("rounds-setting").value} domande, difficoltà crescente`],
    ["survival", "Survival", "3 vite: vai avanti finché resisti"],
  ];
  const tiles = MUSIC.map((c, idx) => `
    <label class="cat-tile stagger-item" style="--i:${idx + 3};${catStyle(c)}">
      <input type="checkbox" class="music-pack-check" value="${idx}" ${initial.includes(c.category) ? "checked" : ""}>
      <span><b></b>${esc(c.category)}<small>${c.questions.length}</small></span>
    </label>`).join("");

  $("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <span class="setting-label">Nome giocatore</span>
      <input type="text" id="music-player-name" maxlength="20" value="${esc(localStorage.getItem("nexus_last_name") || "Giocatore 1")}">
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <span class="setting-label">Modalità</span>
      <div class="mode-pick">${modes.map(([k, t, d], i) => `
        <button type="button" class="preset-btn stagger-item ${k === musicMode ? "active" : ""}" style="--i:${i}" data-mode="${k}">
          <span>${t}</span><small>${d}</small>
        </button>`).join("")}
      </div>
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
    </div>`;
  document.querySelectorAll(".mode-pick .preset-btn").forEach((b) => b.addEventListener("click", () => {
    musicMode = b.dataset.mode;
    document.querySelectorAll(".mode-pick .preset-btn").forEach((x) => x.classList.toggle("active", x === b));
    SFX.click();
    burstFromEl(b, 16);
  }));
  $("start-game-btn").onclick = startMusic;
  showScreen("setup-screen");
}

function toggleMusicPacks(on) {
  document.querySelectorAll(".music-pack-check").forEach((el) => (el.checked = on));
  SFX.click();
}

function startMusic() {
  const name = ($("music-player-name").value || "").trim() || "Giocatore 1";
  try { localStorage.setItem("nexus_last_name", name); } catch (e) {}
  const packs = [...document.querySelectorAll(".music-pack-check:checked")].map((el) => MUSIC[+el.value]);
  if (!packs.length) return toast("Scegli almeno un genere", "warn");
  try { localStorage.setItem("nexus_music_packs", JSON.stringify(packs.map((p) => p.category))); } catch (e) {}

  const survival = musicMode === "survival";
  const total = survival ? Infinity : +$("rounds-setting").value;
  const unused = (cat) => cat.questions.filter((q) => !saveData.usedIds.includes(q.id)).map((q) => withMeta(q, cat));
  let pool = packs.flatMap(unused);
  if (pool.length < Math.min(total, 10)) {
    packs.forEach((c) => resetCategory(c, true));
    toast("Nuovo ciclo: tutte le domande dei generi scelti sono di nuovo disponibili", "warn");
    pool = packs.flatMap(unused);
  }
  const questions = shuffle(pool).slice(0, survival ? pool.length : total).sort((a, b) => a.diff - b.diff);

  singleState = {
    player: name, questions, index: 0, score: 0, correct: 0, streak: 0, bestStreak: 0,
    powers: { fifty: true, time: true }, mode: musicMode, music: true,
    lives: survival ? { max: 3, left: 3 } : null,
  };
  $("result-again-btn").onclick = setupMusic;
  askNextSingle();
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

function startTournament() {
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
  tournamentState = { rounds, rIdx: 0, mIdx: 0, players };
  $("result-again-btn").onclick = setupTournament;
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
  btn.textContent = m ? `Gioca: ${m.p[0]} vs ${m.p[1]}` : "Gioca il match";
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

const JEO_MAX_CATS = 6;
const JEO_MIN_CATS = 2;
const PRESETS = (typeof JEOPARDY_PRESETS !== "undefined" ? JEOPARDY_PRESETS : []);

function setupJeopardy() {
  SFX.click();
  musicActive = false;
  $("setup-title").textContent = "Configura Jeopardy";
  let last = [];
  try { last = JSON.parse(localStorage.getItem("nexus_jeo_cats")) || []; } catch (e) {}
  const validNames = new Set(QUIZ_DATA.map((c) => c.category));
  last = last.filter((n) => validNames.has(n));
  const initial = last.length >= JEO_MIN_CATS ? last : (PRESETS[0] ? PRESETS[0].cats : QUIZ_DATA.slice(0, 6).map((c) => c.category));

  const presetBtns = PRESETS.map((p, i) => `
    <button type="button" class="preset-btn stagger-item" style="--i:${i};--cat1:${RARITY[(i + 2) % RARITY.length][0]};--cat2:${RARITY[(i + 2) % RARITY.length][1]}" data-preset="${i}">
      <span>${esc(p.name)}</span><small>${p.cats.length} argomenti</small>
    </button>`).join("") + `
    <button type="button" class="preset-btn preset-random stagger-item" style="--i:${PRESETS.length}" data-preset="random">
      <span>Casuale</span><small>6 a sorpresa</small>
    </button>`;

  const tiles = QUIZ_DATA.map((c, idx) => `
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
    toast(`Massimo ${JEO_MAX_CATS} argomenti: togline uno prima`, "warn");
    return;
  }
  SFX.click();
  updateJeoCatCounter();
}

function applyJeoPreset(btn) {
  const key = btn.dataset.preset;
  const cats = key === "random" ? shuffle(QUIZ_DATA.map((c) => c.category)).slice(0, JEO_MAX_CATS) : PRESETS[+key].cats;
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
  burstFromEl(btn, 20);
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

function startJeopardy() {
  const players = [...document.querySelectorAll(".j-player")].map((el, i) => ({ name: el.value.trim() || `Squadra ${i + 1}`, score: 0 }));
  const names = selectedJeoCats();
  if (names.length < JEO_MIN_CATS) return toast(`Scegli almeno ${JEO_MIN_CATS} argomenti`, "warn");
  try { localStorage.setItem("nexus_jeo_cats", JSON.stringify(names)); } catch (e) {}
  // l'ordine delle colonne cambia a ogni partita
  const categories = shuffle(QUIZ_DATA.filter((c) => names.includes(c.category)));
  const used = new Set();

  const board = categories.map((cat) => JEO_VALUES.map((val) => {
    let q = pickQuestions(cat, { count: 1, diff: val, exclude: used })[0];
    if (!q) q = pickQuestions(cat, { count: 1, exclude: used })[0];
    if (q) used.add(q.id);
    return { category: cat.category, style: catStyle(cat), value: val, question: q, used: !q, dailyDouble: false };
  }));

  // esattamente 2 Daily Double, mai nella riga da 100
  const candidates = shuffle(board.flatMap((col) => col.filter((c) => c.value >= 200 && !c.used)));
  candidates.slice(0, 2).forEach((c) => (c.dailyDouble = true));

  jeopardyState = { players, turn: 0, board, remaining: board.flat().filter((c) => !c.used).length, answered: 0 };
  prefetchImages(board.flat().filter((c) => c.question).map((c) => c.question));
  $("result-again-btn").onclick = setupJeopardy;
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
          ${cell.used ? "disabled" : `onclick="selectJeopardyCell(${cIdx}, ${rIdx})"`}>${cell.used ? "" : cell.value}</button>`).join("")}
    </div>`).join("");
}

async function selectJeopardyCell(cIdx, rIdx) {
  const js = jeopardyState;
  const cell = js.board[cIdx][rIdx];
  if (!cell || cell.used || js.busy) return;
  js.busy = true;
  cell.used = true;
  js.remaining--;
  const player = js.players[js.turn];
  const points = cell.dailyDouble ? cell.value * 2 : cell.value;

  if (cell.dailyDouble) await showOverlay({ center: "DAILY\nDOUBLE", dd: true });

  presentQuestion(cell.question, {
    label: `${cell.category} · ${player.name}`,
    points,
    isDouble: cell.dailyDouble,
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
  armConfirm($("jeo-end-btn"), "Sicuro? Tocca ancora", finishJeopardy);
}

function finishJeopardy() {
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
    const keepSound = saveData.sound;
    saveData = normalizeSave(decoded);
    saveData.sound = keepSound;
    persist();
    updateHud(true);
    toast("Progressi e Albo d'Oro importati", "good");
    closeModals();
  } catch (e) {
    toast("Codice non valido", "warn");
  }
}

function openStatsModal() {
  updateNavIndicator(1);
  const hof = Object.entries(saveData.hallOfFame).sort((a, b) => b[1] - a[1]);
  const hofHtml = hof.length
    ? hof.map(([n, w], i) => `<li class="stagger-item" style="--i:${i}"><span class="rank rank-${i + 1}">${i + 1}</span> <strong>${esc(n)}</strong> · ${w} ${w === 1 ? "vittoria" : "vittorie"}</li>`).join("")
    : `<li>Nessuna vittoria registrata.</li>`;
  const cycles = QUIZ_DATA.map((c, i) => {
    const used = c.questions.filter((q) => saveData.usedIds.includes(q.id)).length;
    return `<li class="stagger-item cat-line" style="--i:${i};${catStyle(c)}"><strong>${esc(c.category)}</strong> · Ciclo ${saveData.cycles[c.category] || 1} (${used}/${c.questions.length} giocate)</li>`;
  }).join("");
  const musicCycles = MUSIC.map((c, i) => {
    const used = c.questions.filter((q) => saveData.usedIds.includes(q.id)).length;
    return `<li class="stagger-item cat-line" style="--i:${i};${catStyle(c)}"><strong>${esc(c.category)}</strong> · Ciclo ${saveData.cycles[c.category] || 1} (${used}/${c.questions.length} giocate)</li>`;
  }).join("");
  $("stats-content").innerHTML = `
    <span class="setting-label">Record Singolo: <strong style="color:var(--accent)">${saveData.bestSingle || 0}</strong></span>
    <span class="setting-label">Record Music classica: <strong style="color:var(--accent)">${saveData.records.music_classic || 0}</strong> · Survival: <strong style="color:var(--accent)">${saveData.records.music_survival || 0}</strong></span>
    <span class="setting-label" style="display:block;margin-top:12px">Vittorie</span>
    <ul class="stats-list">${hofHtml}</ul>
    <span class="setting-label">Cicli anti-ripetizione</span>
    <ul class="stats-list">${cycles}</ul>
    <span class="setting-label">Cicli Music Challenge</span>
    <ul class="stats-list">${musicCycles}</ul>`;
  $("stats-modal").classList.add("open");
}

function resetHistory() {
  armConfirm($("reset-history-btn"), "Tocca ancora per azzerare", () => {
    saveData.usedIds = [];
    saveData.cycles = {};
    persist();
    toast("Domande azzerate. L'Albo d'Oro è salvo.", "good");
    openStatsModal();
  });
}

function closeModals(resetTab = true) {
  document.querySelectorAll(".modal.open").forEach((m) => m.classList.remove("open"));
  if (resetTab) updateNavIndicator(0);
}
function handleBackdropClick(e, id) { if (e.target.id === id) closeModals(); }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModals(); });

// ---------- AVVIO ----------
window.addEventListener("DOMContentLoaded", () => {
  fxInit();
  persist();
  initCustomSelects();
  updateNavIndicator(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => updateNavIndicator());
});
window.addEventListener("resize", () => updateNavIndicator());

"use strict";
/* =========================================================
   NEXUS ARENA - Sfida RT (1 contro 1 in tempo reale)
   Inviti per nome o #tag, stesse domande per entrambi,
   barra live con i progressi dell'avversario.
   Usa le funzioni rt_* su Supabase (vedi README).
   ========================================================= */

const RT_INBOX_MS = 4000;     // controllo inviti nel menu
const RT_FAST_MS = 2000;      // controllo mentre aspetti una risposta
const RT_SYNC_MS = 1300;      // aggiornamento barra durante la partita
const RT_IDLE_LOST = 45;      // secondi senza segnali = avversario disconnesso

const RT = {
  unavailable: false, busy: false, lastPoll: 0,
  pending: null,              // id della sfida che hai inviato
  dismissed: new Set(),       // inviti chiusi senza rispondere
  shownInvite: null,
  m: null,                    // partita in corso
};

function rtReady() { return onlineReady() && !RT.unavailable; }
function rtErr(e) {
  const msg = String((e && e.message) || e);
  if (/PGRST202|^404/.test(msg)) {
    RT.unavailable = true;
    return "Su Supabase manca lo script della Sfida RT (vedi README).";
  }
  if (/WRONG_SECRET/.test(msg)) return "Rientra con username e password da Classifiche.";
  if (/NOT_FOUND/.test(msg)) return "Nessun giocatore con questo nome o tag.";
  if (/SELF/.test(msg)) return "Non puoi sfidare te stesso.";
  if (/EXPIRED/.test(msg)) return "Invito scaduto.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return "Connessione non riuscita.";
  return "Errore: " + msg.slice(0, 80);
}
const rtAuth = () => ({ p_name: saveData.playerName, p_secret: saveData.secret });

// ---------- SCHERMATA SFIDA ----------
function openRt() {
  closeModals(false);
  musicActive = false;
  showScreen("rt-screen");
  $("rt-my-name").textContent = saveData.guest ? "Ospite" : saveData.playerName || "?";
  $("rt-my-tag").textContent = saveData.tag ? `#${saveData.tag}` : "#-----";
  const blocked = !onlineEnabled() ? "Classifica online non collegata."
    : saveData.guest || !saveData.secret ? "Per sfidare serve un profilo: entra con username e password."
    : RT.unavailable ? "Su Supabase manca lo script della Sfida RT (vedi README)." : "";
  $("rt-status").textContent = blocked;
  $("rt-send").classList.toggle("disabled", !!blocked);
  $("rt-send-btn").disabled = !!blocked;
  if (!$("rt-kind").dataset.ready) {
    $("rt-kind").dataset.ready = "1";
    $("rt-kind").querySelectorAll(".chip-btn").forEach((b) => b.addEventListener("click", () => {
      $("rt-kind").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x === b));
      SFX.click();
    }));
    $("rt-target").addEventListener("keydown", (e) => { if (e.key === "Enter") rtSendInvite(); });
  }
  renderRtPending();
  if (blocked && saveData.guest) setTimeout(() => openNameModal(true, "change"), 400);
  rtPoll(true);
}

async function rtPickQuestions(kind, target) {
  const n = Math.max(5, Math.min(15, +$("rounds-setting").value || 10));
  const music = kind === "music";
  // domande mai viste né da te né dall'avversario
  const got = await runQuestions(Bank.cats(music ? "music" : "quiz"), "classic", n, null, music, target);
  return got.questions.map((q) => q.id);
}

async function rtSendInvite() {
  if (!rtReady() || RT.busy) return;
  const target = $("rt-target").value.trim();
  if (!target) { toast("Scrivi un nome o un #tag", "warn"); $("rt-target").focus(); return; }
  const kind = ($("rt-kind").querySelector(".chip-btn.on") || {}).dataset?.kind || "quiz";
  const timer = +$("timer-setting").value || 20;
  RT.busy = true;
  $("rt-send-btn").disabled = true;
  try {
    const m = await sbRpc("rt_invite", { ...rtAuth(), p_target: target, p_opts: { kind, timer }, p_questions: await rtPickQuestions(kind, target) });
    RT.pending = { id: m.id, name: m.opp.name, tag: m.opp.tag, status: "invited" };
    SFX.whoosh();
    renderRtPending();
  } catch (e) {
    toast(rtErr(e), "bad", 3200);
  } finally {
    RT.busy = false;
    $("rt-send-btn").disabled = false;
  }
}

async function rtCancelInvite() {
  const p = RT.pending;
  RT.pending = null;
  renderRtPending();
  if (p && rtReady()) { try { await sbRpc("rt_cancel", { ...rtAuth(), p_match: p.id }); } catch (e) {} }
}

function renderRtPending() {
  const box = $("rt-pending");
  const p = RT.pending;
  box.classList.toggle("hidden", !p);
  if (!p) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="rt-wait"><span class="rt-dots"><i></i><i></i><i></i></span>
    <span>In attesa di <strong>${esc(p.name)}</strong> <small>#${p.tag}</small></span></div>
    <button type="button" class="chip-btn" onclick="rtCancelInvite()">Annulla</button>`;
}

function renderRtInbox(list) {
  const ul = $("rt-inbox");
  if (!ul) return;
  ul.innerHTML = list.length ? list.map((x) => `<li><span><strong>${esc(x.name)}</strong> <small>#${x.tag}</small> · ${x.n} domande${x.opts && x.opts.kind === "music" ? " · Music" : ""}</span>
      <span class="rt-actions"><button type="button" class="chip-btn" onclick="rtRespond('${x.id}', false)">Rifiuta</button>
      <button type="button" class="btn-primary btn-sm" onclick="rtRespond('${x.id}', true)">Accetta</button></span></li>`).join("")
    : `<li class="muted">Nessun invito</li>`;
}

// banner che compare ovunque nel gioco (fuori dalle partite)
function showInviteBanner(x) {
  const el = $("rt-invite");
  if (!x) { el.className = "rt-invite hidden"; el.innerHTML = ""; RT.shownInvite = null; return; }
  if (RT.shownInvite === x.id) return;
  RT.shownInvite = x.id;
  el.innerHTML = `<div class="rt-inv-text"><span class="rt-inv-kicker">Sfida RT</span>
      <strong>${esc(x.name)} <small>#${x.tag}</small></strong><span>ti sfida · ${x.n} domande${x.opts && x.opts.kind === "music" ? " · Music" : ""}</span></div>
    <div class="rt-actions"><button type="button" class="btn-secondary btn-sm" onclick="rtRespond('${x.id}', false)">Rifiuta</button>
      <button type="button" class="btn-primary btn-sm" onclick="rtRespond('${x.id}', true)">Accetta</button></div>`;
  el.className = "rt-invite";
  SFX.coin();
}

async function rtRespond(id, accept) {
  if (RT.busy) return;
  RT.busy = true;
  RT.dismissed.add(id);
  showInviteBanner(null);
  try {
    const m = await sbRpc("rt_respond", { ...rtAuth(), p_match: id, p_accept: accept });
    if (accept && m.status === "live") rtStartMatch(m);
    else rtPoll(true);
  } catch (e) {
    toast(rtErr(e), "warn");
  } finally {
    RT.busy = false;
  }
}

// ---------- CONTROLLO PERIODICO ----------
async function rtPoll(force = false) {
  if (!rtReady() || RT.m || document.hidden) return;
  const onRt = $("rt-screen").classList.contains("active");
  const gap = onRt || RT.pending ? RT_FAST_MS : RT_INBOX_MS;
  if (!force && Date.now() - RT.lastPoll < gap - 100) return;
  // si lascia la schermata Sfida con un invito aperto: si annulla
  if (RT.pending && !onRt && RT.pending.status === "invited") { rtCancelInvite(); return; }
  RT.lastPoll = Date.now();
  let r;
  try { r = await sbRpc("rt_inbox", rtAuth()); }
  catch (e) {
    const msg = rtErr(e);
    if (onRt && RT.unavailable) $("rt-status").textContent = msg;
    return;
  }
  if (RT.m) return;
  if (r.tag && saveData.tag !== r.tag) { saveData.tag = r.tag; persist(); }
  if ($("rt-my-tag") && saveData.tag) $("rt-my-tag").textContent = `#${saveData.tag}`;
  const incoming = (r.incoming || []).filter((x) => !RT.dismissed.has(x.id));
  renderRtInbox(incoming);
  const a = r.active;
  if (a && a.role === "host" && RT.pending && a.id === RT.pending.id) {
    if (a.status === "live") { RT.pending = null; renderRtPending(); return rtStartMatch(a); }
    if (a.status === "declined") { toast(`${a.opp.name} ha rifiutato la sfida`, "warn"); RT.pending = null; renderRtPending(); }
  } else if (a && a.status === "live" && !RT.m && !inGame()) {
    // partita già in corso (es. pagina ricaricata): si rientra
    return rtStartMatch(a);
  } else if (RT.pending && (!a || a.id !== RT.pending.id)) {
    RT.pending = null; renderRtPending(); toast("Invito scaduto", "warn");
  }
  if (!inGame() && !onRt) showInviteBanner(incoming[0] || null);
  else showInviteBanner(null);
}
setInterval(() => rtPoll(false), 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) rtPoll(true); });

// ---------- PARTITA ----------
function rtFindQuestion(id) {
  for (const cat of [...QUIZ_DATA, ...MUSIC]) {
    const q = cat.questions.find((x) => x.id === id);
    if (q) return withMeta(q, cat);
  }
  return null;
}

async function rtStartMatch(m) {
  if (RT.m) return;
  showInviteBanner(null);
  let questions = (m.questions || []).map(rtFindQuestion);
  // domande che esistono solo online (nuove): si scaricano
  const missing = (m.questions || []).filter((id, i) => !questions[i]);
  if (missing.length && onlineEnabled()) {
    try {
      const extra = await Bank.byIds(missing);
      questions = questions.map((q, i) => q || extra.find((x) => x.id === m.questions[i]) || null);
    } catch (e) {}
  }
  questions = questions.filter(Boolean);
  if (questions.length < 3) { toast("Domande non trovate: aggiorna la pagina", "bad"); return; }
  const kind = (m.opts && m.opts.kind) || "quiz";
  const offset = Date.parse(m.now) - Date.now();
  RT.m = {
    id: m.id, role: m.role, kind, timer: Math.max(5, Math.min(60, +(m.opts && m.opts.timer) || 20)),
    opp: { name: m.opp.name, tag: m.opp.tag, state: m.opp.state || {}, idle: 0 },
    questions, idx: 0, score: 0, correct: 0, streak: 0, best: 0, answered: 0,
    powers: { fifty: true, time: true }, done: false, over: false, startAt: Date.parse(m.started_at) - offset,
    syncTimer: null, lastOppI: 0, sending: false,
  };
  const me = saveData.playerName;
  musicActive = kind === "music";
  await showLoading("Sfida RT", `${me} vs ${RT.m.opp.name}`, "rt", "electric");
  await rtCountdown();
  if (!RT.m) return;
  trackStart("rt");
  $("rt-bar-me").textContent = me;
  $("rt-bar-opp").textContent = RT.m.opp.name;
  $("rt-bar").classList.remove("hidden");
  rtRenderBar();
  RT.m.syncTimer = setInterval(() => rtSync(null), RT_SYNC_MS);
  rtAskNext();
}

async function rtCountdown() {
  const el = $("rt-count");
  const left = () => ((RT.m ? RT.m.startAt : 0) - Date.now()) / 1000;
  if (left() <= 0.3 || window.NEXUS_FAST) return;
  el.className = "rt-count";
  let last = null;
  while (RT.m && left() > 0) {
    const n = Math.ceil(left());
    if (n !== last) {
      last = n;
      el.innerHTML = `<span class="rt-num">${n}</span><small>Si parte con ${esc(RT.m.opp.name)}</small>`;
      SFX.tick();
    }
    await sleep(100);
  }
  el.innerHTML = `<span class="rt-num go">Via!</span>`;
  SFX.zap();
  await sleep(450);
  el.className = "rt-count hidden";
  el.innerHTML = "";
}

function rtAskNext() {
  const g = RT.m;
  if (!g || g.over) return;
  if (g.idx >= g.questions.length) return rtFinish();
  const q = g.questions[g.idx];
  if (q.music) prefetchSong(g.questions[g.idx + 1]);
  else if (g.idx % 4 === 0) prefetchImages(g.questions.slice(g.idx + 1, g.idx + 5));
  presentQuestion(q, {
    label: q.category,
    points: q.diff,
    playerName: saveData.playerName,
    score: g.score,
    combo: comboMult(g.streak),
    progress: [g.idx + 1, g.questions.length],
    powerups: g.powers,
    timer: g.timer,
    rt: true,
    fx: "clash",
    onResolve(ok, bonus) {
      g.answered++;
      trackAnswer(q.category, ok);
      let delta = 0;
      const lines = [];
      if (ok) {
        g.streak++;
        g.best = Math.max(g.best, g.streak);
        g.correct++;
        const mult = comboMult(g.streak);
        delta = Math.round((q.diff + bonus) * mult);
        g.score += delta;
        lines.push(`Base +${q.diff}`);
        if (bonus) lines.push(`Rapidità +${bonus}`);
        if (mult > 1) lines.push(`Combo x${mult}`);
      } else {
        if (g.streak >= 3) lines.push("Combo persa");
        g.streak = 0;
      }
      rtRenderBar();
      rtSync({ i: g.answered, s: g.score, c: g.correct, last: ok ? 1 : 0 });
      return { delta, total: g.score, combo: comboMult(g.streak), lines };
    },
    onContinue() {
      g.idx++;
      rtAskNext();
    },
  });
}

function rtState(extra = {}) {
  const g = RT.m;
  return { i: g.answered, s: g.score, c: g.correct, n: g.questions.length, ...extra };
}

async function rtSync(state) {
  const g = RT.m;
  if (!g || !rtReady()) return;
  if (!state && g.sending) return;
  g.sending = true;
  try {
    const r = await sbRpc("rt_sync", { ...rtAuth(), p_match: g.id, p_state: state ? rtState(state) : null });
    if (RT.m !== g) return;
    g.opp.state = r.opp.state || {};
    g.opp.idle = r.opp.idle || 0;
    rtRenderBar();
    if (g.done) rtCheckEnd();
  } catch (e) {
    // rete instabile: si riprova al giro dopo
  } finally {
    g.sending = false;
  }
}

function rtRenderBar() {
  const g = RT.m;
  if (!g) return;
  const n = g.questions.length;
  const os = g.opp.state || {};
  $("rt-fill-me").style.transform = `scaleX(${Math.min(1, g.answered / n)})`;
  $("rt-fill-opp").style.transform = `scaleX(${Math.min(1, (os.i || 0) / n)})`;
  $("rt-score-me").textContent = g.score;
  $("rt-score-opp").textContent = os.s || 0;
  const flag = $("rt-flag-opp"), row = $("rt-row-opp");
  flag.textContent = os.quit ? "ritirato" : os.done ? "finito" : g.opp.idle > 20 ? "offline" : `${os.i || 0}/${n}`;
  if ((os.i || 0) > g.lastOppI) {
    g.lastOppI = os.i;
    row.classList.remove("hit", "miss");
    void row.offsetWidth;
    row.classList.add(os.last ? "hit" : "miss");
  }
  const lead = g.score - (os.s || 0);
  $("rt-bar").dataset.lead = lead > 0 ? "me" : lead < 0 ? "opp" : "tie";
  if ($("rt-wait-box")) rtRenderWait();
}

function rtFinish() {
  const g = RT.m;
  if (!g || g.done) return;
  g.done = true;
  stopTimer();
  stopSong();
  trackEnd();
  rtSync({ done: true });
  $("rt-bar").classList.add("hidden");
  setResultMark("VS", "win");
  $("result-again-btn").onclick = rtRematch;
  $("result-title").textContent = "Partita finita";
  $("result-details").innerHTML = `<div class="setup-group stagger-item" style="--i:0; text-align:center" id="rt-wait-box"></div>`;
  showScreen("result-screen");
  rtRenderWait();
  rtCheckEnd();
}

function rtRenderWait() {
  const g = RT.m, box = $("rt-wait-box");
  if (!g || !box || g.over) return;
  const os = g.opp.state || {}, n = g.questions.length;
  box.innerHTML = `<div class="result-mode">Sfida RT</div>
    <div class="rt-final">
      <div><small>${esc(saveData.playerName)}</small><strong>${g.score}</strong><span>${g.correct}/${n}</span></div>
      <div class="vs">VS</div>
      <div><small>${esc(g.opp.name)}</small><strong>${os.s || 0}</strong><span>${os.i || 0}/${n}</span></div>
    </div>
    <div class="rt-wait"><span class="rt-dots"><i></i><i></i><i></i></span><span>Aspettando ${esc(g.opp.name)}...</span></div>`;
}

function rtCheckEnd() {
  const g = RT.m;
  if (!g || !g.done || g.over) return;
  const os = g.opp.state || {};
  const gone = g.opp.idle > RT_IDLE_LOST;
  if (!os.done && !os.quit && !gone) return;
  g.over = true;
  clearInterval(g.syncTimer);
  const n = g.questions.length;
  const oppScore = os.s || 0, oppCorrect = os.c || 0;
  let outcome;
  if (os.quit || (gone && !os.done)) outcome = "win";
  else if (g.score !== oppScore) outcome = g.score > oppScore ? "win" : "lose";
  else if (g.correct !== oppCorrect) outcome = g.correct > oppCorrect ? "win" : "lose";
  else outcome = "tie";
  const note = os.quit ? `${g.opp.name} si è ritirato` : gone && !os.done ? `${g.opp.name} si è disconnesso` : "";
  if (outcome === "win") recordWin(saveData.playerName);
  const stars = starsFor(g.correct, n);
  setResultMark(outcome === "win" ? "#1" : outcome === "tie" ? "=" : "GG", outcome === "lose" ? "lose" : "win");
  $("result-title").textContent = outcome === "win" ? "Hai vinto la sfida!" : outcome === "tie" ? "Pareggio!" : `Vince ${g.opp.name}`;
  $("result-details").innerHTML = `<div class="setup-group stagger-item" style="--i:0; text-align:center">
    <div class="result-mode">Sfida RT${note ? " · " + esc(note) : ""}</div>
    <div class="rt-final">
      <div class="${outcome === "win" ? "won" : ""}"><small>${esc(saveData.playerName)}</small><strong id="rt-final-me">0</strong><span>${g.correct}/${n}</span></div>
      <div class="vs">VS</div>
      <div class="${outcome === "lose" ? "won" : ""}"><small>${esc(g.opp.name)}</small><strong>${oppScore}</strong><span>${oppCorrect}/${os.i || 0}</span></div>
    </div>
    ${starsHtml(stars, n ? g.correct / n : 0)}
    <div class="stat-tiles"><div class="stat-tile">Serie migliore<strong>${g.best}</strong></div><div class="stat-tile">Esatte<strong>${g.correct}/${n}</strong></div></div>
  </div>`;
  $("result-again-btn").textContent = "Rivincita";
  animateNumber($("rt-final-me"), 0, g.score, 1200);
  playStars(stars);
  if (outcome === "win") { SFX.win(); setTimeout(() => confettiRain(2600), 300); } else if (outcome === "lose") SFX.lose();
  RT.last = { name: g.opp.name, tag: g.opp.tag, kind: g.kind };
  RT.m = null;
}

function rtRematch() {
  const last = RT.last;
  openRt();
  if (last) {
    $("rt-target").value = `#${last.tag}`;
    $("rt-kind").querySelectorAll(".chip-btn").forEach((x) => x.classList.toggle("on", x.dataset.kind === last.kind));
    rtSendInvite();
  }
}

// uscita dalla partita (Menu): conta come ritiro
function rtLeave() {
  $("rt-bar").classList.add("hidden");
  $("rt-count").className = "rt-count hidden";
  const g = RT.m;
  if (!g) return;
  clearInterval(g.syncTimer);
  if (!g.done) {
    g.done = true;
    sbRpc("rt_sync", { ...rtAuth(), p_match: g.id, p_state: rtState({ done: true, quit: true }) }).catch(() => {});
  }
  RT.m = null;
}
window.addEventListener("pagehide", () => {
  const g = RT.m;
  if (!g || g.done || !rtReady()) return;
  try {
    fetch(`${SB_URL}/rest/v1/rpc/rt_sync`, { method: "POST", headers: sbHeaders(), keepalive: true,
      body: JSON.stringify({ ...rtAuth(), p_match: g.id, p_state: rtState({ done: true, quit: true }) }) });
  } catch (e) {}
});

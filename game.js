// --- STATO PERSISTENTE (LOCALSTORAGE) ---
const STORAGE_KEY = "nexus_arena_save_v1";

let saveData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
  usedIds: [],
  cycles: {},
  hallOfFame: {}
};

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  const usedEl = document.getElementById("hud-used");
  const winsEl = document.getElementById("hud-wins");
  if (usedEl) usedEl.innerText = saveData.usedIds.length;
  if (winsEl) winsEl.innerText = Object.values(saveData.hallOfFame).reduce((a, b) => a + b, 0);
}

// --- INIZIALIZZAZIONE DROPDOWN CUSTOM ANIMATI ---
function initCustomSelects(root = document) {
  root.querySelectorAll(".custom-select").forEach(select => {
    if (select.dataset.bound) return;
    select.dataset.bound = "1";

    const trigger = select.querySelector(".select-trigger");
    const valueLabel = select.querySelector(".select-value");
    const hiddenInput = select.querySelector("input[type='hidden']");
    const options = select.querySelectorAll(".select-option");

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const wasOpen = select.classList.contains("open");
      closeAllSelects();
      if (!wasOpen) select.classList.add("open");
    });

    options.forEach(opt => {
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        options.forEach(o => o.classList.remove("selected"));
        opt.classList.add("selected");
        valueLabel.innerText = opt.innerText;
        hiddenInput.value = opt.dataset.value;
        select.classList.remove("open");
        hiddenInput.dispatchEvent(new Event("change"));
      });
    });
  });
}

function closeAllSelects() {
  document.querySelectorAll(".custom-select.open").forEach(s => s.classList.remove("open"));
}

document.addEventListener("click", closeAllSelects);

// --- NAVIGAZIONE E INDICATORE SCHEDE ---
function updateNavIndicator(tabIndex = 0) {
  const tabs = document.querySelectorAll(".nav-tab");
  const indicator = document.getElementById("nav-indicator");
  tabs.forEach((t, i) => t.classList.toggle("active", i === tabIndex));

  const activeTab = tabs[tabIndex];
  if (activeTab && indicator) {
    indicator.style.width = `${activeTab.offsetWidth}px`;
    indicator.style.transform = `translateX(${activeTab.offsetLeft - 4}px)`;
  }
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add("active");
    initCustomSelects(target);
  }
}

function navigateTo(screenId, tabIndex = 0) {
  closeModals();
  showScreen(screenId);
  updateNavIndicator(tabIndex);
}

// --- SISTEMA ANTI-RIPETIZIONE A CICLI ---
function getAvailableQuestions(categoryObj, count = null, difficulty = null) {
  const catName = categoryObj.category;
  if (!saveData.cycles[catName]) saveData.cycles[catName] = 1;

  let pool = categoryObj.questions.filter(q => {
    const notUsed = !saveData.usedIds.includes(q.id);
    const diffMatch = difficulty ? q.diff === difficulty : true;
    return notUsed && diffMatch;
  });

  if (pool.length === 0 || (count && pool.length < count)) {
    const catIds = categoryObj.questions.map(q => q.id);
    saveData.usedIds = saveData.usedIds.filter(id => !catIds.includes(id));
    saveData.cycles[catName] += 1;
    persist();
    alert(`Ciclo ${saveData.cycles[catName]} avviato per "${catName}". Tutte le domande della categoria sono tornate disponibili.`);
    pool = categoryObj.questions.filter(q => (difficulty ? q.diff === difficulty : true));
  }

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return count ? pool.slice(0, count) : pool;
}

function markQuestionUsed(id) {
  if (!saveData.usedIds.includes(id)) {
    saveData.usedIds.push(id);
    persist();
  }
}

function recordWin(playerName) {
  if (!playerName) return;
  const clean = playerName.trim();
  saveData.hallOfFame[clean] = (saveData.hallOfFame[clean] || 0) + 1;
  persist();
}

// --- VARIABILI DI PARTITA ---
let currentMode = null;
let timerInterval = null;
let timeLeft = 0;
let singleState = {};
let tournamentState = {};
let jeopardyState = {};

// ==========================================
// 1. MODALITA SINGOLO
// ==========================================
function setupSingle() {
  currentMode = "single";
  document.getElementById("setup-title").innerText = "Configura Partita Singola";

  let catsHtml = QUIZ_DATA.map((c, idx) => `
    <label class="cat-label stagger-item" style="--i:${idx}">
      <input type="checkbox" class="cat-check" value="${idx}" checked>
      ${c.category}
    </label>
  `).join("");

  document.getElementById("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <div class="setting-control">
        <span class="setting-label">Nome Giocatore</span>
        <input type="text" id="single-player-name" value="Giocatore 1">
      </div>
    </div>
    <div class="setup-group stagger-item" style="--i:1">
      <span class="setting-label">Argomenti attivi</span>
      <div class="cat-checkboxes">${catsHtml}</div>
    </div>
  `;

  document.getElementById("start-game-btn").onclick = startSingle;
  showScreen("setup-screen");
}

function startSingle() {
  const name = document.getElementById("single-player-name").value || "Giocatore 1";
  const selectedIdx = Array.from(document.querySelectorAll(".cat-check:checked")).map(el => parseInt(el.value));
  if (selectedIdx.length === 0) return alert("Seleziona almeno un argomento.");

  const totalRounds = parseInt(document.getElementById("rounds-setting").value);
  let allQuestions = [];

  selectedIdx.forEach(idx => {
    const avail = getAvailableQuestions(QUIZ_DATA[idx]);
    avail.forEach(q => allQuestions.push({ ...q, category: QUIZ_DATA[idx].category }));
  });

  allQuestions.sort(() => Math.random() - 0.5);
  allQuestions = allQuestions.slice(0, totalRounds);

  singleState = {
    player: name,
    questions: allQuestions,
    index: 0,
    score: 0,
    correctCount: 0
  };

  askNextSingleQuestion();
}

function askNextSingleQuestion() {
  if (singleState.index >= singleState.questions.length) {
    if (singleState.correctCount >= Math.ceil(singleState.questions.length / 2)) {
      recordWin(singleState.player);
    }
    document.getElementById("result-title").innerText = `Fine Sfida - ${singleState.player}`;
    document.getElementById("result-details").innerHTML = `
      <div class="setup-group stagger-item" style="--i:0; text-align:center">
        <h2>Punteggio Finale: ${singleState.score} pt</h2>
        <p style="margin-top:10px; color:var(--text-muted)">Risposte esatte: ${singleState.correctCount} su ${singleState.questions.length}</p>
      </div>
    `;
    return showScreen("result-screen");
  }

  const q = singleState.questions[singleState.index];
  presentQuestion(q, q.category, q.diff || 100, false, (isCorrect, bonus) => {
    if (isCorrect) {
      singleState.score += (q.diff || 100) + bonus;
      singleState.correctCount++;
    }
    singleState.index++;
    askNextSingleQuestion();
  });
}

// ==========================================
// 2. MODALITA TORNEO
// ==========================================
function setupTournament() {
  currentMode = "tournament";
  document.getElementById("setup-title").innerText = "Configura Torneo";

  document.getElementById("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <div class="setting-control">
        <span class="setting-label">Partecipanti</span>
        <div class="custom-select drop-down" data-target="tourney-size">
          <input type="hidden" id="tourney-size" value="4" onchange="renderTourneyInputs()">
          <button type="button" class="select-trigger">
            <span class="select-value">4 (Semifinali + Finale)</span>
            <svg class="select-arrow" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div class="select-menu">
            <div class="select-option" data-value="2">2 (Finale Secca)</div>
            <div class="select-option selected" data-value="4">4 (Semifinali + Finale)</div>
            <div class="select-option" data-value="8">8 (Quarti + Semi + Finale)</div>
          </div>
        </div>
      </div>
      <div id="tourney-players" class="player-inputs"></div>
    </div>
  `;
  renderTourneyInputs();
  document.getElementById("start-game-btn").onclick = startTournament;
  showScreen("setup-screen");
}

function renderTourneyInputs() {
  const size = parseInt(document.getElementById("tourney-size").value);
  let html = "";
  for (let i = 1; i <= size; i++) {
    html += `<input type="text" class="t-player stagger-item" style="--i:${i}" value="Giocatore ${i}" placeholder="Nome ${i}">`;
  }
  document.getElementById("tourney-players").innerHTML = html;
}

function startTournament() {
  let players = Array.from(document.querySelectorAll(".t-player")).map((el, i) => el.value.trim() || `Giocatore ${i+1}`);
  players.sort(() => Math.random() - 0.5);

  let rounds = [];
  let firstRoundMatches = [];
  for (let i = 0; i < players.length; i += 2) {
    firstRoundMatches.push({ p1: players[i], p2: players[i+1], s1: 0, s2: 0, winner: null });
  }
  rounds.push(firstRoundMatches);

  let count = firstRoundMatches.length;
  while (count > 1) {
    count = count / 2;
    let nextR = [];
    for (let i = 0; i < count; i++) {
      nextR.push({ p1: "TBD", p2: "TBD", s1: 0, s2: 0, winner: null });
    }
    rounds.push(nextR);
  }

  tournamentState = { rounds, rIdx: 0, mIdx: 0 };
  renderBracket();
  showScreen("tournament-screen");
}

function renderBracket() {
  const container = document.getElementById("bracket-container");
  container.innerHTML = tournamentState.rounds.map((round, rIdx) => {
    const roundName = rIdx === tournamentState.rounds.length - 1 ? "Finale" : `Turno ${rIdx + 1}`;
    const matchesHtml = round.map((m, mIdx) => {
      const isCurrent = (rIdx === tournamentState.rIdx && mIdx === tournamentState.mIdx && !m.winner);
      return `
        <div class="match-card stagger-item ${isCurrent ? 'current-match' : ''}" style="--i:${mIdx}">
          <div class="match-player ${m.winner === m.p1 ? 'winner' : ''}">
            <span>${m.p1}</span> <strong>${m.s1}</strong>
          </div>
          <div class="match-player ${m.winner === m.p2 ? 'winner' : ''}">
            <span>${m.p2}</span> <strong>${m.s2}</strong>
          </div>
        </div>
      `;
    }).join("");
    return `<div class="bracket-round"><h3>${roundName}</h3>${matchesHtml}</div>`;
  }).join("");

  document.getElementById("next-match-btn").onclick = playTournamentMatch;
}

function playTournamentMatch() {
  const match = tournamentState.rounds[tournamentState.rIdx][tournamentState.mIdx];
  const questionsPerPlayer = Math.max(2, Math.floor(parseInt(document.getElementById("rounds-setting").value) / 2));

  let matchQueue = [];
  for (let i = 0; i < questionsPerPlayer; i++) {
    [match.p1, match.p2].forEach(player => {
      const randCat = QUIZ_DATA[Math.floor(Math.random() * QUIZ_DATA.length)];
      const q = getAvailableQuestions(randCat, 1)[0];
      matchQueue.push({ player, q, category: randCat.category });
    });
  }

  let qIndex = 0;
  function nextTurn() {
    if (qIndex >= matchQueue.length) {
      if (match.s1 === match.s2) {
        alert(`Pareggio tra ${match.p1} e ${match.p2}. Domanda di spareggio per ${match.p1}.`);
        const randCat = QUIZ_DATA[Math.floor(Math.random() * QUIZ_DATA.length)];
        const tieQ = getAvailableQuestions(randCat, 1)[0];
        presentQuestion(tieQ, `${randCat.category} (Spareggio: ${match.p1})`, 200, false, (ok) => {
          if (ok) match.s1 += 200; else match.s2 += 200;
          finishMatch();
        });
        return;
      }
      return finishMatch();
    }

    const turn = matchQueue[qIndex];
    presentQuestion(turn.q, `${turn.category} - Turno di ${turn.player}`, 100, false, (isCorrect, bonus) => {
      if (isCorrect) {
        if (turn.player === match.p1) match.s1 += 100 + bonus;
        else match.s2 += 100 + bonus;
      }
      qIndex++;
      nextTurn();
    });
  }

  function finishMatch() {
    match.winner = match.s1 > match.s2 ? match.p1 : match.p2;
    alert(`${match.winner} vince il match (${match.s1} - ${match.s2}).`);

    const nextRoundIdx = tournamentState.rIdx + 1;
    if (nextRoundIdx < tournamentState.rounds.length) {
      const targetMatch = tournamentState.rounds[nextRoundIdx][Math.floor(tournamentState.mIdx / 2)];
      if (tournamentState.mIdx % 2 === 0) targetMatch.p1 = match.winner;
      else targetMatch.p2 = match.winner;

      tournamentState.mIdx++;
      if (tournamentState.mIdx >= tournamentState.rounds[tournamentState.rIdx].length) {
        tournamentState.rIdx++;
        tournamentState.mIdx = 0;
      }
      renderBracket();
      showScreen("tournament-screen");
    } else {
      recordWin(match.winner);
      document.getElementById("result-title").innerText = `Campione del Torneo: ${match.winner}`;
      document.getElementById("result-details").innerHTML = `
        <div class="setup-group stagger-item" style="--i:0; text-align:center">
          <p>Vittoria registrata nell'Albo d'Oro.</p>
        </div>
      `;
      showScreen("result-screen");
    }
  }

  nextTurn();
}

// ==========================================
// 3. MODALITA JEOPARDY
// ==========================================
function setupJeopardy() {
  currentMode = "jeopardy";
  document.getElementById("setup-title").innerText = "Configura Jeopardy";

  document.getElementById("setup-content").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      <div class="setting-control">
        <span class="setting-label">Giocatori / Squadre</span>
        <div class="custom-select drop-down" data-target="jeo-count">
          <input type="hidden" id="jeo-count" value="3" onchange="renderJeoInputs()">
          <button type="button" class="select-trigger">
            <span class="select-value">3 Squadre</span>
            <svg class="select-arrow" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <div class="select-menu">
            <div class="select-option" data-value="2">2 Squadre</div>
            <div class="select-option selected" data-value="3">3 Squadre</div>
            <div class="select-option" data-value="4">4 Squadre</div>
            <div class="select-option" data-value="5">5 Squadre</div>
            <div class="select-option" data-value="6">6 Squadre</div>
          </div>
        </div>
      </div>
      <div id="jeo-players" class="player-inputs"></div>
    </div>
  `;
  renderJeoInputs();
  document.getElementById("start-game-btn").onclick = startJeopardy;
  showScreen("setup-screen");
}

function renderJeoInputs() {
  const count = parseInt(document.getElementById("jeo-count").value);
  let html = "";
  for (let i = 1; i <= count; i++) {
    html += `<input type="text" class="j-player stagger-item" style="--i:${i}" value="Squadra ${i}" placeholder="Nome ${i}">`;
  }
  document.getElementById("jeo-players").innerHTML = html;
}

function startJeopardy() {
  const players = Array.from(document.querySelectorAll(".j-player")).map((el, i) => ({
    name: el.value.trim() || `Squadra ${i+1}`,
    score: 0
  }));

  const values = [100, 200, 300, 400, 500];
  const categories = QUIZ_DATA.slice(0, 6);

  let board = categories.map(cat => {
    return values.map(val => {
      const qList = getAvailableQuestions(cat, 1, val);
      const q = qList[0] || getAvailableQuestions(cat, 1)[0];
      return {
        category: cat.category,
        value: val,
        question: q,
        used: false,
        dailyDouble: Math.random() < 0.12
      };
    });
  });

  jeopardyState = {
    players,
    turn: 0,
    board,
    remaining: categories.length * values.length
  };

  renderJeopardy();
  showScreen("jeopardy-screen");
}

function renderJeopardy() {
  document.getElementById("jeopardy-scoreboard").innerHTML = jeopardyState.players.map((p, idx) => `
    <div class="player-score-card ${idx === jeopardyState.turn ? 'active-turn' : ''}">
      <div>${p.name}</div>
      <strong style="font-size:1.3rem; color:var(--gold)">${p.score}</strong>
    </div>
  `).join("");

  document.getElementById("jeopardy-current-player").innerText = jeopardyState.players[jeopardyState.turn].name;

  const grid = document.getElementById("jeopardy-grid");
  grid.innerHTML = jeopardyState.board.map((col, cIdx) => {
    const cellsHtml = col.map((cell, rIdx) => `
      <div class="jeopardy-cell stagger-item ${cell.used ? 'used' : ''}"
           style="--i:${cIdx + rIdx}"
           onclick="${cell.used ? '' : `selectJeopardyCell(${cIdx}, ${rIdx})`}">
        ${cell.used ? '-' : cell.value}
      </div>
    `).join("");

    return `
      <div class="jeopardy-col">
        <div class="jeopardy-header">${col[0].category}</div>
        ${cellsHtml}
      </div>
    `;
  }).join("");
}

function selectJeopardyCell(cIdx, rIdx) {
  const cell = jeopardyState.board[cIdx][rIdx];
  cell.used = true;
  jeopardyState.remaining--;

  const activePlayer = jeopardyState.players[jeopardyState.turn];
  const points = cell.dailyDouble ? cell.value * 2 : cell.value;

  presentQuestion(cell.question, `${cell.category} (${activePlayer.name})`, points, cell.dailyDouble, (isCorrect) => {
    if (isCorrect) {
      activePlayer.score += points;
    } else {
      activePlayer.score -= Math.floor(points / 2);
    }

    jeopardyState.turn = (jeopardyState.turn + 1) % jeopardyState.players.length;

    if (jeopardyState.remaining <= 0) {
      endJeopardyEarly();
    } else {
      renderJeopardy();
      showScreen("jeopardy-screen");
    }
  });
}

function endJeopardyEarly() {
  const sorted = [...jeopardyState.players].sort((a, b) => b.score - a.score);
  recordWin(sorted[0].name);

  document.getElementById("result-title").innerText = `Vincitore Jeopardy: ${sorted[0].name}`;
  document.getElementById("result-details").innerHTML = `
    <div class="setup-group stagger-item" style="--i:0">
      ${sorted.map((p, i) => `<p style="font-size:1.1rem; margin:8px 0;">${i+1}. <strong>${p.name}</strong>: ${p.score} pt</p>`).join("")}
    </div>
  `;
  showScreen("result-screen");
}

// ==========================================
// MOTORE CONDIVISO DOMANDA, IMMAGINI & TIMER
// ==========================================
let currentCallback = null;

function presentQuestion(qObj, categoryLabel, points, isDouble, onComplete) {
  markQuestionUsed(qObj.id);
  currentCallback = onComplete;

  document.getElementById("q-category").innerText = categoryLabel;
  document.getElementById("q-points").innerText = `${points} pt`;
  document.getElementById("q-text").innerText = qObj.q;
  document.getElementById("q-feedback").classList.add("hidden");

  // Gestione immagine opzionale
  const mediaBox = document.getElementById("q-media");
  const imgEl = document.getElementById("q-img");
  if (qObj.image) {
    imgEl.onerror = () => mediaBox.classList.add("hidden");
    imgEl.src = qObj.image;
    mediaBox.classList.remove("hidden");
  } else {
    imgEl.src = "";
    mediaBox.classList.add("hidden");
  }

  const doubleBanner = document.getElementById("q-double-banner");
  if (isDouble) doubleBanner.classList.remove("hidden");
  else doubleBanner.classList.add("hidden");

  const optionsGrid = document.getElementById("q-options");
  const openControls = document.getElementById("q-open-controls");

  if (qObj.type === "open") {
    optionsGrid.innerHTML = "";
    openControls.classList.remove("hidden");
    document.getElementById("q-open-answer").innerText = `Risposta: ${qObj.answerText}`;
    document.getElementById("q-open-answer").classList.add("hidden");
    document.getElementById("judge-buttons").classList.add("hidden");
  } else {
    openControls.classList.add("hidden");
    optionsGrid.innerHTML = qObj.options.map((opt, idx) => `
      <button class="option-btn stagger-item" style="--i:${idx}" onclick="selectChoice(${idx}, ${qObj.answer})">${opt}</button>
    `).join("");
  }

  startTimer();
  showScreen("question-screen");
}

function startTimer() {
  clearInterval(timerInterval);
  const setting = parseInt(document.getElementById("timer-setting").value);
  const timerBox = document.getElementById("q-timer");
  timerBox.classList.remove("urgent");

  if (setting === 0) {
    timerBox.innerText = "INF";
    timeLeft = 0;
    return;
  }

  timeLeft = setting;
  timerBox.innerText = timeLeft;

  timerInterval = setInterval(() => {
    timeLeft--;
    timerBox.innerText = timeLeft;
    if (timeLeft <= 5 && timeLeft > 0) timerBox.classList.add("urgent");
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      timerBox.classList.remove("urgent");
      handleAnswer(false, true);
    }
  }, 1000);
}

function selectChoice(selectedIdx, correctIdx) {
  clearInterval(timerInterval);
  document.getElementById("q-timer").classList.remove("urgent");
  const buttons = document.querySelectorAll(".option-btn");
  buttons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === correctIdx) btn.classList.add("correct");
    else if (idx === selectedIdx) btn.classList.add("wrong");
  });

  handleAnswer(selectedIdx === correctIdx);
}

function revealOpenAnswer() {
  clearInterval(timerInterval);
  document.getElementById("q-timer").classList.remove("urgent");
  document.getElementById("q-open-answer").classList.remove("hidden");
  document.getElementById("judge-buttons").classList.remove("hidden");
}

function handleAnswer(isCorrect, isTimeout = false) {
  clearInterval(timerInterval);
  document.getElementById("q-timer").classList.remove("urgent");
  const feedback = document.getElementById("q-feedback");
  feedback.classList.remove("hidden");

  const speedBonus = isCorrect && timeLeft > 0 ? timeLeft * 2 : 0;

  if (isTimeout) {
    feedback.innerHTML = `Tempo scaduto. <br><button class="btn-primary btn-sm" style="margin-top:10px" onclick="proceedAfterQuestion(false, 0)">Continua</button>`;
  } else if (isCorrect) {
    feedback.innerHTML = `Risposta Esatta ${speedBonus > 0 ? `(+${speedBonus} pt bonus rapidita)` : ''} <br><button class="btn-primary btn-sm" style="margin-top:10px" onclick="proceedAfterQuestion(true, ${speedBonus})">Continua</button>`;
  } else {
    feedback.innerHTML = `Risposta Errata. <br><button class="btn-primary btn-sm" style="margin-top:10px" onclick="proceedAfterQuestion(false, 0)">Continua</button>`;
  }
}

function proceedAfterQuestion(isCorrect, bonus) {
  if (currentCallback) currentCallback(isCorrect, bonus);
}

// ==========================================
// SYNC & STATISTICHE (MODALI ANIMATE)
// ==========================================
function openSyncModal() {
  updateNavIndicator(2);
  document.getElementById("sync-data").value = btoa(JSON.stringify(saveData));
  document.getElementById("sync-modal").classList.add("open");
}

function exportProgress() {
  const code = btoa(JSON.stringify(saveData));
  const area = document.getElementById("sync-data");
  area.value = code;
  area.select();
  navigator.clipboard.writeText(code);
  alert("Codice copiato negli appunti.");
}

function importProgress() {
  try {
    const raw = document.getElementById("sync-data").value.trim();
    const decoded = JSON.parse(atob(raw));
    if (!decoded.usedIds || !decoded.hallOfFame) throw new Error();
    saveData = decoded;
    persist();
    alert("Progressi e Albo d'Oro importati.");
    closeModals();
  } catch (e) {
    alert("Codice non valido.");
  }
}

function openStatsModal() {
  updateNavIndicator(1);
  const hofEntries = Object.entries(saveData.hallOfFame).sort((a, b) => b[1] - a[1]);
  const hofHtml = hofEntries.length
    ? hofEntries.map(([name, wins], idx) => `<li class="stagger-item" style="--i:${idx}"><strong>${name}</strong> &mdash; ${wins} vittorie</li>`).join("")
    : `<li>Nessuna vittoria registrata ancora.</li>`;

  const cyclesHtml = QUIZ_DATA.map((cat, idx) => {
    const total = cat.questions.length;
    const usedInCat = cat.questions.filter(q => saveData.usedIds.includes(q.id)).length;
    const cycleNum = saveData.cycles[cat.category] || 1;
    return `<li class="stagger-item" style="--i:${idx}"><strong>${cat.category}</strong> &mdash; Ciclo ${cycleNum} (${usedInCat}/${total} giocate)</li>`;
  }).join("");

  document.getElementById("stats-content").innerHTML = `
    <div style="margin-bottom:16px">
      <span class="setting-label">Vittorie Storiche</span>
      <ul class="stats-list">${hofHtml}</ul>
    </div>
    <div>
      <span class="setting-label">Stato Cicli Anti-Ripetizione</span>
      <ul class="stats-list">${cyclesHtml}</ul>
    </div>
  `;
  document.getElementById("stats-modal").classList.add("open");
}

function resetHistory() {
  if (confirm("Vuoi azzerare lo storico delle domande usate? L'Albo d'Oro restera salvo.")) {
    saveData.usedIds = [];
    saveData.cycles = {};
    persist();
    openStatsModal();
  }
}

function closeModals() {
  document.querySelectorAll(".modal").forEach(m => m.classList.remove("open"));
  updateNavIndicator(0);
}

function handleBackdropClick(e, modalId) {
  if (e.target.id === modalId) closeModals();
}

// --- AVVIO ---
window.addEventListener("DOMContentLoaded", () => {
  persist();
  initCustomSelects();
  updateNavIndicator(0);
});

window.addEventListener("resize", () => {
  const activeIdx = Array.from(document.querySelectorAll(".nav-tab")).findIndex(t => t.classList.contains("active"));
  if (activeIdx >= 0) updateNavIndicator(activeIdx);
});
"use strict";
/* =========================================================
   NEXUS ARENA - Banca domande
   Le domande arrivano da Supabase (tabella questions) con:
   - niente ripetizioni per giocatore finché il filtro non è esaurito
   - filtri per categoria e difficoltà (1 facile, 2 media, 3 difficile)
   Se Supabase non risponde o è vuoto, il gioco usa domande.js e musica.js.
   ========================================================= */

const LEVELS = [1, 2, 3];
const LEVEL_NAMES = { 1: "Facili", 2: "Medie", 3: "Difficili" };
const levelOf = (q) => q.difficulty || (q.diff <= 200 ? 1 : q.diff === 300 ? 2 : 3);

const Bank = {
  remote: false,        // true quando Supabase ha la banca domande
  counts: null,         // { quiz: { "Sport": {1: n, 2: n, 3: n, all: n} }, music: {...} }
  total: 0,
  extra: new Map(),     // categorie che esistono solo online (Step 2)
  seenBuf: [],
  pool: [],             // riserva per il Torneo
  poolBusy: null,

  async init() {
    try {
      const c = JSON.parse(localStorage.getItem("nexus_bank_counts"));
      if (c && Date.now() - c.t < 6 * 3600e3) this.applyCounts(c.rows);
    } catch (e) {}
    if (!onlineEnabled()) return;
    try {
      const rows = await sbRpc("question_counts", {});
      this.applyCounts(rows);
      try { localStorage.setItem("nexus_bank_counts", JSON.stringify({ t: Date.now(), rows })); } catch (e) {}
    } catch (e) {
      this.remote = false;   // funzione assente o rete giù: si resta sui file locali
    }
  },

  applyCounts(rows) {
    if (!Array.isArray(rows)) return;
    const counts = { quiz: {}, music: {} };
    let total = 0;
    rows.forEach((r) => {
      const sec = counts[r.section] || (counts[r.section] = {});
      const c = sec[r.category] || (sec[r.category] = { 1: 0, 2: 0, 3: 0, all: 0 });
      c[r.difficulty] = (c[r.difficulty] || 0) + r.n;
      c.all += r.n;
      total += r.n;
    });
    this.counts = counts;
    this.total = total;
    this.remote = total >= 50;
    const sub = $("hero-subtitle");
    if (sub && this.remote) sub.textContent = `${total.toLocaleString("it-IT")} domande`;
  },

  // elenco categorie da mostrare (locali + quelle nuove online)
  cats(section) {
    const local = section === "music" ? MUSIC : QUIZ_DATA;
    if (!this.remote || !this.counts) return local;
    const online = this.counts[section] || {};
    const out = local.filter((c) => online[c.category]);
    Object.keys(online).sort((a, b) => a.localeCompare(b, "it")).forEach((name) => {
      if (!out.some((c) => c.category === name)) out.push(this.catObj(name, section));
    });
    return out.length ? out : local;
  },

  catObj(name, section) {
    const local = (section === "music" ? MUSIC : QUIZ_DATA).find((c) => c.category === name);
    if (local) return local;
    const key = section + "|" + name;
    if (!this.extra.has(key)) this.extra.set(key, { category: name, questions: [], remoteOnly: true, section });
    return this.extra.get(key);
  },

  count(cat, diffs, section) {
    const lv = diffs && diffs.length ? diffs : LEVELS;
    if (this.remote && this.counts) {
      const c = (this.counts[section] || {})[cat.category];
      if (c) return lv.reduce((a, d) => a + (c[d] || 0), 0);
    }
    return cat.questions.filter((q) => lv.includes(levelOf(q))).length;
  },

  // riga del database -> formato del gioco (giusta per prima, answer per Vero/Falso)
  toGame(row) {
    const options = row.options.slice();
    const q = {
      id: row.id, difficulty: row.difficulty, diff: row.points || this.points(row.difficulty, row.id), fixed: row.points || 0,
      q: row.q, options, category: row.category, section: row.section,
    };
    if (options.length === 2) q.answer = row.correct;
    else if (row.correct > 0) options.unshift(options.splice(row.correct, 1)[0]);
    if (row.img) q.img = row.img;
    if (row.audio) q.audio = row.audio;
    if (row.explanation) q.explanation = row.explanation;
    return q;
  },
  // le domande nuove hanno solo la difficoltà 1-3: i punti si ricavano (sempre uguali per la stessa domanda)
  points(level, id) {
    let h = 0;
    for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    const odd = Math.abs(h) % 2 === 1;
    return level === 1 ? (odd ? 200 : 100) : level === 2 ? 300 : odd ? 500 : 400;
  },

  auth() {
    return onlineReady() ? { p_name: saveData.playerName, p_secret: saveData.secret } : { p_name: null, p_secret: null };
  },

  async fetch(plan, exclude = [], withPlayer = null) {
    const guest = !onlineReady();
    const ex = [...new Set([...exclude, ...(guest ? saveData.recent.slice(0, 300) : [])])].slice(0, 400);
    const body = { ...this.auth(), p_plan: plan, p_exclude: ex };
    let r;
    if (withPlayer && !guest) {
      try { r = await sbRpc("get_questions", { ...body, p_with: withPlayer }); }
      catch (e) { if (!/PGRST202|^404/.test(e.message)) throw e; }     // database senza lo script 06
    }
    if (!r) r = await sbRpc("get_questions", body);
    return (r && Array.isArray(r.questions) ? r.questions : []).map((row) => this.toGame(row));
  },

  // raggruppa per categoria, nel formato che usa buildRun
  group(list, section) {
    const map = new Map();
    list.forEach((q) => {
      if (!map.has(q.category)) map.set(q.category, { category: q.category, questions: [], section });
      map.get(q.category).questions.push(q);
    });
    return [...map.values()];
  },

  // domande per Singolo / Music / Sfida RT
  async run(cats, mode, rounds, diffs, section, withPlayer = null) {
    const lv = diffs && diffs.length ? diffs : LEVELS;
    const names = cats.map((c) => c.category);
    let plan;
    if (mode === "classic") {
      // esattamente "rounds" domande, divise tra le difficoltà scelte (niente scarti)
      const base = Math.floor(rounds / lv.length);
      let extra = rounds - base * lv.length;
      plan = lv.map((d) => ({ section, categories: names, difficulty: [d], n: base + (extra-- > 0 ? 1 : 0) }));
    } else if (mode === "survival") {
      plan = lv.map((d) => ({ section, categories: names, difficulty: [d], n: d === 3 ? 24 : 8 }));
    } else {
      plan = [{ section, categories: names, difficulty: lv, n: 45 }];
    }
    let list = await this.fetch(plan, [], withPlayer);
    // una difficoltà con poche domande: si completa con le altre scelte
    const want = mode === "classic" ? rounds : 12;
    if (list.length < want) {
      const more = await this.fetch([{ section, categories: names, difficulty: lv, n: want - list.length }], list.map((q) => q.id), withPlayer);
      list = list.concat(more);
    }
    if (!list.length) return null;
    return buildRun(this.group(list, section), mode, rounds, { fresh: true });
  },

  // altre domande quando Survival o Blitz finiscono la scorta
  async more(state) {
    const section = state.music ? "music" : "quiz";
    const list = await this.fetch([{ section, categories: state.categories.map((c) => c.category), difficulty: state.diffs || LEVELS, n: 30 }],
      state.questions.slice(-200).map((q) => q.id));
    return list.length ? buildRun(this.group(list, section), "blitz", 0, { fresh: true }) : [];
  },

  // tabellone Jeopardy: per ogni argomento 2 facili, 1 media, 2 difficili.
  // Delle difficili se ne chiedono di più: 500 e 400 vanno alle più toste (quelle segnate 500, poi 400)
  async jeopardy(categories) {
    const plan = [];
    categories.forEach((c) => {
      plan.push({ section: "quiz", categories: [c.category], difficulty: [1], n: 2 });
      plan.push({ section: "quiz", categories: [c.category], difficulty: [2], n: 1 });
      plan.push({ section: "quiz", categories: [c.category], difficulty: [3], n: 8 });
    });
    let list = await this.fetch(plan);
    // colonne incomplete (argomento con poche domande di un livello): si completa con gli altri livelli
    const short = categories.filter((c) => list.filter((q) => q.category === c.category).length < 5);
    if (short.length) {
      const extra = await this.fetch(short.map((c) => ({ section: "quiz", categories: [c.category], n: 5 - list.filter((q) => q.category === c.category).length })), list.map((q) => q.id));
      list = list.concat(extra);
    }
    const cols = {};
    categories.forEach((c) => {
      const mine = list.filter((q) => q.category === c.category);
      const by = (d) => mine.filter((q) => q.difficulty === d);
      const hardness = (q) => (q.fixed === 500 ? 2 : q.fixed === 400 ? 1 : 0);
      const hard = by(3).sort((a, b) => hardness(b) - hardness(a));
      const want = [[1, 100], [1, 200], [2, 300], [3, 400], [3, 500]];
      const used = new Set();
      // prima la casella da 500 (la più difficile), poi la 400
      const pick500 = hard[0];
      if (pick500) used.add(pick500.id);
      cols[c.category] = want.map(([d, val]) => {
        if (val === 500 && pick500) return withMeta({ ...pick500, diff: val }, c);
        const q = (d === 3 ? hard : by(d)).find((x) => !used.has(x.id)) || mine.find((x) => !used.has(x.id) && x.difficulty >= d)
          || mine.find((x) => !used.has(x.id));
        if (!q) return null;
        used.add(q.id);
        return withMeta({ ...q, diff: val }, c);
      });
    });
    return cols;
  },

  // riserva per il Torneo (domande a caso da tutti gli argomenti)
  fillPool() {
    if (this.poolBusy) return this.poolBusy;
    const have = this.pool.map((q) => q.id);
    this.poolBusy = this.fetch([{ section: "quiz", n: 40 }], have)
      .then((list) => { this.pool.push(...list.map((q) => withMeta(q, this.catObj(q.category, "quiz")))); })
      .catch(() => {})
      .finally(() => { this.poolBusy = null; });
    return this.poolBusy;
  },
  takeFromPool(exclude) {
    const i = this.pool.findIndex((q) => !exclude.has(q.id));
    if (this.pool.length < 10) this.fillPool();
    return i >= 0 ? this.pool.splice(i, 1)[0] : null;
  },

  async byIds(ids) {
    const rows = await sbRpc("questions_by_ids", { p_ids: ids });
    return (rows || []).map((row) => {
      const q = this.toGame(row);
      return withMeta(q, this.catObj(q.category, q.section));
    });
  },

  // domande mostrate: si segnano come viste sul server, a gruppi
  noteSeen(id) {
    if (!this.remote || !onlineReady()) return;
    this.seenBuf.push(id);
    if (this.seenBuf.length >= 5) this.flush();
  },
  flush(keepalive = false) {
    if (!this.seenBuf.length || !onlineReady()) return;
    const ids = this.seenBuf.splice(0, 120);
    const body = { ...this.auth(), p_ids: ids };
    if (keepalive) {
      try { fetch(`${SB_URL}/rest/v1/rpc/mark_seen`, { method: "POST", headers: sbHeaders(), keepalive: true, body: JSON.stringify(body) }); } catch (e) {}
      return;
    }
    sbRpc("mark_seen", body).catch(() => { this.seenBuf.unshift(...ids); });
  },
};
window.addEventListener("pagehide", () => Bank.flush(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) Bank.flush(true); });

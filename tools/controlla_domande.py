#!/usr/bin/env python3
"""
NEXUS ARENA - controllo domande (doppioni, quasi-doppioni, anomalie)
Solo libreria standard di Python 3.8+: niente da installare.

Uso:
  python controlla_domande.py                       # controlla domande.js e musica.js nella cartella sopra
  python controlla_domande.py domande.js musica.js  # file indicati
  python controlla_domande.py lotto.json            # anche file JSON (Step 2)
  python controlla_domande.py --json report.json    # salva anche il report completo
  python controlla_domande.py --soglia 0.6          # quasi-doppioni più severi (default 0.70)

Codici:
  E = errore da correggere (il caricamento su Supabase lo rifiuterebbe o il gioco si rompe)
  A = avviso da guardare a mano (probabile problema)
  I = informazione (bilanciamento, statistiche)
Esce con codice 1 se ci sono errori, così si può usare in automatico.
"""
import argparse
import difflib
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from itertools import combinations

# ---------------------------------------------------------------- lettura file

def js_to_json(src: str) -> str:
    """Converte un letterale JS semplice (chiavi senza virgolette, virgole finali,
    commenti, stringhe con ' o ") in JSON valido."""
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c in "\"'":                                   # stringa
            q, j, buf = c, i + 1, []
            while j < n and src[j] != q:
                if src[j] == "\\" and j + 1 < n:
                    nxt = src[j + 1]
                    buf.append("\\\"" if nxt == '"' else "'" if nxt == "'" else "\\" + nxt)
                    j += 2
                    continue
                buf.append('\\"' if src[j] == '"' else src[j])
                j += 1
            out.append('"' + "".join(buf) + '"')
            i = j + 1
        elif src.startswith("//", i):                    # commento di riga
            while i < n and src[i] != "\n":
                i += 1
        elif src.startswith("/*", i):                    # commento a blocco
            end = src.find("*/", i + 2)
            i = n if end < 0 else end + 2
        elif c.isalpha() or c == "_" or c == "$":        # identificatore
            j = i
            while j < n and (src[j].isalnum() or src[j] in "_$"):
                j += 1
            word = src[i:j]
            k = j
            while k < n and src[k] in " \t\r\n":
                k += 1
            if k < n and src[k] == ":":
                out.append('"' + word + '"')
            else:
                out.append(word)                         # true / false / null
            i = j
        elif c == ",":                                   # virgola finale
            k = i + 1
            while k < n and src[k] in " \t\r\n":
                k += 1
            if k < n and src[k] in "]}":
                i += 1
                continue
            out.append(c)
            i += 1
        else:
            out.append(c)
            i += 1
    return "".join(out)


def extract_array(src: str, const_name: str):
    m = re.search(r"const\s+" + const_name + r"\s*=\s*\[", src)
    if not m:
        return None
    start = m.end() - 1
    depth, i, in_str, q = 0, start, False, ""
    while i < len(src):
        c = src[i]
        if in_str:
            if c == "\\":
                i += 2
                continue
            if c == q:
                in_str = False
        elif c in "\"'":
            in_str, q = True, c
        elif src.startswith("//", i):
            i = src.find("\n", i)
            continue
        elif src.startswith("/*", i):
            i = src.find("*/", i) + 2
            continue
        elif c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if depth == 0:
                return json.loads(js_to_json(src[start:i + 1]))
        i += 1
    raise ValueError(f"{const_name}: parentesi non chiuse")


def load_file(path):
    """Restituisce una lista di domande normalizzate da un file .js o .json"""
    with open(path, encoding="utf-8") as f:
        src = f.read()
    blocks = []
    if path.lower().endswith(".json"):
        data = json.loads(src)
        if isinstance(data, dict) and "questions" in data and "category" not in data:
            data = data["questions"]
        if isinstance(data, dict):
            data = [data]
        if data and isinstance(data[0], dict) and "questions" in data[0]:
            blocks = [(b.get("section", "quiz"), b) for b in data]
        else:                                            # lista piatta di domande
            blocks = [("quiz", {"category": None, "questions": data})]
    else:
        for const, section in (("QUIZ_DATA", "quiz"), ("MUSIC_DATA", "music")):
            arr = extract_array(src, const)
            if arr:
                blocks += [(section, b) for b in arr]
        if not blocks:
            raise ValueError("nessun QUIZ_DATA o MUSIC_DATA trovato")
    out = []
    for section, b in blocks:
        for q in b.get("questions", []):
            out.append(normalize_record(q, section, b.get("category"), path))
    return out


POINTS_TO_LEVEL = {100: 1, 200: 1, 300: 2, 400: 3, 500: 3}

def normalize_record(q, section, category, path):
    """Accetta sia il formato del gioco (options con la giusta per prima, answer per V/F)
    sia quello del database (options + correct)."""
    options = q.get("options") or []
    if "correct" in q:
        correct = q.get("correct")
    else:
        correct = q.get("answer", 0)
    diff = q.get("diff") or q.get("points")
    level = q.get("difficulty") or (POINTS_TO_LEVEL.get(diff) if diff else None)
    return {
        "file": os.path.basename(path),
        "section": q.get("section", section),
        "category": q.get("category", category),
        "subcategory": q.get("subcategory"),
        "id": q.get("id"),
        "points": diff,
        "difficulty": level,
        "question": q.get("q", q.get("question")),
        "options": options,
        "correct": correct,
        "img": q.get("img"),
        "audio": q.get("audio"),
        "explanation": q.get("explanation") or q.get("spiegazione"),
    }

# ---------------------------------------------------------------- normalizzazione testo

STOP = set("""il lo la i gli le un uno una di del dello della dei degli delle a al allo alla ai agli alle da dal dallo
dalla dai dagli dalle in nel nello nella nei negli nelle con su sul sullo sulla sui sugli sulle per tra fra e ed o od
che chi cosa quale quali come quando dove quanto quanti quante perche è e' sono era erano ha hanno ho si non piu più
questo questa quello quella vero falso nome si chiama chiamano chiamava famoso famosa anno the of and to
dell nell dall sull all coll qual quale quali cui suo sua suoi sue loro ogni viene vengono fatto fatta""".split())


def plain(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"[^a-z0-9 ]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def soft(s):
    """normalizzazione leggera per confrontare le risposte: tiene segni e numeri negativi"""
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", s).strip(" .")


def tokens(s):
    # radice semplice: le prime 6 lettere (propose / proposto, dipinto / dipinse contano come la stessa parola)
    return {w[:6] for w in plain(s).split() if len(w) >= 3 and w not in STOP}


def correct_text(r):
    try:
        return r["options"][r["correct"]]
    except (IndexError, TypeError, KeyError):
        return None

# ---------------------------------------------------------------- controlli

ID_RE = re.compile(r"^[a-z0-9_-]{2,40}$")
INTERROG = re.compile(r"^(chi|cosa|che|quale|quali|come|quando|dove|quanto|quanti|quante|perch|in quale|in che|di che|di quale|da quale|a quale|con quale|su quale|per quale|qual)\b", re.I)


def load_exceptions(path):
    """eccezioni.txt: righe «CODICE id [altro_id]  # motivo» da non segnalare più"""
    ex = set()
    if os.path.exists(path):
        for line in open(path, encoding="utf-8"):
            parts = line.split("#")[0].split()
            if len(parts) >= 2:
                ex.add(tuple(parts[:3]))
    return ex


class Report:
    def __init__(self, exceptions=None):
        self.items = []
        self.ex = exceptions or set()
        self.skipped = 0

    def add(self, level, code, rec, msg, other=None):
        rid = (rec or {}).get("id")
        oid = other.get("id") if other else None
        if (code, rid) in self.ex or (oid and ((code, rid, oid) in self.ex or (code, oid, rid) in self.ex)):
            self.skipped += 1
            return
        self.items.append({
            "livello": level, "codice": code, "id": rec.get("id") if rec else None,
            "categoria": rec.get("category") if rec else None, "messaggio": msg,
            "domanda": (rec or {}).get("question"), "altro_id": other.get("id") if other else None,
            "altra_domanda": other.get("question") if other else None,
        })


def check_records(recs, rep: Report, soglia: float):
    ids = Counter(r["id"] for r in recs)
    for r in recs:
        q, opts = r["question"], r["options"]
        rid = r["id"]
        # --- formato base
        if not rid or not isinstance(rid, str) or not ID_RE.match(rid):
            rep.add("E", "E01", r, f"id mancante o non valido: {rid!r} (solo a-z 0-9 _ -, 2-40 caratteri)")
        elif ids[rid] > 1:
            rep.add("E", "E01", r, f"id ripetuto {ids[rid]} volte")
        if not r["category"]:
            rep.add("E", "E11", r, "categoria mancante")
        if not isinstance(q, str) or len(q.strip()) < 10:
            rep.add("E", "E02", r, "testo della domanda mancante o troppo corto")
            continue
        if len(q) > 220:
            rep.add("A", "A05", r, f"domanda lunga ({len(q)} caratteri): sul telefono va su 4+ righe")
        if not isinstance(opts, list) or len(opts) not in (2, 4):
            rep.add("E", "E03", r, f"servono 2 (Vero/Falso) o 4 risposte, ce ne sono {len(opts) if isinstance(opts, list) else 0}")
            continue
        if any(not isinstance(o, str) or not o.strip() for o in opts):
            rep.add("E", "E04", r, "una risposta è vuota")
            continue
        normed = [soft(o) for o in opts]
        if len(set(normed)) < len(normed):
            dup = [o for o, c in Counter(normed).items() if c > 1]
            rep.add("E", "E05", r, f"risposte uguali tra loro: {dup}")
        if not isinstance(r["correct"], int) or not 0 <= r["correct"] < len(opts):
            rep.add("E", "E06", r, f"indice della risposta giusta non valido: {r['correct']!r}")
        is_tf = len(opts) == 2
        if is_tf and [o.strip() for o in opts] != ["Vero", "Falso"]:
            rep.add("E", "E07", r, f"le domande a 2 risposte devono essere ['Vero', 'Falso'], trovato {opts}")
        if r["difficulty"] not in (1, 2, 3):
            rep.add("E", "E08", r, f"difficoltà non valida: punti={r['points']!r} difficoltà={r['difficulty']!r}")
        if r["points"] is not None and r["points"] not in POINTS_TO_LEVEL:
            rep.add("E", "E08", r, f"punti non validi: {r['points']!r} (100-500)")
        if r["audio"] is not None and not (isinstance(r["audio"], list) and len(r["audio"]) == 2 and all(isinstance(x, str) for x in r["audio"]) and r["audio"][0].strip()):
            rep.add("E", "E10", r, f"audio non valido: {r['audio']!r} (serve [\"Artista\", \"Titolo\"])")
        ex = r["explanation"]
        if ex is not None and (not isinstance(ex, str) or len(ex) > 240):
            rep.add("A", "A09", r, "spiegazione oltre 240 caratteri: deve stare in 1-2 righe")
        # --- stile e indizi
        if q != q.strip() or "  " in q or any(o != o.strip() or "  " in o for o in opts):
            rep.add("A", "A06", r, "spazi doppi o all'inizio/fine")
        qb = re.sub(r"[:;]-?[()]", "", q)                      # le emoticon non contano
        if qb.count("«") != qb.count("»") or qb.count("(") != qb.count(")") or qb.count('"') % 2:
            rep.add("A", "A06", r, "virgolette o parentesi non bilanciate")
        low = q.strip().lower()
        if is_tf:
            if not low.startswith("vero o falso"):
                rep.add("A", "A06", r, "domanda Vero/Falso che non inizia con «Vero o falso:»")
            if q.strip().endswith("?"):
                rep.add("A", "A06", r, "Vero/Falso è un'affermazione: niente punto interrogativo")
        elif INTERROG.match(low) and not re.search(r"\?[»\"”]?$", q.strip()):
            rep.add("A", "A06", r, "domanda senza punto interrogativo finale")
        ct = correct_text(r)
        if ct and not is_tf:
            pc = plain(ct)
            if len(pc) >= 4 and re.search(r"\b" + re.escape(pc) + r"\b", plain(q)):
                rep.add("A", "A03", r, f"la risposta giusta «{ct}» compare nel testo della domanda")
            lens = [len(o) for o in opts]
            others = [l for i, l in enumerate(lens) if i != r["correct"]]
            if len(ct) == max(lens) and others and len(ct) > 1.8 * max(others) and len(ct) > 14:
                rep.add("A", "A04", r, "la risposta giusta è molto più lunga delle altre (indizio)")
            if any(re.search(r"tutte le (precedenti|risposte)|nessuna delle", plain(o)) for o in opts):
                rep.add("A", "A07", r, "«tutte/nessuna delle precedenti» non funziona con le risposte mescolate")

    # --- doppioni esatti e quasi-doppioni (indice invertito: veloce anche con 10.000 domande)
    # quiz e musica insieme: lo stesso fatto non deve comparire in due sezioni
    by_section = defaultdict(list)
    for r in recs:
        if isinstance(r["question"], str):
            by_section["tutte"].append(r)
    for section, rs in by_section.items():
        exact = defaultdict(list)
        for r in rs:
            exact[plain(r["question"])].append(r)
        seen_pairs = set()
        for key, group in exact.items():
            if len(group) > 1:
                for a, b in combinations(group, 2):
                    seen_pairs.add((a["id"], b["id"]))
                    rep.add("E", "E09", a, "domanda identica a un'altra", b)
        toks = [tokens(r["question"]) for r in rs]
        index = defaultdict(list)
        df = Counter()
        for t in toks:
            df.update(t)
        limit = max(30, len(rs) // 20)                  # parole troppo comuni non servono a trovare coppie
        for i, t in enumerate(toks):
            for w in t:
                if df[w] <= limit:
                    index[w].append(i)
        cand = Counter()
        for w, lst in index.items():
            for a, b in combinations(lst, 2):
                cand[(a, b)] += 1
        import math
        N = len(rs)
        idf = {w: math.log((N + 1) / (df[w] + 0.5)) for w in df}
        def wjac(x, y):
            inter = sum(idf[w] for w in x & y)
            union = sum(idf[w] for w in x | y)
            return inter / union if union else 0.0
        for (a, b), shared in cand.items():
            if shared < 2:
                continue
            ra, rb = rs[a], rs[b]
            if (ra["id"], rb["id"]) in seen_pairs or (rb["id"], ra["id"]) in seen_pairs:
                continue
            # somiglianza pesata: le parole rare (il soggetto) contano più dello schema della frase
            sim = wjac(toks[a], toks[b])
            ca, cb = correct_text(ra), correct_text(rb)
            same_answer = bool(ca) and plain(ca) == plain(cb or "")
            same_opts = len({plain(o) for o in ra["options"]} & {plain(o) for o in rb["options"]})
            if sim >= soglia or (same_answer and sim >= soglia - 0.15) or (same_opts >= 3 and sim >= 0.45):
                rep.add("A", "A01", ra, f"quasi-doppione (somiglianza {sim:.0%}{', stessa risposta' if same_answer else ''}{f', {same_opts} risposte in comune' if same_opts >= 3 else ''})", rb)
            elif len(ra["options"]) != len(rb["options"]):
                # stesso fatto chiesto una volta a scelta multipla e una volta come Vero/Falso
                mc, tf = (ra, rb) if len(ra["options"]) == 4 else (rb, ra)
                ans = tokens(correct_text(mc) or "")
                if ans and ans <= tokens(tf["question"]) and sim >= 0.2:
                    rep.add("A", "A02", mc, f"stesso fatto anche come Vero/Falso (risposta «{correct_text(mc)}»)", tf)
            elif same_answer and plain(ca) not in ("vero", "falso") and (sim >= 0.4 or (sim >= 0.28 and len(plain(ca)) >= 5 and not plain(ca).isdigit())):
                rep.add("A", "A02", ra, f"stessa risposta «{ca}» e domanda simile ({sim:.0%}): forse chiede la stessa cosa", rb)

    # --- immagini ripetute nella stessa categoria
    imgs = defaultdict(list)
    for r in recs:
        if r["img"]:
            imgs[(r["category"], r["img"])].append(r)
    for (cat, img), group in imgs.items():
        if len(group) > 1:
            rep.add("A", "A08", group[0], f"stessa immagine «{img}» in {len(group)} domande: {[g['id'] for g in group]}")


def balance_info(recs, rep: Report):
    stats = defaultdict(Counter)
    tf_true = Counter()
    tf_tot = Counter()
    for r in recs:
        stats[(r["section"], r["category"])][r["difficulty"]] += 1
        if len(r["options"] or []) == 2:
            tf_tot[r["category"]] += 1
            if r["correct"] == 0:
                tf_true[r["category"]] += 1
    rows = []
    for (section, cat), c in sorted(stats.items(), key=lambda x: (x[0][0], str(x[0][1]))):
        tot = sum(c.values())
        rows.append((section, cat, c.get(1, 0), c.get(2, 0), c.get(3, 0), tot))
        if tf_tot[cat] >= 4 and (tf_true[cat] / tf_tot[cat] > 0.75 or tf_true[cat] / tf_tot[cat] < 0.25):
            rep.add("I", "I02", {"category": cat}, f"Vero/Falso sbilanciati: {tf_true[cat]} «Vero» su {tf_tot[cat]}")
    return rows

# ---------------------------------------------------------------- uscita

NAMES = {
    "E01": "id", "E02": "testo", "E03": "numero risposte", "E04": "risposta vuota", "E05": "risposte uguali",
    "E06": "risposta giusta", "E07": "Vero/Falso", "E08": "difficoltà", "E09": "doppione esatto",
    "E10": "audio", "E11": "categoria", "A01": "quasi-doppione", "A02": "stessa risposta",
    "A03": "risposta nel testo", "A04": "risposta lunga", "A05": "domanda lunga", "A06": "formato",
    "A07": "risposte tutte/nessuna", "A08": "immagine ripetuta", "A09": "spiegazione", "I02": "bilanciamento",
}


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser(description="Controllo domande NEXUS ARENA")
    ap.add_argument("files", nargs="*", help=".js o .json (default: domande.js e musica.js)")
    ap.add_argument("--json", help="salva il report completo in questo file")
    ap.add_argument("--soglia", type=float, default=0.70, help="somiglianza per i quasi-doppioni (0-1)")
    ap.add_argument("--eccezioni", default=os.path.join(here, "eccezioni.txt"), help="file delle segnalazioni già controllate")
    ap.add_argument("--solo-errori", action="store_true", help="mostra solo gli errori")
    args = ap.parse_args()
    files = args.files or [os.path.join(here, "..", f) for f in ("domande.js", "musica.js")]
    recs = []
    for f in files:
        try:
            recs += load_file(f)
        except Exception as e:  # noqa: BLE001
            print(f"[ERRORE] impossibile leggere {f}: {e}")
            sys.exit(2)
    rep = Report(load_exceptions(args.eccezioni))
    check_records(recs, rep, args.soglia)
    rows = balance_info(recs, rep)

    print(f"\nNEXUS ARENA · controllo di {len(recs)} domande ({', '.join(os.path.basename(f) for f in files)})\n")
    print(f"{'sezione':8} {'categoria':26} {'facili':>7} {'medie':>6} {'difficili':>9} {'totale':>7}")
    for section, cat, a, b, c, t in rows:
        print(f"{section:8} {str(cat)[:26]:26} {a:7} {b:6} {c:9} {t:7}")
    by = Counter((i["livello"], i["codice"]) for i in rep.items)
    print("\nRiepilogo:")
    for (lvl, code), n in sorted(by.items()):
        print(f"  {code} {NAMES.get(code, ''):22} {n}")
    order = {"E": 0, "A": 1, "I": 2}
    print()
    for it in sorted(rep.items, key=lambda x: (order[x["livello"]], x["codice"], str(x["id"]))):
        if args.solo_errori and it["livello"] != "E":
            continue
        head = f"[{it['codice']}] {it['id'] or '-'} ({it['categoria']}): {it['messaggio']}"
        print(head)
        if it["domanda"] and it["codice"] in ("A01", "A02", "E09"):
            print(f"      {it['id']}: {it['domanda']}")
            print(f"      {it['altro_id']}: {it['altra_domanda']}")
    errors = sum(1 for i in rep.items if i["livello"] == "E")
    warns = sum(1 for i in rep.items if i["livello"] == "A")
    print(f"\nTotale: {errors} errori, {warns} avvisi" + (f" ({rep.skipped} già controllati in eccezioni.txt)." if rep.skipped else "."))
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump({"domande": len(recs), "voci": rep.items}, f, ensure_ascii=False, indent=2)
        print(f"Report completo salvato in {args.json}")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()

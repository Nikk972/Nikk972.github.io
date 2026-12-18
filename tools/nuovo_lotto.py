#!/usr/bin/env python3
"""
NEXUS ARENA - trasforma un lotto scritto a mano in JSON (archivio) e SQL (da incollare su Supabase).
Nessuna API, nessuna chiave. Solo libreria standard.

Uso:  python tools/nuovo_lotto.py 001
Legge   domande_nuove/sorgenti/lotto_001.py
Scrive  domande_nuove/lotto-001.json  e  sql/lotti/lotto-001.sql
Prima controlla tutto (doppioni contro domande.js, musica.js e tutti i lotti già fatti): con errori si ferma.
"""
import glob, json, os, random, re, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from controlla_domande import Report, check_records, load_exceptions, load_file  # noqa: E402

CATS = {
    "sto": ("quiz", "Storia & Geografia"), "sci": ("quiz", "Scienza & Tech"), "cin": ("quiz", "Cinema & Serie TV"),
    "vid": ("quiz", "Videogiochi"), "spo": ("quiz", "Sport"), "art": ("quiz", "Arte & Letteratura"),
    "nat": ("quiz", "Natura & Animali"), "ita": ("quiz", "Italia"), "pop": ("quiz", "Cultura Pop & Web"),
    "cuc": ("quiz", "Cibo & Cucina"), "mus": ("quiz", "Musica"), "mit": ("quiz", "Mitologia & Leggende"),
    "mem": ("quiz", "Meme & Discord"), "ani": ("quiz", "Anime & Fumetti"),
    "rit": ("music", "Rap Italiano"), "trp": ("music", "Trap"), "hip": ("music", "Hip Hop USA"),
    "ppi": ("music", "Pop Internazionale"), "pit": ("music", "Pop Italiano"), "und": ("music", "Underground"),
}


def lit(v):
    return "null" if v is None else "'" + str(v).replace("'", "''") + "'"


def jsonlit(v):
    return "null" if v is None else lit(json.dumps(v, ensure_ascii=False)) + "::jsonb"


def main():
    num = sys.argv[1] if len(sys.argv) > 1 else sys.exit("uso: python tools/nuovo_lotto.py 001")
    src = runpy.run_path(os.path.join(ROOT, "domande_nuove", "sorgenti", f"lotto_{num}.py"))["L"]
    # numeri degli id: si riparte dal più alto già usato nei lotti precedenti
    used = {}
    for f in glob.glob(os.path.join(ROOT, "domande_nuove", "lotto-*.json")):
        n = re.search(r"lotto-(\d+)\.json$", f)
        if not n or int(n.group(1)) >= int(num):    # solo i lotti precedenti: gli id di un lotto non cambiano mai
            continue
        for q in json.load(open(f, encoding="utf-8")):
            m = re.match(r"^([a-z]+)-(\d+)$", q["id"])
            if m:
                used[m.group(1)] = max(used.get(m.group(1), 0), int(m.group(2)))
    rng = random.Random(int(num))          # stesso lotto = stesso risultato
    rows = []
    for item in src:
        code, diff, q, right, wrong, expl = item[:6]
        audio = item[6] if len(item) > 6 else None      # solo Music Challenge: [artista, brano]
        section, cat = CATS[code]
        points = None
        if diff == 4:                                   # 4 = molto difficile: livello 3 e casella da 500 nel Jeopardy
            diff, points = 3, 500
        used[code] = used.get(code, 0) + 1
        if wrong is None:
            options, correct = ["Vero", "Falso"], 0 if right == "Vero" else 1
        else:
            options = [right] + list(wrong)
            rng.shuffle(options)
            correct = options.index(right)
        rows.append({"id": f"{code}-{used[code]:05d}", "section": section, "category": cat, "difficulty": diff,
                     "q": q, "options": options, "correct": correct, "explanation": expl,
                     **({"points": points} if points else {}), **({"audio": audio} if audio else {})})
    out_json = os.path.join(ROOT, "domande_nuove", f"lotto-{num}.json")
    json.dump(rows, open(out_json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    # controllo contro tutto l'archivio
    files = [os.path.join(ROOT, "domande.js"), os.path.join(ROOT, "musica.js")] + sorted(glob.glob(os.path.join(ROOT, "domande_nuove", "lotto-*.json")))
    recs = [r for f in files for r in load_file(f)]
    rep = Report(load_exceptions(os.path.join(HERE, "eccezioni.txt")))
    check_records(recs, rep, 0.70)
    mine = {r["id"] for r in rows}
    problems = [i for i in rep.items if i["id"] in mine or i["altro_id"] in mine]
    for p in problems:
        print(f"[{p['codice']}] {p['id']}: {p['messaggio']}\n      {p['domanda']}" + (f"\n      {p['altro_id']}: {p['altra_domanda']}" if p["altro_id"] else ""))
    if any(p["livello"] == "E" for p in problems):
        os.remove(out_json)
        sys.exit("Errori: correggi il lotto e rilancia.")
    os.makedirs(os.path.join(ROOT, "sql", "lotti"), exist_ok=True)
    out_sql = os.path.join(ROOT, "sql", "lotti", f"lotto-{num}.sql")
    with open(out_sql, "w", encoding="utf-8") as f:
        f.write(f"-- NEXUS ARENA · lotto {num}: {len(rows)} domande nuove (con spiegazione)\n")
        f.write("-- Supabase > SQL Editor > New query > incolla > Run. Si può rilanciare: non crea doppioni.\n\n")
        f.write("insert into public.questions (id, section, category, difficulty, points, question, options, correct, explanation, audio, source) values\n")
        f.write(",\n".join("(" + ", ".join([lit(r["id"]), lit(r["section"]), lit(r["category"]), str(r["difficulty"]), str(r.get("points") or "null"), lit(r["q"]),
                                             "array[" + ", ".join(lit(o) for o in r["options"]) + "]::text[]", str(r["correct"]),
                                             lit(r["explanation"]), jsonlit(r.get("audio")), lit(f"lotto-{num}")]) + ")" for r in rows))
        # se una domanda del lotto è stata corretta, rilanciare lo script aggiorna il testo (stesso id)
        f.write("\non conflict (id) do update set section = excluded.section, category = excluded.category,\n"
                "  difficulty = excluded.difficulty, points = excluded.points, question = excluded.question, options = excluded.options,\n"
                "  correct = excluded.correct, explanation = excluded.explanation, audio = excluded.audio, updated_at = now();\n\n")
        f.write(f"select category, count(*) as domande from public.questions where source = 'lotto-{num}' group by category order by category;\n")
    by = {}
    for r in rows:
        by.setdefault(r["category"], [0, 0, 0])[r["difficulty"] - 1] += 1
    print(f"\nLotto {num}: {len(rows)} domande -> {os.path.relpath(out_json, ROOT)} e {os.path.relpath(out_sql, ROOT)}")
    for c, (a, b, d) in sorted(by.items()):
        print(f"  {c:22} facili {a:3}  medie {b:3}  difficili {d:3}")


if __name__ == "__main__":
    main()

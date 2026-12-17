#!/usr/bin/env python3
"""
NEXUS ARENA - crea l'SQL per importare domande.js e musica.js su Supabase.
Solo libreria standard. Controlla prima le domande: con errori non scrive niente.

Uso:
  python esporta_sql.py                 # scrive ../sql/04_import_domande.sql
  python esporta_sql.py --out file.sql
Poi: Supabase > SQL Editor > New query > incolla il file > Run.
Si può rilanciare: le domande con lo stesso id vengono aggiornate, non duplicate.
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from controlla_domande import Report, check_records, load_exceptions, load_file  # noqa: E402


def lit(v):
    if v is None:
        return "null"
    return "'" + str(v).replace("'", "''") + "'"


def arr(values):
    return "array[" + ", ".join(lit(v) for v in values) + "]::text[]"


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--out", default=os.path.join(here, "..", "sql", "04_import_domande.sql"))
    ap.add_argument("--source", default="v1", help="etichetta salvata nella colonna source")
    args = ap.parse_args()
    files = args.files or [os.path.join(here, "..", f) for f in ("domande.js", "musica.js")]
    recs = []
    for f in files:
        recs += load_file(f)
    rep = Report(load_exceptions(os.path.join(here, "eccezioni.txt")))
    check_records(recs, rep, 0.70)
    errors = [i for i in rep.items if i["livello"] == "E"]
    if errors:
        print(f"{len(errors)} errori: correggili prima (python controlla_domande.py)")
        sys.exit(1)

    rows = []
    for r in recs:
        rows.append("(" + ", ".join([
            lit(r["id"]), lit(r["section"]), lit(r["category"]), lit(r["subcategory"]), str(r["difficulty"]),
            str(r["points"]) if r["points"] else "null", lit(r["question"]), arr(r["options"]), str(r["correct"]),
            lit(r["explanation"]), lit(r["img"]), (lit(json.dumps(r["audio"], ensure_ascii=False)) + "::jsonb") if r["audio"] else "null",
            lit(args.source),
        ]) + ")")
    head = ("insert into public.questions (id, section, category, subcategory, difficulty, points, question, options, correct, explanation, img, audio, source) values\n")
    tail = ("\non conflict (id) do update set section = excluded.section, category = excluded.category, subcategory = excluded.subcategory,\n"
            "  difficulty = excluded.difficulty, points = excluded.points, question = excluded.question, options = excluded.options,\n"
            "  correct = excluded.correct, explanation = coalesce(excluded.explanation, public.questions.explanation),\n"
            "  img = excluded.img, audio = excluded.audio, updated_at = now();\n")
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        f.write(f"-- NEXUS ARENA · import di {len(rows)} domande (generato da esporta_sql.py)\n")
        f.write("-- Richiede 03_step1_upgrade.sql. Si può rilanciare senza creare doppioni.\n\n")
        for i in range(0, len(rows), 200):                 # blocchi da 200 righe
            f.write(head + ",\n".join(rows[i:i + 200]) + tail + "\n")
        f.write("select section, count(*) as domande from public.questions group by section;\n")
    print(f"Scritto {args.out}: {len(rows)} domande.")


if __name__ == "__main__":
    main()

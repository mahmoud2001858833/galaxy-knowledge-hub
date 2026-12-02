"""Extracts the word list of the Unified Arabic Sign Language dictionary
(القاموس الإشاري العربي للصم, Qatar Society training edition, 1,418 pages) into SQL for
sign_corpus_words. Only words, chapters and page numbers are kept; no images.

    python3 ml/sign/tools/extract_unified_dictionary.py "<dictionary.pdf>" > words.sql

Needs PyMuPDF. The PDF text layer maps the lam-alef ligature glyphs (لا لأ لإ لآ, and the
Allah ligature) to a bare «ل», and the shadda to «[»; LIG restores them by font glyph id,
matched to characters by glyph origin. Pages after LAST_UNIFIED_PAGE are course credits and
local Qatari signs (a dialect), which are excluded.
"""
import json, re, sys
import pymupdf
LIG = {
 'SimplifiedArabic': {5: 'لأ', 11: 'لا', 28: 'لإ', 37: 'لا', 44: 'لآ'},
 'Tahoma': {20: 'لإ', 37: 'لا', 87: 'لأ', 122: 'لا', 139: 'لله', 167: 'لآ', 180: 'لأ', 198: 'لا'},
 'TimesNewRomanPSMT': {55: 'لإ', 84: 'لا', 87: 'لأ', 93: 'لا', 128: 'لله', 154: 'لآ', 158: 'لأ'},
}


def read_pages(path):
    d = pymupdf.open(path)
    def key(o): return (round(o[0]), round(o[1]))
    pages = []
    for i, p in enumerate(d):
        sub = {}
        for s in p.get_texttrace():
            m = LIG.get(s["font"], {})
            for c in s["chars"]:
                if c[0] == 0x644 and c[1] in m: sub[key(c[2])] = m[c[1]]
        lines = []
        for b in p.get_text("rawdict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(sub.get(key(ch["origin"]), ch["c"]) if ch["c"] == "ل" else ch["c"] for s in l["spans"] for ch in s["chars"])
                t = re.sub(r"^\s*\d\d\.\d\d\.\d\d", "", t).strip()
                if t and t not in ("التالي", "السابق", "نهاية العرض") and "Q" not in t:
                    t = t.replace("[", "ّ")
                    t = re.sub(r"\s*ّ\s*", "ّ", t)
                    t = re.sub(r"\s+", " ", t).strip(" -–")
                    if t not in lines: lines.append(t)
        pages.append({"page": i + 1, "imgs": len(p.get_images()), "lines": lines})
    return pages


MANUAL = {"ّجد": "جدّ", "ّصف": "صفّ", "ّضغط الدم": "ضغط الدّم", "ّهر": "هرّ"}  # shadda on a final letter


def build(P):
    clean = lambda s: re.sub(r"\s+", " ", s.replace("ـ", "")).strip(" -–:")
    chapter, out, odd = None, [], []
    FORCED = {787: "القارات والدول الأجنبية والبحار والمحيطات", 1233: "مدخل إلى الحاسوب"}
    LAST_UNIFIED_PAGE = 1300  # after this: course credits, then local Qatari signs (dialect, excluded)
    for p in P[5:]:
        if p["page"] > LAST_UNIFIED_PAGE: break
        L = [clean(l) for l in p["lines"] if clean(l)]
        if not L: continue
        if p["page"] in FORCED:
            chapter = FORCED[p["page"]]; continue
        if p["imgs"] == 1 and len(L) <= 3:
            chapter = max(L, key=len); continue
        if len(L) > 3 and not re.search(r"[-–]", L[0]):
            odd.append((p["page"], chapter, L[:6])); continue
        first = L[0]
        parts = [clean(x) for x in re.split(r"\s[-–]\s?|\s?[-–]\s", first) if clean(x)]
        syn = []
        for l in L[1:]:
            for x in re.split(r"\s[-–]\s?|\s?[-–]\s", l):
                x = clean(x)
                if x and x not in parts and x not in syn: syn.append(x)
        m = re.match(r"العاصمة\s*:\s*(.+)", parts[0])
        if m: parts[0] = m.group(1); syn.insert(0, "عاصمة")
        out.append({"page": p["page"], "chapter": chapter, "word": parts[0], "synonyms": parts[1:] + syn})
    return out


def tidy(s):
    s = re.sub(r"\s+", " ", re.sub(r"[()]", " ", s)).strip(" -–:")
    return MANUAL.get(s, s)


def to_sql(words):
    q = lambda s: "'" + s.replace("'", "''") + "'"
    rows = []
    for w in words:
        word = tidy(w["word"])
        syn = [t for t in (tidy(x) for x in w["synonyms"]) if len(t) >= 2 and t != word and re.search(r"[\u0621-\u064A]", t)]
        arr = "ARRAY[" + ", ".join(q(x) for x in syn) + "]::text[]" if syn else "'{}'::text[]"
        rows.append(f"  ({q('arsl_p%d' % w['page'])}, {q(word)}, {q(w['chapter'])}, 'arsl', {w['page']}, {w['page']}, {arr})")
    return ("INSERT INTO public.sign_corpus_words (gloss, word_ar, category, language, sort, dict_page, synonyms) VALUES\n"
            + ",\n".join(rows) + "\nON CONFLICT (gloss) DO NOTHING;\n")


if __name__ == "__main__":
    words = build(read_pages(sys.argv[1]))
    print(f"-- {len(words)} entries", file=sys.stderr)
    sys.stdout.write(to_sql(words))

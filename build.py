"""Build the stage of Ma'aseh Shimshon, Act 3, scenes 6-7: script.json and one self-contained index.html.

Usage: py -3.13 -I build.py

The Hebrew and the English are read from the reader's own data (../maaseh-shimshon, read only), with its typing fixes.
The builder stops if a fix is not found once, if a row is missing or unpaired, or if any row differs from the
reader's built page docs/part-06.html (text, line number and references are compared, row by row).
"""
import ast
import base64
import html
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
REPO = HERE.parent / "maaseh-shimshon"
FONTS = HERE.parent / "openseforim-site" / "assets" / "fonts"
ACT, SCENES, PART = 3, (6, 7), "part-06"
LAST_WORDS = "all together!"          # the play ends on this line
REF, WARN, CALL = r"\s*\[([^\]]+)\]", r"\s*⚠(\d+)", r"\s*\{\d+\}"


def nfc(s):
    return unicodedata.normalize("NFC", s)


def read(path):
    return path.read_text(encoding="utf-8")


def config_fixes():
    """FIXES of the reader's scripts/config.py, read as data (the module is not run)."""
    for node in ast.parse(read(REPO / "scripts" / "config.py")).body:
        if isinstance(node, ast.Assign) and getattr(node.targets[0], "id", "") == "FIXES":
            return ast.literal_eval(node.value)
    sys.exit("no FIXES in config.py")


def hebrew_blocks():
    raw = nfc(json.dumps(json.loads(read(REPO / "data" / "he_all.json")), ensure_ascii=False))
    fixes = config_fixes()
    for f in sorted((REPO / "data").glob("part-*.fixes.json")):
        fixes += json.loads(read(f)).get("fixes", [])
    for wrong, right in fixes:
        wrong, right = nfc(wrong), nfc(right)
        if raw.count(wrong) != 1:
            sys.exit(f"fix not found once ({raw.count(wrong)} times): {wrong}")
        raw = raw.replace(wrong, right)
    print(f"{len(fixes)} typing fixes applied")
    return [b for b in json.loads(raw) if b["act"] == ACT and b["scene"] in SCENES]


def english_blocks():
    out = [[ln.strip() for ln in b.split("\n") if ln.strip()]
           for b in re.split(r"\n\s*\n", read(REPO / "data" / f"{PART}.en.txt"))]
    return [b for b in out if b]


def plain_en(s):
    s = re.sub(CALL, "", s)
    s = re.sub(WARN, "", s)
    return re.sub(r"\s{2,}", " ", re.sub(REF, "", s)).strip()


def make_rows():
    he, en = hebrew_blocks(), english_blocks()
    if len(he) != len(en):
        sys.exit(f"blocks differ: Hebrew {len(he)}, English {len(en)}")
    notes = json.loads(read(REPO / "data" / f"{PART}.notes.json"))
    rows, n, speaker = [], 0, None
    for h, x in zip(he, en):
        if len(h["lines"]) != len(x):
            sys.exit(f"unpaired rows in a {h['kind']} block of scene {h['scene']}: {len(h['lines'])} / {len(x)}")
        for hl, xl in zip(h["lines"], x):
            r = {"kind": h["kind"], "scene": h["scene"], "he": hl.strip(), "en": plain_en(xl),
                 "refs": [p.strip() for m in re.findall(REF, xl) for p in m.split(";")]}
            if not r["he"] or not r["en"]:
                sys.exit(f"empty row: {r}")
            for w in re.findall(WARN, xl):
                r["note"] = notes[w]["note"]
            if r["kind"] == "speaker":
                speaker = {"he": r["he"], "en": r["en"]}
            elif r["kind"] == "scene":
                speaker = None
            elif r["kind"] == "verse":
                n += 1
                r["n"] = n
                r["speaker"] = speaker
                if not speaker:
                    sys.exit(f"verse line {n} has no speaker")
            else:
                # one row of the edition holds a direction and the first half of Samson's sentence: "(To his boy) I beg..."
                mh, me = re.match(r"(\([^)]*\))\s+(\S.*)", r["he"]), re.match(r"(\([^)]*\))\s+(\S.*)", r["en"])
                if bool(mh) != bool(me):
                    sys.exit(f"direction and speech do not pair: {r}")
                if mh:
                    r.update(kind="spoken", dirHe=mh[1], dirEn=me[1], he=mh[2], en=me[2], speaker=speaker)
            rows.append(r)
    verse = [r for r in rows if r["kind"] == "verse"]
    if not verse[-1]["en"].endswith(LAST_WORDS) or rows[-1] is not verse[-1]:
        sys.exit("the last row is not the last line of the play")
    return rows


def check_with_reader(rows):
    """Every row against the reader's built page."""
    page = read(REPO / "docs" / f"{PART}.html")
    found = re.findall(r'<div class="row" id="([^"]+)"[^>]*>.*?<p class="en">(.*?)</p><p class="he"[^>]*>(.*?)</p></div>', page)
    if len(found) != len(rows):
        sys.exit(f"the reader has {len(found)} rows, the script {len(rows)}")

    def strip(s):
        s = re.sub(r"<a\b.*?</a>", "", s)
        return re.sub(r"\s{2,}", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()

    for r, (rid, en, he) in zip(rows, found):
        refs = [p.strip() for m in re.findall(r'<span class="ref">\[(.*?)\]</span>', en) for p in m.split(";")]
        en = strip(re.sub(r'\s*<span class="ref">.*?</span>', "", en))
        mine_he, mine_en = r["he"], r["en"]
        if r["kind"] == "spoken":
            mine_he, mine_en = f"{r['dirHe']} {mine_he}", f"{r['dirEn']} {mine_en}"
        same = (nfc(strip(he)) == mine_he, en == mine_en, refs == r["refs"], r["kind"] != "verse" or rid == f"l{r['n']}")
        if not all(same):
            sys.exit(f"differs from the reader (he, en, refs, number: {same}) at {rid}:\n{he}\n{mine_he}\n{en}\n{mine_en}")
    verse = sum(r["kind"] == "verse" for r in rows)
    print(f"{len(rows)} rows agree with {PART}.html in Hebrew, English and references: {verse} numbered verse lines, "
          f"{sum(r['kind'] == 'spoken' for r in rows)} spoken half-line in a direction, "
          f"{sum(r['kind'] == 'stage' for r in rows)} stage directions, {sum(len(r['refs']) for r in rows)} references")


def font_css():
    faces = [
        ("Stage Hebrew", "frank-ruhl-libre-hebrew.woff2", "300 900", "normal",
         "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F"),
        ("Stage Serif", "noto-serif-latin.woff2", "100 900", "normal", "U+0000-02FF,U+2000-206F,U+2190-2193,U+26A0"),
        ("Stage Serif", "noto-serif-latin-ext.woff2", "100 900", "normal", "U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF"),
        ("Stage Serif", "noto-serif-italic-latin.woff2", "100 900", "italic", "U+0000-00FF,U+2000-206F"),
    ]
    out = []
    for family, name, weight, style, rng in faces:
        data = base64.b64encode((FONTS / name).read_bytes()).decode("ascii")
        out.append(f"@font-face{{font-family:'{family}';font-weight:{weight};font-style:{style};font-display:swap;"
                   f"src:url(data:font/woff2;base64,{data}) format('woff2');unicode-range:{rng}}}")
    return "\n".join(out)


def main():
    rows = make_rows()
    check_with_reader(rows)
    data = json.dumps(rows, ensure_ascii=False, indent=1)
    (HERE / "script.json").write_text(data + "\n", encoding="utf-8")
    page = read(HERE / "src" / "page.html")
    parts = {"/*FONTS*/": font_css(), "/*CSS*/": read(HERE / "src" / "page.css"),
             "/*SCRIPT-DATA*/": "const ROWS = " + data.replace("</", "<\\/") + ";",
             "/*ART*/": read(HERE / "src" / "art.js"), "/*SAMSON*/": read(HERE / "src" / "samson.js") + read(HERE / "src" / "poses.js"),
             "/*STAGE*/": read(HERE / "src" / "stage.js"),
             "/*SOUND*/": read(HERE / "src" / "sound.js"), "/*PLAYER*/": read(HERE / "src" / "player.js")}
    for mark, text in parts.items():
        if page.count(mark) != 1:
            sys.exit(f"mark {mark} not found once in page.html")
        page = page.replace(mark, text)
    for bad in re.findall(r'(?:src|href)="(https?:[^"]+)"', page):
        if not bad.startswith(("https://openseforim.org", "https://benyehuda.org", "https://creativecommons.org/licenses/",
                               "https://github.com/EzraBrand/ramhal-stage")):
            sys.exit(f"outside address: {bad}")
    (HERE / "index.html").write_text(page, encoding="utf-8")
    print(f"wrote index.html ({len(page.encode('utf-8')) // 1024} KB) and script.json")


if __name__ == "__main__":
    main()

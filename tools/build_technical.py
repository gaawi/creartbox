#!/usr/bin/env python3
"""Build the technical requirements page for presenters.

    python3 tools/build_technical.py            # write technical.html
    python3 tools/build_technical.py --check    # fail if out of date

Everything on the page comes from data/technical.json. The page answers
one question in three ways, because presenters arrive in three states:
no equipment at all, equipment but nobody free to run it, and a theatre
with a crew. The row that matters to the person reading is the last one
in the comparison table, "staff you need to hire", because that is the
only line on the page that costs them money.

Anything still to be settled is written in the data file as
[TBD: the question]. It renders as an amber marker, so an unfinished
answer cannot be published without being seen, and this script counts
them and prints where they are. There is no --check failure for a TBD:
the page is meant to go up before every number is known.
"""

import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_block                                       # noqa: E402

SITE = "https://creartbox.nyc"
CSS = "assets/styles.css?v=209"
JS = "assets/site.js?v=65"
DATA = "data/technical.json"
OUT = "technical.html"

DESCRIPTION = ("What CreArtBox needs from a venue, what the ensemble brings itself, "
               "and whether you have to hire a technician: three scenarios, from a "
               "church with no rig to a theatre with a crew.")


# ------------------------------------------------------------------ text

TBD_RE = re.compile(r"\[TBD:\s*([^\]]*)\]")
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
ITAL_RE = re.compile(r"(?<!\*)\*([^*]+)\*(?!\*)")


def tbd_questions(data):
    """Every open question in the data file, with where it sits."""
    found = []

    def walk(node, where):
        if isinstance(node, str):
            for m in TBD_RE.finditer(node):
                found.append((where, m.group(1).strip()))
        elif isinstance(node, list):
            for i, item in enumerate(node):
                walk(item, where)
        elif isinstance(node, dict):
            for key, item in node.items():
                if key.startswith("_"):
                    continue
                label = node.get("name") or node.get("group") or node.get("title")
                walk(item, "%s · %s" % (where, label) if label and label != where else where)

    for key, node in data.items():
        if not key.startswith("_"):
            walk(node, key)
    return found


def inline(text):
    """Escape, then the little markup the data file is allowed.

    The TBD marker goes first and comes out as a finished span, so the
    link pattern cannot mistake it for a label: both open with a
    bracket, and only one of them is followed by a parenthesis.
    """
    out = html.escape(text, quote=True)
    out = TBD_RE.sub(
        lambda m: ('<span class="tbd"><b>TBD</b> <i>%s</i></span>' % m.group(1).strip()),
        out)
    out = LINK_RE.sub(
        lambda m: '<a href="{}">{}</a>'.format(m.group(2), m.group(1)), out)
    out = BOLD_RE.sub(r"<strong>\1</strong>", out)
    out = ITAL_RE.sub(r"<em>\1</em>", out)
    return out


def items(lines, cls=""):
    return "\n".join('          <li{c}>{t}</li>'.format(
        c=' class="%s"' % cls if cls else "", t=inline(x)) for x in lines)


# ----------------------------------------------------------------- pieces

def head(title, description):
    return """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
<link rel="icon" type="image/svg+xml" href="brand/mark-wedge-box.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300..700;1,300..700&family=Literata:ital,opsz,wght@0,7..72,300..700;1,7..72,300..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{css}">
<script id="cb-theme-init">document.documentElement.setAttribute("data-theme","dark");</script>
</head>
<body>

<header class="masthead">
  <div class="masthead-inner">
    <div class="masthead-left"><button class="nav-burger" aria-label="Menu">Menu</button><span class="established">Established 2013, New York City</span></div>
    <a class="masthead-title" href="index.html"><img class="logo-img" src="brand/logo-creartbox-reversed.svg" alt="CreArtBox"></a>
    <div class="masthead-right"><a class="masthead-tickets" href="concerts.html">Get tickets</a></div>
  </div>
  <nav class="nav-strip">
    <div class="nav-strip-inner">
      <div class="nav-item"><a href="index.html">Home</a></div>
      <div class="nav-item"><a href="about.html">About</a></div>
      <div class="nav-item"><a href="concerts.html">Calendar</a></div>
      <div class="nav-item"><a href="archive.html">Archive</a></div>
      <div class="nav-item"><a href="projects.html">Projects</a></div>
      <div class="nav-item"><a href="opportunities.html">Opportunities</a></div>
      <div class="nav-item"><a href="media.html">Media</a></div>
      <div class="nav-item"><a href="news.html">News</a></div>
      <div class="nav-item"><a href="support.html">Donate</a></div>
    </div>
  </nav>
</header>

<main>
""".format(title=html.escape(title, quote=True),
           description=html.escape(description, quote=True), css=CSS)


def foot():
    return """
</main>

<footer class="colophon">
  <div class="wrap">
    <div class="colophon-grid">
      <div>
        <div class="colophon-mark"><img src="brand/mark-wedge-amber.svg" alt="CreArtBox" width="52" height="24"></div>
        <p class="colophon-bio">A 501(c)(3) non-profit chamber music ensemble. New York &#183; Asturias.</p>
        <p class="colophon-addr">info@creartbox.nyc &#183; 10&#8211;48 47th Road, Unit 1, Queens, NY 11101</p>
        <div class="colophon-social">
          <a href="https://www.instagram.com/creartboxnyc/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.youtube.com/creartbox" target="_blank" rel="noopener">YouTube</a>
          <a href="https://www.facebook.com/creartbox" target="_blank" rel="noopener">Facebook</a>
          <a href="https://www.tiktok.com/@creartbox" target="_blank" rel="noopener">TikTok</a>
          <a href="https://x.com/creartbox" target="_blank" rel="noopener">X</a>
        </div>
      </div>
      <div><h4>Program</h4><ul><li><a href="concerts.html">Calendar</a></li><li><a href="discography.html">Recordings</a></li><li><a href="classical-concerts-nyc.html">Coming to a concert</a></li><li><a href="archive.html">Archive of Performances</a></li><li><a href="projects.html">Productions</a></li><li><a href="https://festivaladar.com" target="_blank" rel="noopener">Festival ADAR</a></li><li><a href="https://apps.apple.com/us/app/creartbox/id6746415261" target="_blank" rel="noopener">iOS app &#183; App Store</a></li></ul></div>
      <div><h4>The Organization</h4><ul><li><a href="about.html">About</a></li><li><a href="news.html">News</a></li><li><a href="presenters.html">For presenters</a></li><li><a href="technical.html">Technical requirements</a></li><li><a href="pay.html">Pay an invoice</a></li><li><a href="opportunities.html">Opportunities</a></li><li><a href="brand.html">Brand &amp; press kit</a></li></ul></div>
      <div><h4>Give</h4><ul><li><a href="support.html">Donate</a></li></ul></div>
    </div>
    <div class="colophon-bot"><span>&#169; CreArtBox, Inc. 2013&#8211;2027 &#183; 501(c)(3) non-profit</span></div>
  </div>
</footer>

<script src="{js}"></script>
</body>
</html>
""".format(js=JS)


# ------------------------------------------------------------- the blocks

def pick_table(scenarios):
    """The comparison, as a table with the row labels down the side.

    Narrow screens turn it into three stacked cards: every cell carries
    its row label in data-label, which the stylesheet prints in front of
    the value once the table stops being a table.
    """
    heads = "".join(
        '<th scope="col"><span class="tech-letter">{l}</span>{n}</th>'.format(
            l=html.escape(s["letter"]), n=inline(s["name"])) for s in scenarios)

    def row(label, key, cls=""):
        cells = "".join(
            '<td data-label="{lab}">{v}</td>'.format(
                lab=html.escape(label, quote=True), v=inline(s[key]))
            for s in scenarios)
        return ('        <tr{c}><th scope="row">{lab}</th>{cells}</tr>'.format(
            c=' class="%s"' % cls if cls else "", lab=html.escape(label), cells=cells))

    rows = "\n".join([
        row("Typical venue", "venuesShort"),
        row("You provide", "youShort"),
        row("We bring", "weShort"),
        row("Staff to hire", "crew", "tech-crew-row"),
    ])
    return """      <div class="tech-table-wrap">
      <table class="tech-table">
        <thead>
          <tr><td class="tech-corner"></td>{heads}</tr>
        </thead>
        <tbody>
{rows}
        </tbody>
      </table>
      </div>""".format(heads=heads, rows=rows)


def scenario_block(s):
    return """      <article class="tech-sc" id="scenario-{slug}">
        <div class="tech-sc-head">
          <span class="tech-letter tech-letter-big">{letter}</span>
          <div>
            <h3 class="tech-sc-title">{name}</h3>
            <p class="tech-sc-venues">{venues}</p>
          </div>
        </div>
        <div class="tech-sc-cols">
          <div class="tech-col">
            <span class="label">You provide</span>
            <ul class="tech-list">
{you}
            </ul>
          </div>
          <div class="tech-col">
            <span class="label">We bring</span>
            <ul class="tech-list">
{we}
            </ul>
          </div>
        </div>
        <div class="tech-sc-foot">
          <p class="tech-crew"><span class="label">Staff you need to hire</span>
            <strong>{crew}.</strong> {crewnote}</p>
          <p class="tech-sched"><span class="label">Time in the room</span>{sched}</p>
        </div>
      </article>""".format(
        slug=s["letter"].lower(), letter=html.escape(s["letter"]),
        name=inline(s["name"]), venues=inline(s["venues"]),
        you=items(s["you"]), we=items(s["we"]),
        crew=inline(s["crew"]), crewnote=inline(s["crewNote"]),
        sched=inline(s["schedule"]))


def always_block(always):
    cards = "\n".join(
        '        <div class="tech-need">\n'
        '          <h3 class="tech-need-h">{t}</h3>\n'
        '          <p class="tech-need-b">{b}</p>\n'
        '        </div>'.format(t=inline(a["title"]), b=inline(a["body"]))
        for a in always)
    return cards


def spec_block(spec):
    out = []
    for group in spec:
        rows = "\n".join(
            '          <div class="tech-row"><dt>{k}</dt><dd>{v}</dd></div>'.format(
                k=inline(k), v=inline(v)) for k, v in group["rows"])
        out.append(
            '      <div class="tech-spec">\n'
            '        <h3 class="tech-spec-h">{g}</h3>\n'
            '        <dl class="tech-dl">\n{rows}\n        </dl>\n'
            '      </div>'.format(g=inline(group["group"]), rows=rows))
    return "\n".join(out)


def page(data):
    contact = data["contact"]
    subject = "Technical%20requirements"
    return (head(data["title"] + " &#183; CreArtBox", DESCRIPTION) + """
<section class="section" id="top">
  <div class="wrap two-col">
    <div>
      <span class="label">For presenters</span>
      <h2 class="h-title" style="margin-top:14px">Technical <em>requirements</em>.</h2>
    </div>
    <div>
      <p class="body">{lede}</p>
      <p class="body tech-note">{note}</p>
    </div>
  </div>
</section>

<section class="section tech-pick" id="which">
  <div class="wrap">
    <h3 class="section-title">Which of these are you?</h3>
    <p class="body tech-sub">Three ways an engagement goes, depending on what your
      building already has. The last row is the one that costs you money.</p>
{table}
  </div>
</section>

<section class="section tech-always" id="always">
  <div class="wrap">
    <h3 class="section-title">Four things we always need</h3>
    <p class="body tech-sub">True in all three cases, in a cathedral and in a black box.</p>
    <div class="tech-needs">
{always}
    </div>
  </div>
</section>

<section class="section tech-scenarios" id="detail">
  <div class="wrap">
    <h3 class="section-title">The three in detail</h3>
    <div class="tech-sc-list">
{scenarios}
    </div>
  </div>
</section>

<section class="section tech-specs" id="spec">
  <div class="wrap">
    <h3 class="section-title">Full specification</h3>
    <p class="body tech-sub">For the technical director. Numbers, not adjectives.</p>
    <div class="tech-spec-grid">
{spec}
    </div>
  </div>
</section>

<section class="section tech-ask" id="ask">
  <div class="wrap two-col">
    <div>
      <span class="label">Before you write</span>
      <h3 class="h-title" style="margin-top:14px">Six <em>answers</em> and we can plan the evening.</h3>
    </div>
    <div>
      <ol class="tech-q">
{questions}
      </ol>
      <p class="body" style="margin-top:26px">Send them to
        <a href="mailto:{contact}?subject={subject}">{contact}</a> and we reply with
        the scenario you fall into, what it needs and what it does not. If you would
        rather talk it through, say so and we will call.</p>
      <p class="body"><a class="btn btn-s" href="presenters.html">Programs, fees and booking <span class="ar">&#8594;</span></a></p>
    </div>
  </div>
</section>
""".format(lede=inline(data["lede"]), note=inline(data["note"]),
           table=pick_table(data["scenarios"]),
           always=always_block(data["always"]),
           scenarios="\n".join(scenario_block(s) for s in data["scenarios"]),
           spec=spec_block(data["spec"]),
           questions="\n".join('        <li>%s</li>' % inline(q)
                               for q in data["questions"]),
           contact=contact, subject=subject)
            + foot())


# ------------------------------------------------------------------ write

def write(path, wanted, check, stale):
    current = ""
    if os.path.exists(path):
        current = open(path, encoding="utf-8").read()
    if seo_block.strip(current) == wanted:
        return
    stale.append(path)
    if not check:
        open(path, "w", encoding="utf-8").write(seo_block.carry(current, wanted))


def main():
    check = "--check" in sys.argv
    data = json.load(open(DATA, encoding="utf-8"))
    stale = []
    write(OUT, page(data), check, stale)

    if check:
        if stale:
            print("technical page out of date")
            print("\nRun: python3 tools/build_technical.py")
            raise SystemExit(1)
        print("technical page up to date")
    elif stale:
        print("wrote " + OUT)
    else:
        print("technical page already current")

    open_qs = tbd_questions(data)
    if open_qs:
        print("\n%d thing(s) still to settle in %s:" % (len(open_qs), DATA))
        for where, question in open_qs:
            print("  - [%s] %s" % (where, question))


if __name__ == "__main__":
    main()

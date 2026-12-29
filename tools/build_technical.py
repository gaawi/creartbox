#!/usr/bin/env python3
"""Build the technical rider.

    python3 tools/build_technical.py            # write technical.html
    python3 tools/build_technical.py --check    # fail if out of date

One document, numbered sections, from data/technical.json. Not three
riders by venue size: a hall with no lighting rig is a line inside
LIGHTING, which is where a technical director looks for it, and a rider
that comes in variants is a rider somebody sends the wrong copy of.

Every row carries who furnishes it, in the margin: P for the presenter,
E for the ensemble, P/E for either. That column is the one a presenter
reads the document for, so it is set in the margin of every row rather
than described once in a paragraph.

Anything still to be settled is written in the data file as
[TBD: the question]. It renders as an amber marker, so an unfinished
answer cannot be published without being seen, and this script counts
them and prints where they are. There is no --check failure for a TBD:
the rider is meant to go out before every number is known.
"""

import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_block                                       # noqa: E402

SITE = "https://creartbox.nyc"
CSS = "assets/styles.css?v=210"
JS = "assets/site.js?v=65"
DATA = "data/technical.json"
OUT = "technical.html"

DESCRIPTION = ("Technical rider for CreArtBox: stage, piano, blackout, lighting, "
               "video projection, audio, power, personnel and schedule, with each "
               "item marked as furnished by the presenter or supplied by the ensemble.")

WHO_CLASS = {"P": "who-p", "E": "who-e", "P/E": "who-pe"}
WHO_TITLE = {"P": "Furnished by the presenter",
             "E": "Supplied by the ensemble",
             "P/E": "Either, by arrangement",
             "-": "Information"}


# ------------------------------------------------------------------ text

TBD_RE = re.compile(r"\[TBD:\s*([^\]]*)\]")
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
ITAL_RE = re.compile(r"(?<!\*)\*([^*]+)\*(?!\*)")


def tbd_questions(data):
    """Every open question, with the section it sits in."""
    found = []
    for section in data["sections"]:
        where = "%s %s" % (section["n"], section["title"])
        for row in section["rows"]:
            for cell in row[:2]:
                for m in TBD_RE.finditer(cell):
                    found.append((where, row[0], m.group(1).strip()))
        for m in TBD_RE.finditer(section.get("note", "")):
            found.append((where, "note", m.group(1).strip()))
    return found


def inline(text):
    """Escape, then the little markup the data file is allowed.

    The TBD marker is resolved first and comes out as finished HTML, so
    the link pattern cannot mistake it for a label: both open with a
    bracket, and only one of them is followed by a parenthesis.
    """
    out = html.escape(text, quote=True)
    out = TBD_RE.sub(
        lambda m: '<span class="tbd"><b>TBD</b> <i>%s</i></span>' % m.group(1).strip(),
        out)
    out = LINK_RE.sub(
        lambda m: '<a href="{}">{}</a>'.format(m.group(2), m.group(1)), out)
    out = BOLD_RE.sub(r"<strong>\1</strong>", out)
    out = ITAL_RE.sub(r"<em>\1</em>", out)
    # an entity written deliberately in the data survives escaping
    return out.replace("&amp;#8211;", "&#8211;")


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

def who_tag(code):
    label = "&#8211;" if code == "-" else html.escape(code)
    return '<span class="who {c}" title="{t}">{l}</span>'.format(
        c=WHO_CLASS.get(code, "who-n"),
        t=html.escape(WHO_TITLE.get(code, ""), quote=True), l=label)


def section_block(s):
    note = ('        <p class="rider-note">%s</p>\n' % inline(s["note"])
            if s.get("note") else "")
    rows = "\n".join(
        '          <div class="rider-row">{who}<dt>{k}</dt><dd>{v}</dd></div>'.format(
            who=who_tag(row[2] if len(row) > 2 else "-"),
            k=inline(row[0]), v=inline(row[1]))
        for row in s["rows"])
    return """      <section class="rider-sec" id="s{n}">
        <h2 class="rider-h"><span class="rider-n">{n}</span>{title}</h2>
{note}        <dl class="rider-dl">
{rows}
        </dl>
      </section>""".format(n=html.escape(s["n"]), title=inline(s["title"]),
                           note=note, rows=rows)


def legend_block(legend):
    return "\n".join(
        '        <div class="rider-key-row">{who}<span>{t}</span></div>'.format(
            who=who_tag("-" if code == "&#8211;" else code), t=inline(text))
        for code, text in legend)


def contents_block(sections):
    return "\n".join(
        '          <li><a href="#s{n}"><span class="rider-n">{n}</span>{t}</a></li>'.format(
            n=html.escape(s["n"]), t=inline(s["title"])) for s in sections)


def page(data):
    return (head(data["docTitle"] + " · CreArtBox", DESCRIPTION) + """
<section class="section rider">
  <div class="wrap">

    <header class="rider-head">
      <p class="rider-org">{org}</p>
      <h1 class="rider-title">{doc}</h1>
      <p class="rider-rev">{rev}</p>
      <p class="rider-stand">{stand}</p>
    </header>

    <div class="rider-key">
{legend}
    </div>

    <nav class="rider-toc" aria-label="Contents">
      <ol>
{toc}
      </ol>
    </nav>

    <div class="rider-body">
{sections}
    </div>

    <footer class="rider-foot">
      <p>Advance and technical enquiries:
        <a href="mailto:{contact}?subject=Technical%20advance">{contact}</a><br>
        {org} &#183; 10&#8211;48 47th Road, Unit 1, Queens, NY 11101</p>
      <p class="rider-print">This page prints to a single document. Use your browser&#x27;s
        print command and save as PDF to forward it.</p>
    </footer>

  </div>
</section>
""".format(org=inline(data["org"]), doc=inline(data["docTitle"]),
           rev=inline(data["revision"]), stand=inline(data["standfirst"]),
           legend=legend_block(data["legend"]),
           toc=contents_block(data["sections"]),
           sections="\n".join(section_block(s) for s in data["sections"]),
           contact=data["contact"])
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
            print("rider out of date")
            print("\nRun: python3 tools/build_technical.py")
            raise SystemExit(1)
        print("rider up to date")
    elif stale:
        print("wrote " + OUT)
    else:
        print("rider already current")

    open_qs = tbd_questions(data)
    if open_qs:
        print("\n%d item(s) still to settle in %s:" % (len(open_qs), DATA))
        for where, label, question in open_qs:
            print("  §%-34s %-28s %s" % (where, label, question))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Build the technical rider.

    python3 tools/build_technical.py            # write technical.html
    python3 tools/build_technical.py --check    # fail if out of date

One document, numbered sections, from data/technical.json. Each section
is a list of blocks in the order they appear, so a section can open with
a paragraph, carry a list and close with more paragraphs.

The PDF is a separate step, because it needs a browser:

    node tools/render_rider.js

It prints the same page, so the two cannot say different things. This
script records the hash of the data file next to the PDF and --check
fails when they disagree, which is what stops a rider going out of date
in the one copy presenters actually forward.
"""

import hashlib
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_block                                       # noqa: E402

SITE = "https://creartbox.nyc"
CSS = "assets/styles.css?v=220"
JS = "assets/site.js?v=65"
DATA = "data/technical.json"
OUT = "technical.html"
PDF = "downloads/creartbox-technical-rider.pdf"
STAMP = "downloads/creartbox-technical-rider.sha1"

DESCRIPTION = ("Technical rider for CreArtBox: ensemble, stage, piano, lighting, "
               "video projection, audio, power, personnel, schedule and technical "
               "advance. Available as a PDF.")


# ------------------------------------------------------------------ text

TBD_RE = re.compile(r"\[TBD:\s*([^\]]*)\]")
LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
ITAL_RE = re.compile(r"(?<!\*)\*([^*]+)\*(?!\*)")
ENTITY_RE = re.compile(r"&amp;(#[0-9]+|#x[0-9A-Fa-f]+|[a-zA-Z]+);")


def texts(data):
    """Every piece of prose in the rider, with where it sits."""
    if data.get("closing"):
        yield "closing line", data["closing"]
    for s in data["sections"]:
        where = "%s. %s" % (s["n"], s["title"])
        for block in s["blocks"]:
            for key in ("p", "sub"):
                if key in block:
                    yield where, block[key]
            for line in block.get("ul", []):
                yield where, line


def tbd_questions(data):
    return [(where, m.group(1).strip())
            for where, text in texts(data)
            for m in TBD_RE.finditer(text)]


def inline(text):
    """Escape, then the little markup the data file is allowed.

    The TBD marker is resolved first and comes out as finished HTML, so
    the link pattern cannot mistake it for a label: both open with a
    bracket, and only one of them is followed by a parenthesis. An
    entity written deliberately in the data survives the escaping.
    """
    out = html.escape(text, quote=True)
    out = TBD_RE.sub(
        lambda m: '<span class="tbd"><b>TBD</b> <i>%s</i></span>' % m.group(1).strip(),
        out)
    out = LINK_RE.sub(
        lambda m: '<a href="{}">{}</a>'.format(m.group(2), m.group(1)), out)
    out = BOLD_RE.sub(r"<strong>\1</strong>", out)
    out = ITAL_RE.sub(r"<em>\1</em>", out)
    return ENTITY_RE.sub(r"&\1;", out)


def plain(text):
    """The same text with the markup taken out, for a meta tag."""
    out = TBD_RE.sub("", text)
    out = LINK_RE.sub(r"\1", out)
    out = BOLD_RE.sub(r"\1", out)
    out = ITAL_RE.sub(r"\1", out)
    return re.sub(r"\s+", " ", out).strip()


def data_hash():
    return hashlib.sha1(open(DATA, "rb").read()).hexdigest()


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

def block_html(block):
    if "p" in block:
        return '        <p class="rider-p">%s</p>' % inline(block["p"])
    if "sub" in block:
        return '        <h3 class="rider-sub">%s</h3>' % inline(block["sub"])
    items = "\n".join('          <li>%s</li>' % inline(x) for x in block["ul"])
    return '        <ul class="rider-ul">\n%s\n        </ul>' % items


def section_block(s):
    return """      <section class="rider-sec" id="s{n}">
        <h2 class="rider-h"><span class="rider-n">{n}.</span> {title}</h2>
{blocks}
      </section>""".format(
        n=html.escape(s["n"]), title=inline(s["title"]),
        blocks="\n".join(block_html(b) for b in s["blocks"]))


def page(data):
    who = "\n".join(
        '        <div class="rider-who-row"><dt>{k}</dt><dd>{v}</dd></div>'.format(
            k=inline(k), v=inline(v)) for k, v in data["contactTop"])
    tail = "<br>\n        ".join(inline(x) for x in data["footLines"])
    closing = ('    <p class="rider-p rider-close">%s</p>' % inline(data["closing"])
               if data.get("closing") else "")
    return (head("Technical Rider · CreArtBox", DESCRIPTION) + """
<section class="section rider">
  <div class="wrap">

    <header class="rider-head">
      <img class="rider-logo" src="brand/logo-creartbox-primary.svg" alt="CreArtBox" width="300" height="42">
      <h1 class="rider-title">{doc}</h1>
      <p class="rider-rev">{rev}</p>
      <dl class="rider-who">
{who}
      </dl>
      <p class="rider-dl"><a class="btn btn-s" href="{pdf}" download>Download as PDF <span class="ar">&#8595;</span></a></p>
    </header>

    <div class="rider-body">
{sections}
    </div>

{closing}

    <footer class="rider-foot">
      <p>{tail}</p>
    </footer>

  </div>
</section>
""".format(doc=inline(data["docTitle"]), rev=inline(data["revision"]), pdf=PDF,
           who=who, sections="\n".join(section_block(s) for s in data["sections"]),
           closing=closing, tail=tail)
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


def pdf_state():
    """Whether the PDF next to the page was made from this data."""
    if not os.path.exists(PDF):
        return "missing"
    stamped = ""
    if os.path.exists(STAMP):
        stamped = open(STAMP, encoding="utf-8").read().strip()
    return "current" if stamped == data_hash() else "stale"


def main():
    check = "--check" in sys.argv
    data = json.load(open(DATA, encoding="utf-8"))
    stale = []
    write(OUT, page(data), check, stale)
    pdf = pdf_state()

    if check:
        if stale or pdf != "current":
            if stale:
                print("rider out of date")
                print("  Run: python3 tools/build_technical.py")
            if pdf != "current":
                print("rider PDF is " + pdf)
                print("  Run: node tools/render_rider.js")
            raise SystemExit(1)
        print("rider up to date, PDF current")
    else:
        print("wrote " + OUT if stale else "rider already current")
        if pdf != "current":
            print("PDF is %s. Run: node tools/render_rider.js" % pdf)

    open_qs = tbd_questions(data)
    if open_qs:
        print("\n%d item(s) still to settle in %s:" % (len(open_qs), DATA))
        for where, question in open_qs:
            print("  %-28s %s" % (where, question))


if __name__ == "__main__":
    main()

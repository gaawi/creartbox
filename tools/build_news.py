#!/usr/bin/env python3
"""Build the news section from the posts in news/_posts.

    python3 tools/build_news.py            # render and write
    python3 tools/build_news.py --check    # fail if out of date

A post is one Markdown file, news/_posts/YYYY-MM-DD-slug.md, opening
with a short block of keys:

    ---
    title: What happened
    date: 2026-09-29
    dek: One sentence under the headline.
    tag: Season
    image: assets/img/ensemble.jpg
    alt: What the photograph shows
    caption: The line printed under it.
    focus: center 70%
    link: Read about Currents | concerts/currents-2026.html
    ---

    The body, in Markdown: paragraphs, ## headings, - lists,
    > quotations, **bold**, *italic*, and [links](https://example.com).

Everything else is generated: the index at news.html, one page per post
under news/, and the RSS feed at feed.xml. The News item in the
navigation and in the footer is put there by tools/sync_nav.py.
"""

import datetime
import glob
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_block                                       # noqa: E402

SITE = "https://creartbox.nyc"
POSTS_DIR = "news/_posts"
OUT_DIR = "news"
INDEX = "news.html"
FEED = "feed.xml"
CSS = "assets/styles.css?v=218"
JS = "assets/site.js?v=65"
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]


# ----------------------------------------------------------------- reading

def read_post(path):
    raw = open(path, encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n?(.*)", raw, re.S)
    if not m:
        raise SystemExit("  !! no key block in " + path)
    meta = {"link": []}
    for line in m.group(1).splitlines():
        if not line.strip():
            continue
        key, _, value = line.partition(":")
        key, value = key.strip(), value.strip()
        if key == "link":
            meta["link"].append(value)
        else:
            meta[key] = value
    for required in ("title", "date", "dek"):
        if not meta.get(required):
            raise SystemExit("  !! %s is missing '%s'" % (path, required))
    meta["slug"] = os.path.basename(path)[11:-3]     # strip date and .md
    meta["body"] = m.group(2).strip()
    y, mo, d = (int(x) for x in meta["date"].split("-"))
    meta["dt"] = datetime.date(y, mo, d)
    return meta


def posts():
    found = [read_post(p) for p in sorted(glob.glob(os.path.join(POSTS_DIR, "*.md")))]
    found.sort(key=lambda p: (p["dt"], p["slug"]), reverse=True)
    return found


def long_date(d):
    return "%s %d, %d" % (MONTHS[d.month - 1], d.day, d.year)


def short_date(d):
    return "%s %d" % (MONTHS[d.month - 1][:3], d.year)


# --------------------------------------------------------------- Markdown

LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)\s]+)\)")
IMAGE_RE = re.compile(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$')
BOLD_RE = re.compile(r"\*\*([^*]+)\*\*")
ITAL_RE = re.compile(r"(?<!\*)\*([^*]+)\*(?!\*)")


def src_of(src, prefix):
    """Where an image actually lives.

    A post can point at a file in the repository, which is relative to
    the page and takes the prefix, or at one already on the CDN, which
    does not: "../https://..." fetches nothing. The archive galleries
    stream from Bunny and a post should be able to use the same frames
    without a copy of each one landing in here.
    """
    return src if src.startswith(("http://", "https://", "/")) else prefix + src


def inline(text, prefix):
    out = html.escape(text.strip(), quote=True)

    def link(m):
        label, url = m.group(1), m.group(2)
        if url.startswith("http"):
            return '<a href="{}" target="_blank" rel="noopener">{}</a>'.format(url, label)
        if url.startswith(("#", "mailto:")):
            return '<a href="{}">{}</a>'.format(url, label)
        return '<a href="{}{}">{}</a>'.format(prefix, url, label)

    out = LINK_RE.sub(link, out)
    out = BOLD_RE.sub(r"<strong>\1</strong>", out)
    out = ITAL_RE.sub(r"<em>\1</em>", out)
    return out


def markdown(body, prefix):
    """The small part of Markdown a news post actually needs.

    The opening paragraph is marked, so a post can begin with the line
    that says why we are publishing it - who was interviewed, what we
    play, when and where - and it reads as a standfirst.
    """
    blocks, lines = [], body.split("\n")
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            i += 1
            continue
        if line.startswith("Q: "):
            blocks.append('<p class="news-q">%s</p>' % inline(line[3:], prefix))
            i += 1
        elif line.startswith("## "):
            blocks.append('<h2 class="news-h2">%s</h2>' % inline(line[3:], prefix))
            i += 1
        elif IMAGE_RE.match(line.strip()):
            alt, src, cap = IMAGE_RE.match(line.strip()).groups()
            blocks.append(
                '<figure class="news-fig"><img src="{src}" alt="{alt}" loading="lazy">{cap}'
                '</figure>'.format(
                    src=src_of(src, prefix), alt=html.escape(alt, quote=True),
                    cap=('<figcaption class="cap">%s</figcaption>' % inline(cap, prefix))
                    if cap else ""))
            i += 1
        elif line.startswith(">>"):
            # a line lifted out of the piece and set large, the way a
            # magazine breaks a column. No attribution: it is the
            # article's own voice, not somebody being quoted.
            blocks.append('<aside class="news-pull"><p>%s</p></aside>'
                          % inline(line[2:].strip(), prefix))
            i += 1
        elif line.startswith(">"):
            # a quotation, and under it, after an empty > line, who said it
            parts, buf = [], []
            while i < len(lines) and lines[i].startswith(">"):
                text_line = lines[i][1:].strip()
                if text_line:
                    buf.append(text_line)
                elif buf:
                    parts.append(" ".join(buf))
                    buf = []
                i += 1
            if buf:
                parts.append(" ".join(buf))
            body = "".join("<p>%s</p>" % inline(x, prefix) for x in parts[:-1] or parts)
            by = ('<footer class="news-quote-by">%s</footer>' % inline(parts[-1], prefix)
                  if len(parts) > 1 else "")
            blocks.append('<blockquote class="news-quote">%s%s</blockquote>' % (body, by))
        elif line.startswith("- "):
            items = []
            while i < len(lines) and lines[i].startswith("- "):
                items.append("<li>%s</li>" % inline(lines[i][2:], prefix))
                i += 1
            blocks.append('<ul class="news-ul">%s</ul>' % "".join(items))
        else:
            para = []
            while i < len(lines) and lines[i].strip() and not lines[i].startswith(("## ", "- ", ">", ">>", "![")):
                para.append(lines[i].strip())
                i += 1
            first = not blocks
            blocks.append('<p{}>{}</p>'.format(
                ' class="news-intro"' if first else "", inline(" ".join(para), prefix)))
    return "\n        ".join(blocks)


# ----------------------------------------------------------------- pieces

def head(title, description, canonical, prefix, image=""):
    # The canonical link, the social cards and the structured data are
    # written by tools/build_seo.py, which runs after this one.
    social = ""
    return """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="{description}">
{social}<link rel="alternate" type="application/rss+xml" title="CreArtBox news" href="{site}/feed.xml">
<link rel="icon" type="image/svg+xml" href="{p}brand/mark-wedge-box.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300..700;1,300..700&family=Literata:ital,opsz,wght@0,7..72,300..700;1,7..72,300..700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{p}{css}">
<script id="cb-theme-init">document.documentElement.setAttribute("data-theme","dark");</script>
</head>
<body>

<header class="masthead">
  <div class="masthead-inner">
    <div class="masthead-left"><button class="nav-burger" aria-label="Menu">Menu</button><span class="established">Established 2013, New York City</span></div>
    <a class="masthead-title" href="{p}index.html"><img class="logo-img" src="{p}brand/logo-creartbox-reversed.svg" alt="CreArtBox"></a>
    <div class="masthead-right"><a class="masthead-tickets" href="{p}concerts.html">Get tickets</a></div>
  </div>
  <nav class="nav-strip">
    <div class="nav-strip-inner">
      <div class="nav-item"><a href="{p}index.html">Home</a></div>
      <div class="nav-item"><a href="{p}about.html">About</a></div>
      <div class="nav-item"><a href="{p}concerts.html">Calendar</a></div>
      <div class="nav-item"><a href="{p}archive.html">Archive</a></div>
      <div class="nav-item"><a href="{p}projects.html">Projects</a></div>
      <div class="nav-item"><a href="{p}opportunities.html">Opportunities</a></div>
      <div class="nav-item"><a href="{p}media.html">Media</a></div>
      <div class="nav-item"><a href="{p}news.html" class="active">News</a></div>
      <div class="nav-item"><a href="{p}support.html">Donate</a></div>
    </div>
  </nav>
</header>

<main>
""".format(title=html.escape(title, quote=True),
           description=html.escape(description, quote=True),
           canonical=canonical, p=prefix, css=CSS, site=SITE, social=social)


def foot(prefix):
    return """
</main>

<footer class="colophon">
  <div class="wrap">
    <div class="colophon-grid">
      <div>
        <div class="colophon-mark"><img src="{p}brand/mark-wedge-amber.svg" alt="CreArtBox" width="52" height="24"></div>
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
      <div><h4>Program</h4><ul><li><a href="{p}concerts.html">Calendar</a></li><li><a href="{p}discography.html">Recordings</a></li><li><a href="{p}classical-concerts-nyc.html">Coming to a concert</a></li><li><a href="{p}archive.html">Archive of Performances</a></li><li><a href="{p}projects.html">Productions</a></li><li><a href="https://festivaladar.com" target="_blank" rel="noopener">Festival ADAR</a></li><li><a href="https://apps.apple.com/us/app/creartbox/id6746415261" target="_blank" rel="noopener">iOS app &#183; App Store</a></li></ul></div>
      <div><h4>The Organization</h4><ul><li><a href="{p}about.html">About</a></li><li><a href="{p}news.html">News</a></li><li><a href="{p}presenters.html">For presenters</a></li><li><a href="{p}technical.html">Technical requirements</a></li><li><a href="{p}pay.html">Pay an invoice</a></li><li><a href="{p}opportunities.html">Opportunities</a></li><li><a href="{p}brand.html">Brand &amp; press kit</a></li><li><a href="{p}media.html#magazine">CreArt Magazine</a></li></ul></div>
      <div><h4>Give</h4><ul><li><a href="{p}support.html">Donate</a></li></ul></div>
    </div>
    <div class="colophon-bot"><span>&#169; CreArtBox, Inc. 2013&#8211;2027 &#183; 501(c)(3) non-profit</span></div>
  </div>
</footer>

<script src="{p}{js}"></script>
</body>
</html>
""".format(p=prefix, js=JS)


def card(post, prefix, featured=False):
    img = ""
    if post.get("image"):
        img = ('<a class="news-card-media" href="{p}news/{slug}.html">'
               '<img src="{src}" alt="{alt}" loading="lazy"></a>'.format(
                   p=prefix, slug=post["slug"],
                   src=src_of(post["image"], prefix),
                   alt=html.escape(post.get("alt", ""), quote=True)))
    return ('      <article class="news-card{big}{bare}">\n'
            '        {img}\n'
            '        <div class="news-card-text">\n'
            '          <div class="news-meta"><span class="news-tag">{tag}</span>'
            '<time datetime="{iso}">{date}</time></div>\n'
            '          <h3 class="news-card-title"><a href="{p}news/{slug}.html">{title}</a></h3>\n'
            '          <p class="news-dek">{dek}</p>\n'
            '          <a class="news-more" href="{p}news/{slug}.html">Read on '
            '<span class="ar">&#8594;</span></a>\n'
            '        </div>\n'
            '      </article>'.format(
                big=" news-card-big" if featured else "",
                bare="" if img else " news-card-bare", img=img, p=prefix,
                tag=html.escape(post.get("tag", "News"), quote=True),
                iso=post["date"], date=long_date(post["dt"]),
                slug=post["slug"], title=inline(post["title"], prefix),
                dek=inline(post["dek"], prefix)))


# ------------------------------------------------------------------ pages

def index_page(all_posts):
    lead = card(all_posts[0], "", featured=True) if all_posts else ""
    rest = "\n".join(card(p, "") for p in all_posts[1:])
    return (head("News · CreArtBox",
                 "Season announcements, notes from the road, and what the "
                 "ensemble is working on now.",
                 SITE + "/news.html", "")
            + """
<section style="padding:64px 0 10px">
  <div class="wrap">
    <div class="page-folio-head">
      <span class="label">News</span>
      <hr class="rule" style="width:100%">
      <span class="label ital">Updated as things happen</span>
    </div>
    <h1 class="sr-only">News</h1>
  </div>
</section>

<section class="section news-page" style="padding-top:14px">
  <div class="wrap">
    <div class="news-lead">
{lead}
    </div>

    <div class="news-list">
{rest}
    </div>

    <p class="news-feed"><a href="{site}/feed.xml">Follow by RSS</a> &#183; or write to
      <a href="mailto:info@creartbox.nyc">info@creartbox.nyc</a> to join the mailing list.</p>
  </div>
</section>
""".format(lead=lead, rest=rest, site=SITE)
            + foot(""))


def post_page(post, others):
    prefix = "../"
    hero = ""
    if post.get("image"):
        cap = post.get("caption", "")
        # the hero is cropped to a band, so a photograph whose subject sits
        # low in the frame says where to crop from: focus: center 70%
        spot = post.get("focus", "")
        hero = ('    <figure class="news-hero"><img src="{src}" alt="{alt}"{spot}>{cap}</figure>\n'
                .format(p=prefix, src=src_of(post["image"], prefix),
                        spot=' style="object-position:%s"' % spot if spot else "",
                        alt=html.escape(post.get("alt", ""), quote=True),
                        cap=('<figcaption class="cap">%s</figcaption>' % inline(cap, prefix))
                        if cap else ""))

    links = ""
    if post["link"]:
        rows = []
        for entry in post["link"]:
            label, _, url = entry.partition("|")
            label, url = label.strip(), url.strip()
            ext = ' target="_blank" rel="noopener"' if url.startswith("http") else ""
            href = url if url.startswith(("http", "mailto:")) else prefix + url
            rows.append('<a class="btn" href="{}"{}>{} <span class="ar">&#8594;</span></a>'
                        .format(href, ext, html.escape(label, quote=True)))
        links = ('      <div class="news-links">{}</div>\n'.format("".join(rows)))

    side = ""
    if others:
        rows = "\n".join(
            '          <li><a href="{p}news/{slug}.html">{thumb}'
            '<span class="news-side-text">'
            '<span class="news-side-date">{date}</span>'
            '<span class="news-side-title">{title}</span></span></a></li>'.format(
                p=prefix, slug=o["slug"], date=short_date(o["dt"]),
                title=inline(o["title"], prefix),
                # a headline in a sidebar is a list; a headline with the
                # picture beside it is something you might click
                thumb=('<span class="news-side-thumb">'
                       '<img src="%s" alt="" loading="lazy"></span>'
                       % src_of(o["image"], prefix)) if o.get("image") else "")
            for o in others)
        side = ('      <aside class="news-side">\n'
                '        <div class="news-side-h">More from the news</div>\n'
                '        <ul class="news-side-list">\n{rows}\n        </ul>\n'
                '        <a class="btn btn-s" href="{p}news.html">All news '
                '<span class="ar">&#8594;</span></a>\n'
                '      </aside>\n'.format(rows=rows, p=prefix))

    return (head(post["title"] + " · CreArtBox", post["dek"],
                 "%s/news/%s.html" % (SITE, post["slug"]), prefix,
                 post.get("image", ""))
            + """
<section class="section news-article">
  <div class="wrap">
    <a href="{p}news.html" class="back-to-archive">&#8592; News</a>

    <header class="news-head">
      <div class="news-meta"><span class="news-tag">{tag}</span>
        <time datetime="{iso}">{date}</time></div>
      <h1 class="news-title">{title}</h1>
      <p class="news-dek">{dek}</p>
    </header>

{hero}
    <div class="news-layout">
      <div class="news-main">
        <div class="news-body">
        {body}
        </div>

{links}      </div>
{side}    </div>
  </div>
</section>
""".format(p=prefix, tag=html.escape(post.get("tag", "News"), quote=True),
                 iso=post["date"], date=long_date(post["dt"]),
                 title=inline(post["title"], prefix), dek=inline(post["dek"], prefix),
                 hero=hero, body=markdown(post["body"], prefix), links=links, side=side)
            + foot(prefix))


def feed(all_posts):
    items = []
    for post in all_posts:
        url = "%s/news/%s.html" % (SITE, post["slug"])
        stamp = datetime.datetime(post["dt"].year, post["dt"].month, post["dt"].day, 12)
        items.append(
            "    <item>\n"
            "      <title>{title}</title>\n"
            "      <link>{url}</link>\n"
            "      <guid isPermaLink=\"true\">{url}</guid>\n"
            "      <pubDate>{date}</pubDate>\n"
            "      <description>{dek}</description>\n"
            "    </item>".format(
                title=html.escape(post["title"]), url=url,
                date=stamp.strftime("%a, %d %b %Y %H:%M:%S +0000"),
                dek=html.escape(post["dek"])))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0">\n'
            '  <channel>\n'
            '    <title>CreArtBox · News</title>\n'
            '    <link>{site}/news.html</link>\n'
            '    <description>Season announcements, notes from the road, and what the '
            'ensemble is working on now.</description>\n'
            '    <language>en-us</language>\n'
            '{items}\n'
            '  </channel>\n'
            '</rss>\n'.format(site=SITE, items="\n".join(items)))


# ------------------------------------------------------------- the home page

HOME_RE = re.compile(r"(<!-- NEWS · generated by tools/build_news\.py -->\n).*?(<!-- /NEWS -->)", re.S)


def home_block(all_posts):
    rows = []
    # four, not three: the blog is small and the home page is where
    # anyone looks for it, so nothing recent should be hidden behind
    # "All news"
    for post in all_posts[:4]:
        shot = ""
        if post.get("image"):
            shot = ('        <span class="hnews-media">'
                    '<img src="{src}" alt="{alt}" loading="lazy"></span>\n'.format(
                        src=post["image"],
                        alt=html.escape(post.get("alt") or post["title"], quote=True)))
        rows.append(
            '      <a class="hnews-item{bare}" href="news/{slug}.html">\n'
            '{shot}'
            '        <span class="hnews-text">\n'
            '          <span class="news-meta"><span class="news-tag">{tag}</span>'
            '<time datetime="{iso}">{date}</time></span>\n'
            '          <h3>{title}</h3>\n'
            '          <p>{dek}</p>\n'
            '        </span>\n'
            '      </a>'.format(
                slug=post["slug"], shot=shot, bare="" if shot else " hnews-bare",
                tag=html.escape(post.get("tag", "News"), quote=True),
                iso=post["date"], date=long_date(post["dt"]),
                title=inline(post["title"], ""), dek=inline(post["dek"], "")))
    return ('<section class="section home-news">\n'
            '  <div class="wrap">\n'
            '    <div class="section-title"><hr class="rule">'
            '<div class="head"><span class="label">News</span><span class="bar"></span>'
            '<span class="label ital">Lately, from <em>the ensemble</em>.</span></div>'
            '<hr class="rule"></div>\n'
            '    <div class="hnews-grid">\n{rows}\n    </div>\n'
            '    <div class="hnews-foot"><a class="btn" href="news.html">All news '
            '<span class="ar">&#8594;</span></a></div>\n'
            '  </div>\n'
            '</section>\n'.format(rows="\n".join(rows)))


def sync_home(all_posts, check):
    src = open("index.html", encoding="utf-8").read()
    if not HOME_RE.search(src):
        print("  !! no news block on the home page; add the markers first")
        return []
    out = HOME_RE.sub(lambda m: m.group(1) + home_block(all_posts) + m.group(2), src, count=1)
    if out == src:
        return []
    if not check:
        open("index.html", "w", encoding="utf-8").write(out)
    return ["index.html"]


# -------------------------------------------------------------------- main


def _seo_aware(path, wanted):
    """The page as it should be, with the SEO block the page already has.

    tools/build_seo.py owns that block; it is neither compared here nor
    thrown away when the page is rewritten.
    """
    current = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    return current, seo_block.strip(current), seo_block.carry(current, wanted)


def write(path, wanted, check, stale):
    current, bare, keep = _seo_aware(path, wanted)
    if bare == wanted:
        return
    stale.append(path)
    wanted = keep
    if not check:
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        open(path, "w", encoding="utf-8").write(wanted)


def main():
    check = "--check" in sys.argv
    stale = []
    all_posts = posts()
    if not all_posts:
        print("no posts in " + POSTS_DIR)
        return 1

    for post in all_posts:
        others = [p for p in all_posts if p["slug"] != post["slug"]][:3]
        write(os.path.join(OUT_DIR, post["slug"] + ".html"),
              post_page(post, others), check, stale)

    write(INDEX, index_page(all_posts), check, stale)
    write(FEED, feed(all_posts), check, stale)
    stale += sync_home(all_posts, check)

    # a page left over from a post that was deleted or renamed
    keep = {p["slug"] + ".html" for p in all_posts}
    for name in sorted(os.listdir(OUT_DIR)):
        if name.endswith(".html") and name not in keep:
            stale.append(os.path.join(OUT_DIR, name))
            if not check:
                os.remove(os.path.join(OUT_DIR, name))

    if check:
        if stale:
            print("news out of date ({} file(s)):".format(len(stale)))
            for p in stale[:6]:
                print("  -", p)
            print("\nRun: python3 tools/build_news.py")
            return 1
        print("news up to date: %d post(s)" % len(all_posts))
    else:
        print("news: %d post(s), %d file(s) written" % (len(all_posts), len(stale)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

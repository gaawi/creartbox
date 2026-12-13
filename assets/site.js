/* === CreArtBox · site.js - small, dependency-free interactions === */

/* ----- Eventbrite ticket URL config ----------------------------------
   Each event used on the site has a stable id (data-event="..."). To
   wire a real Eventbrite event, set its URL here. Until then, the link
   falls back to the Eventbrite organiser page.
---------------------------------------------------------------------- */
const EVENTBRITE_ORG = "https://www.eventbrite.com/o/creartbox";
const EVENTBRITE = {
  "threshold-2026-06-06": EVENTBRITE_ORG,
  "tworoads-2026-09-18": EVENTBRITE_ORG,
  "afterlight-2026-10-04": EVENTBRITE_ORG,
  "noctum-2026-11-14": EVENTBRITE_ORG,
  "winter-2026-12-11": EVENTBRITE_ORG,
  "awave-2027-02-06": EVENTBRITE_ORG,
  "season-subscription": EVENTBRITE_ORG,
};

/* ----- Donate URL config - Stripe Payment Links ----------------------
   Where the donate button goes.

   The site is static, so there is no server to create a Stripe Checkout
   session. Stripe Payment Links are the way in: they are made in the
   dashboard, they are plain URLs, and they work from a page like this
   one. A link carries its own price, so an amount cannot be passed in a
   query string - a URL like ?amount=250 on a Stripe link does nothing.

   Two ways to set them up, and this map takes either:

     a) One link per frequency with "Customer chooses what to pay", and
        the donor types the amount on Stripe's page. Three links in all.
        Put each one under "any".

     b) One link per amount as well, so the amount the donor picked here
        is the amount Stripe charges. Put those under their number, and
        keep an "any" for the custom field.

   Mix them freely: an exact amount is used when there is a link for it,
   otherwise "any" is. Until real links are pasted in, the buttons open
   an email with the amount in it, so nobody is turned away.

   In Stripe, before going live:
     - apply for the non-profit rate (a 501(c)(3) pays less per charge);
     - turn on "Let customers adjust quantity" OFF and recurring ON for
       the monthly and annual links;
     - set the receipt's custom message to the acknowledgement language a
       501(c)(3) has to give, since Stripe's own receipt is not one. */
const DONATE_LINKS = {
  // A one-time Payment Link where the donor enters the amount on Stripe.
  once:    { any: "https://donate.stripe.com/6oEg27etsezgcNOdQR" },
  // No recurring links yet, so these still open an email rather than
  // charging a monthly donor once and calling it done.
  monthly: { any: "mailto:info@creartbox.nyc?subject=Donation%20to%20CreArtBox%20%28monthly%29" },
  annual:  { any: "mailto:info@creartbox.nyc?subject=Donation%20to%20CreArtBox%20%28annual%29" },
};
const DONATE_URL = DONATE_LINKS.once.any;

/* The link for what the donor picked, with the amount attached only when
   it is an email: a Stripe link already knows its own price. */
function donateLink(freq, amount) {
  const set = DONATE_LINKS[freq] || DONATE_LINKS.once;
  const base = set[amount] || set.any;
  if (base.indexOf("mailto:") !== 0) return base;
  const sep = base.indexOf("?") > -1 ? "&" : "?";
  return base + sep + "amount=" + amount + "&frequency=" + freq;
}

/* Dark mode is the only mode. Set the attribute once and forget. */
document.documentElement.setAttribute("data-theme", "dark");

document.addEventListener("DOMContentLoaded", function () {

  // Mobile menu
  const burger = document.querySelector(".nav-burger");
  const navInner = document.querySelector(".nav-strip-inner");
  if (burger && navInner) {
    const setMenu = (open) => {
      navInner.classList.toggle("open", open);
      burger.classList.toggle("open", open);
      burger.textContent = open ? "Close" : "Menu";
      burger.setAttribute("aria-label", open ? "Close menu" : "Menu");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("nav-locked", open);
    };
    burger.setAttribute("aria-expanded", "false");
    burger.addEventListener("click", () =>
      setMenu(!navInner.classList.contains("open")));

    // A link to the page you are already on, or to an anchor on it, does
    // not navigate, so the drawer would stay open over the page it just
    // took you to. Any link inside it closes it.
    navInner.addEventListener("click", (event) => {
      if (event.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navInner.classList.contains("open")) setMenu(false);
    });
  }

  // A chevron beside each top-level item that has a submenu, so the
  // drawer on a phone can reach the pages the dropdowns hold. Added
  // here rather than in the markup because the nav is on 141 pages.
  initMobileSubmenus();

  // Mobile per-page pill sub-nav (built from the active page's dropdown)
  initPagePills();

  // Ensemble member cards: open full bio in a modal on mobile
  initMemberCards();

  // Copy-bio buttons under each bio version
  initBioCopy();

  // Persistent audio dock (background play across pages)
  initAudioDock();

  // Discography: the sleeves are the page, a record opens under them
  initRecordGrid();

  // Wire ticket buttons: [data-event="..."] => Eventbrite URL
  document.querySelectorAll("[data-event]").forEach((el) => {
    const id = el.getAttribute("data-event");
    const url = EVENTBRITE[id] || EVENTBRITE_ORG;
    el.setAttribute("href", url);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener");
  });

  // Wire donate buttons
  document.querySelectorAll("[data-donate]").forEach((el) => {
    el.setAttribute("href", DONATE_URL);
  });

  // Classifieds (opportunities)
  document.querySelectorAll(".classified").forEach((c) => {
    const btn = c.querySelector("[data-toggle-classified]");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const isOpen = c.classList.toggle("open");
      btn.querySelector(".lbl").textContent = isOpen ? "Hide details" : "Read & apply";
      btn.querySelector(".ar").textContent = isOpen ? "↑" : "↓";
    });
  });

  // Donate calculator
  initDonate();

  // Concert filter tabs
  initBioSwitch();
  initConcertTabs();
  initRepertoireFilter();

  // Count the clicks that matter, if anything is listening
  initConversions();

  // A page that only exists because something was completed
  initDoneEvent();

  // The ticket-lottery popup, home page only, once a week at most
  initLotteryPopup();

  // Resident, Open Call winner, guest: one group at a time
  initComposerFilter();

  // The catalogue of past programmes, folded until asked for
  initProgramCards();

  // Transparent masthead → solid on scroll past hero
  initTransparentMasthead();

  // Bio version tabs
  initBioTabs();

  // Archive "View Program" modals
  initArchiveModals();

  // Archive cards: full-card click target
  initArchiveCardLinks();

  // Video modal (media page)
  initVideoModal();

  // "Show all photos" modal (archive subpages)
  initAllPhotosModal();

  // Mobile gallery counter (event-media carousel)
  initEventMediaCounter();

  // Composer roster cards open a bio modal
  initComposerRoster();
});

function initEventMediaCounter() {
  // Selector covers archive event carousels AND the Media-page Photographs grid
  const targets = [
    { gridSel: ".event-media .g-grid",  containerSel: ".event-media", itemSel: ".g-item" },
    { gridSel: ".photo-cat .photo-row", containerSel: ".photo-cat",   itemSel: ":scope > div" },
  ];
  targets.forEach((t) => attachCounter(t.gridSel, t.containerSel, t.itemSel));
}

function attachCounter(gridSel, containerSel, itemSel) {
  document.querySelectorAll(gridSel).forEach((grid) => {
    const items = grid.querySelectorAll(itemSel);
    if (items.length < 2) return;
    const section = grid.closest(containerSel);
    if (!section) return;
    // Need a positioned container for the absolute counter
    const cs = getComputedStyle(section);
    if (cs.position === "static") section.style.position = "relative";
    // Add counter pill
    const counter = document.createElement("div");
    counter.className = "g-counter";
    counter.textContent = "1 / " + items.length;
    section.appendChild(counter);
    // Update on scroll
    let raf = null;
    grid.addEventListener("scroll", () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const center = grid.scrollLeft + grid.clientWidth / 2;
        let active = 0;
        let bestDist = Infinity;
        items.forEach((it, i) => {
          const mid = it.offsetLeft + it.clientWidth / 2;
          const d = Math.abs(mid - center);
          if (d < bestDist) { bestDist = d; active = i; }
        });
        counter.textContent = (active + 1) + " / " + items.length;
      });
    }, { passive: true });
  });
}

function initPagePills() {
  // Build a horizontal pill sub-nav for the current page from its
  // dropdown submenu. Mobile-only (CSS hides it on desktop).
  const main = document.querySelector("main");
  if (!main) return;
  // Skip pages that already have their own functional sub-nav
  // (e.g. concerts.html filter tabs) — page-pills would duplicate them.
  if (main.querySelector("[data-concert-tab]")) return;
  // Find the nav-item whose top-level link is marked active.
  let activeItem = null;
  document.querySelectorAll(".nav-strip-inner .nav-item").forEach((item) => {
    const top = item.querySelector(":scope > a");
    if (top && top.classList.contains("active")) activeItem = item;
  });
  if (!activeItem) return;
  const links = activeItem.querySelectorAll(".submenu a");
  if (!links.length) return;

  const nav = document.createElement("nav");
  nav.className = "page-pills";
  const row = document.createElement("div");
  row.className = "page-pills-row";
  links.forEach((a) => {
    const pill = document.createElement("a");
    pill.href = a.getAttribute("href");
    pill.textContent = a.textContent.trim();
    if (a.target) { pill.target = a.target; pill.rel = a.rel || "noopener"; }
    row.appendChild(pill);
  });
  nav.appendChild(row);
  main.insertBefore(nav, main.firstChild);
}

function initMemberCards() {
  const articles = document.querySelectorAll("#ensemble article");
  if (!articles.length) return;

  // Build the modal once
  const modal = document.createElement("div");
  modal.className = "member-modal";
  modal.setAttribute("aria-hidden", "true");
  modal.setAttribute("role", "dialog");
  modal.innerHTML =
    '<div class="member-modal-bg" data-mm-close></div>' +
    '<div class="member-modal-content">' +
      '<button class="member-modal-close" data-mm-close aria-label="Close">×</button>' +
      '<div class="member-modal-body"></div>' +
    '</div>';
  document.body.appendChild(modal);
  const body = modal.querySelector(".member-modal-body");
  const mql = window.matchMedia("(max-width: 860px)");

  function close() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function open(article) {
    body.innerHTML = article.innerHTML;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const content = modal.querySelector(".member-modal-content");
    if (content) content.scrollTop = 0;
  }
  modal.querySelectorAll("[data-mm-close]").forEach((el) =>
    el.addEventListener("click", close)
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) close();
  });

  articles.forEach((art) => {
    // Promote the role label into an instrument chip on the photo
    const labelEl = art.querySelector(".label");
    const fig = art.querySelector("figure");
    if (labelEl && fig && !fig.querySelector(".member-instrument")) {
      const instrument = (labelEl.textContent.split("·")[0] || "").trim();
      if (instrument) {
        const chip = document.createElement("div");
        chip.className = "member-instrument";
        chip.textContent = instrument;
        fig.appendChild(chip);
      }
    }
    // Make the entire card a tap target on mobile (role=button for a11y)
    art.setAttribute("tabindex", "0");
    art.setAttribute("role", "button");
    const handler = (e) => {
      if (!mql.matches) return;
      if (e.target.closest("a, button")) return;
      e.preventDefault();
      open(art);
    };
    art.addEventListener("click", handler);
    art.addEventListener("keydown", (e) => {
      if (!mql.matches) return;
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("a, button")) return;
        e.preventDefault();
        open(art);
      }
    });
  });
}

function initBioCopy() {
  const buttons = document.querySelectorAll(".bio-copy");
  if (!buttons.length) return;
  buttons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.getAttribute("data-bio-copy");
      const version = document.querySelector(
        '[data-bio-version="' + key + '"]'
      );
      if (!version) return;
      // Pull plain text from the inner paragraphs, preserving paragraph breaks
      const paras = Array.from(version.querySelectorAll("p")).map((p) =>
        p.textContent.replace(/\s+/g, " ").trim()
      );
      const text = paras.join("\n\n");
      const label = btn.querySelector(".bc-label");
      const original = label ? label.textContent : "Copy bio";
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          ok = true;
        } else {
          // Fallback for older browsers / non-https
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          ok = document.execCommand("copy");
          document.body.removeChild(ta);
        }
      } catch (_) { ok = false; }
      btn.classList.add("copied");
      if (label) label.textContent = ok ? "Copied" : "Copy failed";
      setTimeout(() => {
        btn.classList.remove("copied");
        if (label) label.textContent = original;
      }, 2000);
    });
  });
}

function initAllPhotosModal() {
  const btn = document.getElementById("allphotos-btn");
  const modal = document.getElementById("allphotos-modal");
  if (!btn || !modal) return;
  function open() {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function close() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  btn.addEventListener("click", open);
  modal.querySelectorAll("[data-allphotos-close]").forEach((el) => {
    el.addEventListener("click", close);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) close();
  });
}

function initVideoModal() {
  let modal = document.getElementById("video-modal");
  // Concert pages carry video triggers but not the dialog, so build it
  // on demand rather than pasting the same markup into every page.
  if (!modal && document.querySelector(".video-trigger")) {
    modal = document.createElement("div");
    modal.className = "video-modal";
    modal.id = "video-modal";
    modal.setAttribute("aria-hidden", "true");
    modal.setAttribute("role", "dialog");
    modal.innerHTML =
      '<div class="video-modal-bg" data-video-close></div>' +
      '<div class="video-modal-content">' +
        '<button class="video-modal-close" data-video-close aria-label="Close">\u00d7</button>' +
        '<div class="video-modal-frame"></div>' +
        '<div class="video-modal-caption"></div>' +
      '</div>';
    document.body.appendChild(modal);
  }
  if (!modal) return;
  const frame = modal.querySelector(".video-modal-frame");
  const caption = modal.querySelector(".video-modal-caption");
  let hlsInstance = null;

  function loadHlsLib() {
    return new Promise((resolve) => {
      if (window.Hls) return resolve(window.Hls);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.13/dist/hls.min.js";
      // A hung request fires neither load nor error, and the viewer is
      // left looking at an empty dialog for ever. Give up after eight
      // seconds and let the browser try the stream itself.
      let settled = false;
      const done = (v) => { if (!settled) { settled = true; resolve(v); } };
      const timer = setTimeout(() => done(null), 8000);
      s.onload = () => { clearTimeout(timer); done(window.Hls); };
      s.onerror = () => { clearTimeout(timer); done(null); };
      document.head.appendChild(s);
    });
  }

  function ytFrame(id) {
    return '<iframe src="https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&rel=0" allow="autoplay; fullscreen; picture-in-picture; ' +
      'encrypted-media" allowfullscreen></iframe>';
  }

  // The host keeps a progressive MP4 beside the stream. A network that
  // blocks the script CDN, or a browser that will not take the stream,
  // can still play that file.
  function mp4For(url) {
    return /\/playlist\.m3u8(\?|$)/i.test(url)
      ? url.replace(/playlist\.m3u8/i, "play_720p.mp4")
      : "";
  }

  async function playHls(url, yt) {
    const video = document.createElement("video");
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    frame.innerHTML = "";
    frame.appendChild(video);

    // Nothing played is worse than something else played: fall through
    // the stream, the MP4, and the video on YouTube, in that order,
    // rather than leaving the viewer with a black dialog.
    let step = 0;
    function fallback() {
      step += 1;
      if (step > 2) return;
      if (hlsInstance) { hlsInstance.destroy(); hlsInstance = null; }
      const mp4 = mp4For(url);
      if (step === 1 && mp4) {
        video.src = mp4;
        video.load();
        const p = video.play();
        if (p && p.catch) p.catch(() => {});
        return;
      }
      if (yt) { frame.innerHTML = ytFrame(yt); return; }
      frame.innerHTML = '<p class="video-fail">This film could not be loaded here. ' +
        'Write to <a href="mailto:info@creartbox.nyc">info@creartbox.nyc</a> and ' +
        'we will send you a link.</p>';
    }
    video.addEventListener("error", fallback);

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url;
    } else {
      const Hls = await loadHlsLib();
      if (Hls && Hls.isSupported()) {
        hlsInstance = new Hls();
        hlsInstance.on(Hls.Events.ERROR, (e, data) => {
          if (data && data.fatal) fallback();
        });
        hlsInstance.loadSource(url);
        hlsInstance.attachMedia(video);
      } else {
        video.src = mp4For(url) || url;
      }
    }
  }

  function open(btn) {
    const src = btn.getAttribute("data-video-src");
    const yt = btn.getAttribute("data-video-yt");
    const title = btn.getAttribute("data-video-title") || "";

    if (src && /\.m3u8(\?|$)/i.test(src)) {
      playHls(src, yt);
    } else if (src && /\.(mp4|webm)(\?|$)/i.test(src)) {
      frame.innerHTML = '<video src="' + src + '" controls autoplay playsinline></video>';
    } else if (src) {
      frame.innerHTML = '<iframe src="' + src + '" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>';
    } else if (yt) {
      frame.innerHTML = ytFrame(yt);
    } else {
      return;
    }
    caption.textContent = title;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function close() {
    if (hlsInstance) { hlsInstance.destroy(); hlsInstance = null; }
    frame.innerHTML = "";
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  document.querySelectorAll(".video-trigger").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      open(btn);
    });
  });
  modal.querySelectorAll("[data-video-close]").forEach((el) => {
    el.addEventListener("click", close);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) close();
  });
}

function initArchiveCardLinks() {
  document.querySelectorAll(".eventpast").forEach((card) => {
    const link = card.querySelector(".explore a.button");
    const modalBtn = card.querySelector(".myBtn_multi");
    if (!link && !modalBtn) return;
    card.classList.add("eventpast-linked");
    card.style.cursor = "pointer";
    card.addEventListener("click", (e) => {
      // Let clicks on actual links, buttons, or inside a modal pass through
      if (e.target.closest("a, button, .modal")) return;
      if (link) {
        if (e.metaKey || e.ctrlKey || e.button === 1) {
          window.open(link.href, "_blank");
        } else {
          window.location.href = link.href;
        }
      } else if (modalBtn) {
        modalBtn.click();
      }
    });
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "link");
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (link) {
          window.location.href = link.href;
        } else if (modalBtn) {
          modalBtn.click();
        }
      }
    });
  });
}

function initArchiveModals() {
  const btns = document.querySelectorAll(".myBtn_multi");
  if (!btns.length) return;
  btns.forEach((btn) => {
    // The programme markup sits inside its archive card, and the card is
    // inside .calendarpast, which has a z-index and so opens a stacking
    // context. A fixed overlay cannot escape one: the modal was painting
    // under the neighbouring cards and under the masthead. Move it to the
    // body, as the other modals on the site already are, and its z-index
    // means what it says.
    const modal = btn.nextElementSibling && btn.nextElementSibling.classList.contains("modal")
      ? btn.nextElementSibling
      : btn.parentElement.querySelector(".modal");
    if (modal && modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (modal) {
        modal.style.display = "block";
        document.body.style.overflow = "hidden";
      }
    });
  });
  document.querySelectorAll(".close_multi").forEach((c) => {
    c.addEventListener("click", () => {
      const m = c.closest(".modal");
      if (m) m.style.display = "none";
      document.body.style.overflow = "";
    });
  });
  document.querySelectorAll(".modal").forEach((m) => {
    m.addEventListener("click", (e) => {
      if (e.target === m) {
        m.style.display = "none";
        document.body.style.overflow = "";
      }
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".modal").forEach((m) => {
      if (m.style.display === "block") {
        m.style.display = "none";
        document.body.style.overflow = "";
      }
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal").forEach((m) => (m.style.display = "none"));
      document.body.style.overflow = "";
    }
  });
}

function initBioTabs() {
  const tabs = document.querySelectorAll("[data-bio-tab]");
  if (!tabs.length) return;
  const versions = document.querySelectorAll("[data-bio-version]");
  const downloads = document.querySelectorAll("[data-bio-download]");

  /* Each tab says how long its own version is, counted off the page
     itself, so the figure cannot drift from the text it describes. */
  versions.forEach((v) => {
    const key = v.getAttribute("data-bio-version");
    const meta = document.querySelector('[data-bio-count="' + key + '"]');
    if (!meta) return;
    const text = [...v.querySelectorAll("p")]
      .map((p) => p.textContent.trim())
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    meta.textContent = text.length + " characters";
  });
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const v = tab.getAttribute("data-bio-tab");
      tabs.forEach((t) => t.classList.toggle("active", t === tab));
      versions.forEach((d) => { d.hidden = d.getAttribute("data-bio-version") !== v; });
      downloads.forEach((d) => { d.style.display = d.getAttribute("data-bio-download") === v ? "" : "none"; });
    });
  });
}

function initTransparentMasthead() {
  if (!document.body.classList.contains("hero-transparent")) return;
  const masthead = document.querySelector(".masthead");
  if (!masthead) return;

  /* The bar floats over the hero image with no background of its own, so
     it has to turn solid before anything scrolls underneath it. It used
     to do that at six tenths of the window height, which is a desktop
     measurement: there the heading sits low in a tall hero. On a phone
     the heading starts about a hundred pixels down, so it slid under a
     transparent bar after one flick of the thumb and the two sets of
     white letters lay on top of each other.

     So the trigger is the hero's own first line instead of a fraction of
     the window: the moment it reaches the bar, the bar fills in. The
     class only changes colours, never the bar's height, so there is
     nothing for this to oscillate against. */
  const hero = document.querySelector(".hero-fullbleed, .hero");
  const first = hero && hero.querySelector(".hero-tag, .hero-content h1, h1");

  const onScroll = () => {
    const solid = first
      ? first.getBoundingClientRect().top <= masthead.getBoundingClientRect().bottom
      : window.scrollY > Math.min(window.innerHeight * 0.6, 540);
    masthead.classList.toggle("scrolled", solid);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();
}

/* ----- Donate calculator --------------------------------------------- */
function initDonate() {
  const form = document.querySelector("[data-donate-form]");
  if (!form) return;
  let amount = 250;
  let freq = "once";
  let custom = "";
  const activeAmt = form.querySelector("[data-amt] button.active");
  if (activeAmt) amount = Number(activeAmt.getAttribute("data-val")) || amount;

  const freqBtns = form.querySelectorAll("[data-freq] button");
  const amtBtns = form.querySelectorAll("[data-amt] button");
  const customInput = form.querySelector("[data-custom]");
  const submit = form.querySelector("[data-submit]");
  const rows = document.querySelectorAll("[data-impact-row]");

  function update() {
    const final = Number(custom) || amount || 0;
    submit.querySelector(".lbl").textContent =
      "Give $" + final + (freq !== "once" ? " / " + (freq === "monthly" ? "month" : "year") : "");
    rows.forEach((r) => {
      const min = Number(r.getAttribute("data-impact-min"));
      const active = final >= min;
      r.classList.toggle("inactive", !active);
      const c = r.querySelector(".check");
      if (c) {
        c.classList.toggle("on", active);
        c.textContent = active ? "✓" : "○";
      }
    });
    submit.setAttribute("href", donateLink(freq, final));
  }

  freqBtns.forEach((b) => {
    b.addEventListener("click", () => {
      freq = b.getAttribute("data-val");
      freqBtns.forEach((x) => x.classList.toggle("active", x === b));
      update();
    });
  });
  amtBtns.forEach((b) => {
    b.addEventListener("click", () => {
      amount = Number(b.getAttribute("data-val"));
      custom = "";
      if (customInput) customInput.value = "";
      amtBtns.forEach((x) => x.classList.toggle("active", x === b));
      update();
    });
  });
  if (customInput) {
    customInput.addEventListener("input", (e) => {
      custom = e.target.value;
      amtBtns.forEach((x) => x.classList.remove("active"));
      update();
    });
  }
  update();
}

/* ----- Artist biography: short, medium or full ----------------------
   The three versions are all in the page; the switch only decides which
   one is on screen, so choosing a length never waits on the network. */
function initBioSwitch() {
  const set = document.querySelector("[data-bio-set]");
  const picks = document.querySelectorAll("[data-bio-pick]");
  if (!set || !picks.length) return;
  picks.forEach((btn) => {
    btn.addEventListener("click", () => {
      const want = btn.getAttribute("data-bio-pick");
      set.querySelectorAll("[data-bio]").forEach((v) => {
        v.hidden = v.getAttribute("data-bio") !== want;
      });
      picks.forEach((b) => {
        b.setAttribute("aria-pressed", String(b === btn));
      });
    });
  });
}

/* ----- Concert filter tabs ------------------------------------------- */
function initConcertTabs() {
  const tabs = document.querySelectorAll("[data-concert-tab]");
  const rows = document.querySelectorAll("[data-concert-series]");
  if (!tabs.length) return;
  const dividers = document.querySelectorAll("[data-season-divider]");

  // A season divider only makes sense while at least one concert still
  // sits under it, so hide any whose whole block got filtered out.
  function syncDividers() {
    dividers.forEach((d) => {
      let any = false;
      let el = d.nextElementSibling;
      while (el && !el.hasAttribute("data-season-divider")) {
        if (el.hasAttribute("data-concert-series") && el.style.display !== "none") {
          any = true;
          break;
        }
        el = el.nextElementSibling;
      }
      d.style.display = any ? "" : "none";
    });
  }

  tabs.forEach((t) => {
    t.addEventListener("click", () => {
      const v = t.getAttribute("data-concert-tab");
      tabs.forEach((x) => x.classList.toggle("active", x === t));
      let shown = 0;
      rows.forEach((r) => {
        const series = r.getAttribute("data-concert-series");
        const show = v === "all" || series === v;
        r.style.display = show ? "" : "none";
        if (show) shown++;
      });
      syncDividers();
      const count = document.querySelector("[data-concert-count]");
      if (count) count.textContent = "Showing " + shown + " of " + rows.length + " concerts";
    });
  });
}

/* ============================================================
   PERSISTENT AUDIO DOCK
   - Track list (#featured-tracks) on the media page selects + plays
   - A single <audio> element lives on every page (created on demand)
   - Playlist + index + currentTime persist across navigation via
     sessionStorage (currentTime) + localStorage (queue + playing state)
   ============================================================ */
const AUDIO_KEY = "cb-audio-v1";
function readAudioState() {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}
function writeAudioState(s) {
  try { localStorage.setItem(AUDIO_KEY, JSON.stringify(s)); } catch (_) {}
}
function fmtTime(t) {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return m + ":" + (s < 10 ? "0" : "") + s;
}

function initAudioDock() {
  const dock = document.getElementById("audio-dock");
  if (!dock) return;

  // Build the single <audio> tag and reuse it
  let audio = document.getElementById("cb-audio-el");
  if (!audio) {
    audio = document.createElement("audio");
    audio.id = "cb-audio-el";
    audio.preload = "metadata";
    document.body.appendChild(audio);
  }

  // Hydrate queue: prefer the page's track list, else fall back to saved state
  const tracksUI = Array.from(document.querySelectorAll("#featured-tracks .track"));
  let queue = tracksUI.map((li) => ({
    src: li.getAttribute("data-track-src"),
    composer: li.getAttribute("data-track-composer") || "",
    title: li.getAttribute("data-track-title") || "",
    note: li.getAttribute("data-track-note") || "",
  }));
  let saved = readAudioState();
  if (!queue.length && saved && saved.queue) queue = saved.queue;

  let idx = (saved && Number.isInteger(saved.idx)) ? saved.idx : -1;
  // currentTime resumes within the same browser session
  const resumeT = parseFloat(sessionStorage.getItem("cb-audio-t") || "0") || 0;
  let wasPlaying = !!(saved && saved.playing);

  const elComposer = dock.querySelector("[data-ad-composer]");
  const elTitle = dock.querySelector("[data-ad-title]");
  const elFill = dock.querySelector("[data-ad-fill]");
  const elCur = dock.querySelector("[data-ad-t-cur]");
  const elDur = dock.querySelector("[data-ad-t-dur]");
  const btnPlay = dock.querySelector("[data-ad-play]");
  const btnPrev = dock.querySelector("[data-ad-prev]");
  const btnNext = dock.querySelector("[data-ad-next]");
  const btnClose = dock.querySelector("[data-ad-close]");
  const bar = dock.querySelector("[data-ad-progress] .ad-bar");

  function showDock() {
    dock.hidden = false;
    document.body.classList.add("has-audio-dock");
  }
  function hideDock() {
    dock.hidden = true;
    document.body.classList.remove("has-audio-dock");
  }
  function reflectListUI() {
    tracksUI.forEach((li, i) => li.classList.toggle("playing", i === idx && !audio.paused));
  }
  /* How much of the file has arrived, 0 to 1.
     The discography streams the uncompressed masters, and one of those
     is 350 MB, so between the click and the first note there is a wait
     that has to be visible or the page looks dead. */
  function bufferedPct() {
    try {
      if (!audio.buffered || !audio.buffered.length) return 0;
      if (!isFinite(audio.duration) || !audio.duration) return 0;
      return Math.min(1, audio.buffered.end(audio.buffered.length - 1) / audio.duration);
    } catch (_) { return 0; }
  }
  function showLoading(on) {
    dock.classList.toggle("is-loading", !!on);
    if (on) {
      elCur.textContent = "loading";
      elDur.textContent = Math.round(bufferedPct() * 100) + "%";
    }
  }

  function load(i, autoplay) {
    if (i < 0 || i >= queue.length) return;
    idx = i;
    const t = queue[i];
    if (audio.src !== t.src) {
      audio.src = t.src;
      elFill.style.width = "0%";
      showLoading(true);
    }
    elComposer.textContent = t.composer || "—";
    elTitle.textContent = (t.title || "") + (t.note ? " · " + t.note : "");
    showDock();
    persist();
    if (autoplay) audio.play().catch(() => {});
  }
  function togglePlay() {
    if (idx < 0 && queue.length) { load(0, true); return; }
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  }
  function next() {
    if (idx + 1 < queue.length) load(idx + 1, true);
  }
  function prev() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (idx > 0) load(idx - 1, true);
  }
  function persist() {
    writeAudioState({ queue, idx, playing: !audio.paused });
  }

  // Wire up the page track list (clicks)
  tracksUI.forEach((li, i) => {
    li.addEventListener("click", (e) => {
      e.preventDefault();
      // If clicking the same track that's playing, toggle
      if (i === idx) togglePlay();
      else load(i, true);
    });
    // Also stop propagation on the inner button (kept for a11y)
    const inner = li.querySelector(".track-play");
    if (inner) inner.addEventListener("click", (e) => { e.stopPropagation(); li.click(); });
  });

  // Dock controls
  btnPlay.addEventListener("click", togglePlay);
  btnNext.addEventListener("click", next);
  btnPrev.addEventListener("click", prev);
  btnClose.addEventListener("click", () => {
    audio.pause();
    audio.removeAttribute("src");
    sessionStorage.removeItem("cb-audio-t");
    localStorage.removeItem(AUDIO_KEY);
    hideDock();
  });

  // Progress bar scrubbing
  bar.addEventListener("click", (e) => {
    const r = bar.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    if (isFinite(audio.duration)) audio.currentTime = pct * audio.duration;
  });

  audio.addEventListener("timeupdate", () => {
    if (isFinite(audio.duration) && audio.duration > 0) {
      elFill.style.width = (audio.currentTime / audio.duration * 100) + "%";
    }
    elCur.textContent = fmtTime(audio.currentTime);
    sessionStorage.setItem("cb-audio-t", String(audio.currentTime));
  });
  audio.addEventListener("loadedmetadata", () => {
    if (!dock.classList.contains("is-loading")) elDur.textContent = fmtTime(audio.duration);
  });
  audio.addEventListener("progress", () => {
    if (!dock.classList.contains("is-loading")) return;
    const pct = bufferedPct();
    elDur.textContent = Math.round(pct * 100) + "%";
    elFill.style.width = (pct * 100) + "%";
  });
  audio.addEventListener("waiting", () => { showLoading(true); });
  ["canplay", "playing"].forEach((ev) => audio.addEventListener(ev, () => {
    showLoading(false);
    elFill.style.width = "0%";
    elDur.textContent = fmtTime(audio.duration);
  }));
  audio.addEventListener("play", () => { dock.classList.add("playing"); reflectListUI(); persist(); });
  audio.addEventListener("pause", () => { dock.classList.remove("playing"); reflectListUI(); persist(); });
  audio.addEventListener("ended", () => { next(); });

  // A file that is not there used to do nothing at all: the button was
  // pressed, play() rejected, and the dock sat silent with a title on
  // it, which reads as a broken site. Say so instead.
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src")) return;
    elTitle.textContent = "This browser will not play this file";
    elCur.textContent = "0:00";
    elDur.textContent = "0:00";
    elFill.style.width = "0%";
    dock.classList.remove("playing");
    showLoading(false);
    dock.classList.add("has-error");
    if (idx >= 0 && tracksUI[idx]) tracksUI[idx].classList.add("failed");
  });
  audio.addEventListener("loadstart", () => { dock.classList.remove("has-error"); });

  // Hydrate UI from saved state on load
  if (queue.length && idx >= 0 && idx < queue.length) {
    load(idx, false);
    if (resumeT > 0) audio.currentTime = resumeT;
    if (wasPlaying) {
      // Show an in-dock "Resuming your audio…" loading state, then
      // morph into the normal player view once playback resumes.
      const overlay = document.createElement("div");
      overlay.className = "ad-resuming-overlay";
      overlay.innerHTML =
        '<span class="ad-resuming-label">Resuming your audio</span>' +
        '<span class="ad-resuming-dots"><i></i><i></i><i></i></span>' +
        '<span class="ad-resuming-bar"><i></i></span>';
      dock.appendChild(overlay);
      dock.classList.add("ad-is-resuming");

      let cleared = false;
      const clear = () => {
        if (cleared) return;
        cleared = true;
        dock.classList.remove("ad-is-resuming");
        overlay.classList.add("ad-resuming-out");
        setTimeout(() => overlay.remove(), 320);
      };
      // Clear when audio is actually rolling — or after a safety timeout.
      audio.addEventListener("playing", clear, { once: true });
      setTimeout(clear, 2400);

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.catch(() => {
          // Autoplay blocked — turn the loader into a hint
          overlay.querySelector(".ad-resuming-label").textContent = "Tap play to resume";
          overlay.querySelector(".ad-resuming-bar").style.display = "none";
          overlay.querySelector(".ad-resuming-dots").style.display = "none";
        });
      }
    }
  }
}

/* === Composer roster: tap a name to open a bio modal ================= */
const COMPOSERS = {
  "Brittney Benton": {
    photo: "assets/img/composers/brittney-benton.jpg",
    website: "https://brittneybentonmusic.wixsite.com/composer",
    base: "Las Vegas, NV",
    bio: "Driven by storytelling and imagery, Brittney Benton's music takes listeners through a lush melodic and harmonic soundscape filled with personality. She holds a Bachelor's degree in Music Composition with a Minor in Music Technology from the University of Nevada, Las Vegas. Her works have been performed by the Bellevue Chamber Chorus, ZOFO, the Beo String Quartet, the Lowell Chamber Orchestra, and the Armenian State Symphony Orchestra."
  },
  "Alex Burtzos": {
    photo: "assets/img/composers/alex-burtzos.jpg",
    website: "https://alexburtzosmusic.com",
    base: "New York City / Orlando",
    bio: "Alex Burtzos is an American composer, conductor, and educator based in New York City and Orlando whose music has been performed across four continents by leading contemporary soloists and ensembles. He is the founder and artistic director of ICEBERG New Music, a NYC composer collective established in 2016, and serves as Associate Professor and Endowed Chair of Composition at the University of Central Florida."
  },
  "Oliver Caplan": {
    photo: "assets/img/composers/oliver-caplan.jpg",
    website: "https://www.olivercaplan.com/",
    base: "Medford, Massachusetts",
    bio: "Oliver Caplan is an award-winning American composer who offers a voice of hope in an uncertain world. Inspired by the resiliency of the human spirit and the beauty of the natural world, his music celebrates stories of social justice, conservation, and community."
  },
  "Luke Carlson": {
    photo: "assets/img/composers/luke-carlson.jpg",
    website: "https://www.lukecarlsonmusic.com/",
    base: "Branson, Missouri",
    bio: "Luke Carlson (b. 1983) is an American composer and conductor whose music has been praised by the New York Times as \"personal and strong,\" by the Philadelphia Inquirer as \"magical\" and \"otherworldly,\" and by the Washington Classical Review for its \"fascinating timbres.\" He serves as Associate Professor of Music at the College of the Ozarks."
  },
  "Devin Cholodenko": {
    photo: "assets/img/composers/devin-cholodenko.jpg",
    website: "https://www.devincholodenko.com/",
    base: "Miami, Florida",
    bio: "Devin Cholodenko is a composer of eclectic taste and signature style whose work centers on introspection and inner emotional experience, drawing inspiration from time, memory, nature, classical mythology, and identity. His music has been performed by ensembles including the JACK Quartet, HUB New Music, and Momenta Quartet."
  },
  "Gilad Cohen": {
    photo: "assets/img/composers/gilad-cohen.jpg",
    website: "https://giladcohen.com/",
    base: "New Jersey",
    bio: "Gilad Cohen (b. 1980) is a composer, performer, and theorist whose work spans concert music, rock, and theater. His compositions draw on a wide range of influences, blending rock rhythms, impressionism, klezmer, and Arabic musical traditions. He holds a Ph.D. in Composition from Princeton University and serves as Associate Professor of Music at Ramapo College of New Jersey."
  },
  "Yurui (Rain) Hou": {
    photo: "assets/img/composers/yurui-rain-hou.jpg",
    website: null,
    base: "New York City",
    bio: "Yurui \"Rain\" Hou is a composer and fiction writer based in New York City, currently a student at Columbia University majoring in creative writing and minoring in music, while also studying composition with Melinda Wagner at The Juilliard School. Her works have been recognized as a finalist of the ASCAP Foundation Morton Gould Young Composer Competition and first-place winner of the Belvedere Chamber Music Festival 2024 Composition Contest."
  },
  "Eric Moe": {
    photo: "assets/img/composers/eric-moe.jpg",
    website: "https://www.ericmoe.net/",
    base: "Pittsburgh, Pennsylvania",
    bio: "Eric Moe is the Andrew W. Mellon Professor of Composition and codirector of Music on the Edge at the University of Pittsburgh. A composer and pianist whose work the New York Times has praised for its \"winning exuberance,\" he writes acoustic and electroacoustic music that often incorporates theatrical elements such as video, text, and staging."
  },
  "Paul Novak": {
    photo: "assets/img/composers/paul-novak.jpg",
    website: "https://paulnovakmusic.com",
    base: "Chicago",
    bio: "Paul Novak is a Chicago-based composer and flutist whose \"spellbinding\" (Washington Post) music immerses listeners in shimmering, subtly crafted worlds of color, motion, light, and magic. His recent projects engage with dreams and memory, queer identity, climate change and the natural world, and psychosomatic illness."
  },
  "Zygmund de Somogyi": {
    photo: "assets/img/composers/zygmund-de-somogyi.jpg",
    website: "https://www.zdscomposer.co.uk/",
    base: "London, UK",
    bio: "Zygmund de Somogyi is a British-Filipino composer and interdisciplinary artist whose work draws on punk rock influences and DIY ethics. They compose across contemporary classical, opera, theatre, film, and electronic music, exploring themes of online folklore, collaborative worldbuilding, queer identity, and metamodern aesthetics."
  },
  "Eli Tausen á Lava": {
    photo: "assets/img/composers/eli-tausen-a-lava.jpg",
    website: "https://elitausenalava.com/",
    base: "Tórshavn, Faroe Islands",
    bio: "Eli Tausen á Lava is a Faroese composer, producer, pianist, and electronic musician, and a Nordic Council Music Prize nominee. Classically trained at the Malmö Academy of Music with a Master's from NYU, he has collaborated with the BBC Scottish Symphony Orchestra, George Enescu Philharmonic, and Helsingborg Symphony Orchestra."
  },
  "Sam Wu": {
    photo: "assets/img/composers/sam-wu.jpg",
    website: "https://samwumusic.com",
    base: "Melbourne, Australia",
    bio: "Sam Wu is a composer whose works feature delicate colours, wisps of sound and sylvan textures, often exploring themes such as architecture, climate science, and the search for habitable exoplanets. He has received accolades including an ASCAP Morton Gould Young Composer Award and Harvard's Robert Levin Prize. His collaborations span five continents, including work with major orchestras and Carnegie Hall."
  },
  "Hannah Selin": {
    photo: "assets/img/composers/hannah-selin.jpg",
    website: "https://hannahselin.com/",
    base: "New York, NY",
    bio: "Composer, violist and vocalist Hannah Selin juxtaposes acoustic instruments with electronics and field recordings to create striking and vibrant sound-spaces. She is a co-founder of the band GADADU and a founding member of Violalia Duo and Xanthoria Quartet. Hannah holds a PhD in composition from Temple University."
  },
  "Andrea Casarrubios": {
    photo: "assets/img/composers/andrea-casarrubios.jpg",
    website: "https://www.andreacasarrubios.com/",
    base: "New York, NY",
    bio: "Grammy-nominated Spanish cellist and composer Andrea Casarrubios has performed as a soloist and chamber musician across Europe, Asia, Africa, and the Americas. Her compositions have been programmed by major orchestras including the Chicago Symphony Orchestra and Philadelphia Orchestra, with her acclaimed piece SEVEN receiving its Carnegie Hall premiere in 2021. She earned her Doctoral degree in New York, where she studied composition with John Corigliano."
  },
  "Michael Grebla": {
    photo: "assets/img/composers/michael-grebla.jpg",
    website: "https://www.michaelgrebla.com/",
    base: "New York, NY",
    bio: "Michael Grebla is an international award-winning emerging composer from Western Australia based in New York City. With a deep conviction for the role music plays as a unifying mechanism in society, his recent works deal with ideas of journey, displacement, transience, and spirituality. He completed his Master of Music in Composition at the New England Conservatory in 2018 in the studio of Dr. Kati Agocs."
  },
  "Samantha Leigh Sacks": {
    photo: "assets/img/composers/samantha-leigh-sacks.jpg",
    website: "https://www.samanthasack.com/",
    base: "Kansas City, MO",
    bio: "Samantha Sack is a composer and cellist for film and concert. She studied composition at Missouri State University and earned a Master of Arts in Scoring for Film and Visual Media from Dublin Institute of Technology. She creates original music for musicians worldwide and collaborates with international filmmakers."
  },
  "Nathan Schram": {
    photo: "assets/img/composers/nathan-schram.jpg",
    website: "https://www.nathanschramnoise.com/",
    base: "Brooklyn, New York",
    bio: "Nathan Schram is a Grammy Award-winning composer and violist of the Attacca Quartet, described by The New York Times as an \"elegant soloist\" with a \"devotional\" sound. He has collaborated with artists including Björk, James Blake, and Billie Eilish. He is also founder of Musicambia, which develops music education programs in correctional facilities across the United States."
  },
  "JP Jofre": {
    photo: "assets/img/composers/jp-jofre.jpg",
    website: "https://www.jpjofre.com/",
    base: "San Juan, Argentina",
    bio: "JP Jofre is a Grammy-nominated composer and bandoneon player native to San Juan, Argentina. His compositions have been recorded by ensembles including the London Symphony Orchestra and Orpheus Chamber Orchestra. He has performed at major venues worldwide, from Carnegie Hall to Beijing National Theatre, and has lectured at institutions including The Juilliard School."
  },
  "Marcos Fernández": {
    photo: "assets/img/composers/marcos-fernandez.jpg",
    website: null,  // the old /pages/ address, which 404s; no current site known,
    base: "Barcelona, Spain",
    bio: "Marcos Fernández is a Barcelona-born composer based between Madrid, Barcelona, and London. He creates original music for audio-visual projects across dressage, theatre, dance, opera, and multidisciplinary productions. With degrees from ESMUC, Royal Conservatoire of Scotland, and Royal College of Music, he has won over twenty European awards."
  },
  "Sebastian Currier": {
    photo: "assets/img/composers/sebastian-currier.jpg",
    website: "https://www.sebastiancurrier.com/",
    base: "United States",
    bio: "Sebastian Currier (b. 1959) is an American composer specializing in chamber and orchestral music. He was a music professor at Columbia University from 1999 to 2007 and has received prestigious awards including the 2007 Grawemeyer Award for Music Composition. He was raised in Providence, Rhode Island."
  },
  "Todd Reynolds": {
    photo: "assets/img/composers/todd-reynolds.jpg",
    website: "https://www.toddreynolds.com/",
    base: "North Adams, Massachusetts",
    bio: "Todd Reynolds is a violinist, composer, and educator known as a founding figure in the hybrid-musician movement. He performs \"present music\" that blends classical violin with digital technology, improvisation, and multiple genres. He founded the amplified string quartet ETHEL and teaches at Manhattan School of Music."
  },
  "Joshua Penman": {
    photo: "assets/img/composers/joshua-penman.jpg",
    website: "https://smoke-clam.squarespace.com/",
    base: "Los Angeles",
    bio: "Joshua Penman writes and produces music at the intersection of concert music, ambient music, world music, and experimental pop. He has received commissions from the Albany Symphony, New York Youth Symphony, and Bang on a Can, and his work spans concert halls, Indian classical vocal training, and electronic production."
  },
  "Wei Dai": {
    photo: "assets/img/composers/wei-dai.jpg",
    website: "https://www.daiweimusic.com/",
    base: null,
    bio: "Dai Wei is a Chinese-born composer, vocalist, and multimedia artist whose work spans contemporary music, electro-acoustic sound, visual art, and performance. She merges pop, folk, electronic, and art music to challenge conventional labels and amplify underrepresented voices, drawing from eastern philosophy and aesthetics."
  },
  "Philip Lasser": {
    photo: "assets/img/composers/philip-lasser.jpg",
    website: "https://www.philiplasser.com/",
    base: "New York",
    bio: "Philip Lasser is a Franco-American composer whose works blend French Impressionist sonorities with the dynamic rhythms of American music. His compositions have been performed worldwide by renowned soloists and orchestras including Midori, Simone Dinnerstein, and the Atlanta Symphony. He has been a faculty member at The Juilliard School since 1994 and directs the EAMA-Nadia Boulanger Institute in Paris."
  },
  "Evan O. Adams": {
    photo: "assets/img/composers/evan-o-adams.jpg",
    website: "https://www.evanoadams.com/",
    base: "New York",
    bio: "Evan O. Adams (b. 1996) is a composer and guitarist who creates rhythmically intricate and playfully unconventional music blending progressive rock and jazz-fusion influences. His compositions have been performed by ensembles including JACK Quartet, Quince Ensemble, and loadbang, and he serves as Artistic Director of the interdisciplinary collective Eclective."
  },
  "Bryan Wysocki": {
    photo: "assets/img/composers/bryan-wysocki.jpg",
    website: "https://commontonearts.org/biographies/bryan-michael-wysocki",
    base: "Atlanta, Georgia",
    bio: "Brian (Bryan) Michael Wysocki is a Maryland-born, Atlanta-based composer and percussionist interested in exploring the blurry relationships between time, memory, and perception in the music of today. He often uses non-traditional elements such as spoken word, guided improvisation, and interactive electronics, and is a doctoral student in composition at the University of Georgia."
  },
  "Annamaria Kowalsky": {
    photo: "assets/img/composers/annamaria-kowalsky.jpg",
    website: "https://www.annamariakowalsky.com/",
    base: "Vienna, Austria",
    bio: "Annamaria Kowalsky is a Croatian-Austrian composer, musician, and multidisciplinary artist born in 1991. She studied viola at Vienna's University of Music and Performing Arts, and since 2018 has been composing works that explore the connection between music and image. Her practice spans composition, visual art, ceramics, and olfactory installations, with pieces recorded at Abbey Road Studios."
  },
  "Celeste Oram": {
    photo: "assets/img/composers/celeste-oram.jpg",
    website: "https://celesteoram.com/",
    base: "New York City (from Aotearoa New Zealand)",
    bio: "Celeste Oram is a composer and musician from Aotearoa New Zealand now based in New York City. Her works are scenarios in which music-making is the catalyst for exploring sonic and social histories and micro-cultures. She holds a PhD in music composition from UC San Diego and has received the 2024 Christoph Delz Composition Prize."
  },
  "Cullyn Murphy": {
    photo: "assets/img/composers/cullyn-murphy.jpg",
    website: "https://www.cullynmurphy.com/",
    base: "Beloit, Wisconsin",
    bio: "Cullyn D. Murphy is an American composer, conductor, vocalist, and educator who creates music engaging multiple sensory components beyond sound. His compositions employ unconventional notation and co-composition rooted in communal music-making, often accompanied by extramusical objects such as video game program notes and augmented reality filters. He is currently a Visiting Assistant Professor of Music at Beloit College."
  }
};

function initComposerRoster() {
  const roots = document.querySelectorAll(
    ".roster-list li, .season-names span, .comp-card");
  if (!roots.length) return;

  // Build the modal once per page
  let modal = document.querySelector(".composer-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.className = "composer-modal";
    modal.setAttribute("aria-hidden", "true");
    modal.setAttribute("role", "dialog");
    modal.innerHTML =
      '<div class="composer-modal-bg" data-cm-close></div>' +
      '<div class="composer-modal-content">' +
        '<button class="composer-modal-close" data-cm-close aria-label="Close">×</button>' +
        '<div class="composer-modal-body"></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.querySelectorAll("[data-cm-close]").forEach((el) =>
      el.addEventListener("click", close)
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) close();
    });
  }
  const body = modal.querySelector(".composer-modal-body");

  function close() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function open(name, data) {
    const photoHtml = data.photo
      ? '<div class="cm-photo"><img src="' + data.photo + '" alt="' + name + '" loading="lazy"></div>'
      : '';
    const baseHtml = data.base
      ? '<div class="cm-meta">' + data.base + '</div>'
      : '';
    const websiteHtml = data.website
      ? '<a class="cm-link" href="' + data.website + '" target="_blank" rel="noopener">Visit website <span class="ar">→</span></a>'
      : '';
    body.innerHTML =
      photoHtml +
      '<div class="cm-text">' +
        '<h3 class="cm-name">' + name + '</h3>' +
        baseHtml +
        '<p class="cm-bio">' + data.bio + '</p>' +
        websiteHtml +
      '</div>';
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    const content = modal.querySelector(".composer-modal-content");
    if (content) content.scrollTop = 0;
  }

  roots.forEach((el) => {
    // Use the name span inside .roster-list li, or the span text directly
    const nameEl = el.querySelector(".rl-name") || el;
    const name = (nameEl.textContent || "").trim();
    const data = COMPOSERS[name];
    if (!data) return;

    el.classList.add("has-composer-bio");
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");

    // Inject the thumbnail and the composer's base into the roster row.
    // Both come from this table, which is also what fills the modal, so
    // the row and the biography cannot end up saying different things.
    // a card with no portrait gets its initials, so the grid stays straight
    if (el.matches(".comp-card") && !data.photo && !el.hasAttribute("data-initials")) {
      el.classList.add("no-photo");
      el.setAttribute("data-initials",
        name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase());
    }
    if (el.matches(".roster-list li, .comp-card") && data.photo && !el.querySelector(".rl-thumb")) {
      const thumb = document.createElement("span");
      thumb.className = "rl-thumb";
      thumb.innerHTML = '<img src="' + data.photo + '" alt="" loading="lazy">';
      el.prepend(thumb);
    }
    // the card is the face, the name, the season and the work. Where
    // somebody lives is in their biography, not on the tile.
    if (el.matches(".roster-list li") && data.base && !el.querySelector(".rl-base")) {
      const base = document.createElement("span");
      base.className = "rl-base";
      base.textContent = data.base;
      el.appendChild(base);
    }

    const onActivate = (e) => {
      e.preventDefault();
      open(name, data);
    };
    el.addEventListener("click", onActivate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") onActivate(e);
    });
  });
}

/* The repertoire list filters as you type. Every work carries its
   composer and title, folded to plain lowercase letters, so "dvorak"
   finds Dvořák and "quintet" finds all of them. */
function initRepertoireFilter() {
  const input = document.querySelector("[data-rep-search]");
  const list = document.querySelector("[data-rep-list]");
  if (!input || !list) return;
  const count = document.querySelector("[data-rep-count]");
  const empty = document.querySelector("[data-rep-empty]");
  const groups = [...list.querySelectorAll(".rep-group")].map((group) => ({
    el: group,
    works: [...group.querySelectorAll(".rep-work")],
  }));
  const total = groups.reduce((n, g) => n + g.works.length, 0);

  function fold(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  }

  function run() {
    const terms = fold(input.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    groups.forEach((group) => {
      let here = 0;
      group.works.forEach((work) => {
        const hay = work.getAttribute("data-rep") || "";
        const hit = terms.every((t) => hay.indexOf(t) > -1);
        work.hidden = !hit;
        if (hit) here += 1;
      });
      group.el.hidden = here === 0;
      shown += here;
    });
    if (count) {
      count.textContent = shown === total
        ? total + " works"
        : shown + " of " + total + " works";
    }
    if (empty) empty.hidden = shown !== 0;
  }

  input.addEventListener("input", run);
  input.addEventListener("search", run);
  run();
}

/* Buying a ticket and sending a score both happen somewhere else: on
   Eventbrite, on Tally. The site cannot see either of them, and a click
   on the button is not a sale. What it can do is count the clicks, so
   that the number of people who leave for the checkout is known and can
   be compared with what the seller reports.

   Nothing is loaded here. The handler hands the click to whatever
   analytics the site is given later - gtag, Plausible, a dataLayer -
   and does nothing at all while there is none. Buttons opt in with
   data-cb-track="tickets" (or "apply", or "calendar") and any number of
   data-cb-* attributes beside it, which travel with the event. */
function initConversions() {
  document.addEventListener("click", function (event) {
    const link = event.target.closest && event.target.closest("[data-cb-track]");
    if (!link) return;
    const name = link.getAttribute("data-cb-track");
    const props = { href: link.getAttribute("href") || "", page: location.pathname };
    for (const attr of link.attributes) {
      if (attr.name.startsWith("data-cb-") && attr.name !== "data-cb-track") {
        props[attr.name.slice(8)] = attr.value;
      }
    }
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, props);
      }
      if (typeof window.plausible === "function") {
        window.plausible(name, { props: props });
      }
      if (window.dataLayer && typeof window.dataLayer.push === "function") {
        window.dataLayer.push(Object.assign({ event: "cb_" + name }, props));
      }
    } catch (err) {
      /* analytics must never stand between a visitor and the checkout */
    }
  }, true);
}

/* The drawer on a phone used to show nine links and hide thirty-two:
   Composer roster, Photographs, CreArt Magazine and both calls for
   scores were in the markup and unreachable, because the dropdowns
   only open on hover. Each item that has one gets a chevron next to
   it. The chevron toggles; the link beside it still navigates, so
   nothing that worked before changes. Desktop is untouched: the
   button is only visible inside the mobile drawer. */
function initMobileSubmenus() {
  const items = document.querySelectorAll(".nav-strip-inner .nav-item");
  items.forEach((item) => {
    const submenu = item.querySelector(":scope > .submenu");
    const link = item.querySelector(":scope > a");
    if (!submenu || item.querySelector(":scope > .nav-more")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "nav-more";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute(
      "aria-label",
      "More under " + ((link && link.textContent.trim()) || "this section")
    );
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const open = item.classList.toggle("sub-open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
      items.forEach((other) => {
        if (other === item) return;
        other.classList.remove("sub-open");
        const b = other.querySelector(":scope > .nav-more");
        if (b) b.setAttribute("aria-expanded", "false");
      });
    });
    item.insertBefore(button, submenu);
  });

  // the section you are on is the one you are most likely to want open
  const active = document.querySelector(".nav-strip-inner .nav-item > a.active");
  if (active && active.parentElement.querySelector(":scope > .submenu")) {
    active.parentElement.classList.add("sub-open");
    const b = active.parentElement.querySelector(":scope > .nav-more");
    if (b) b.setAttribute("aria-expanded", "true");
  }
}

/* The catalogue of past programmes. A card is folded down to its
   number, its name, its forces, the composers on it and how long it
   runs; the button opens the programme itself. The class that does the
   folding is added here, so a browser running no JavaScript gets every
   card open and no button, rather than a programme it cannot reach. */
function initProgramCards() {
  document.querySelectorAll(".past-prog").forEach((card) => {
    const button = card.querySelector(":scope > .pp-more");
    if (!button) return;
    card.classList.add("pp-foldable");
    button.addEventListener("click", () => {
      const open = card.classList.toggle("is-open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
      button.textContent = open ? "Hide programme" : "Full programme";
    });
  });
}


/* ------------------------------------------------------------------
   Ticket lottery popup

   Home page only, and only while the markup is there: when
   tools/build_lottery.py --off takes the block out on 4 December this
   function finds nothing and does nothing.

   Rules it keeps to, because a popup that ignores them is just a tax on
   the visitor: it waits until the page has settled, it shows once and
   then stays quiet for a week, closing it counts as an answer, and
   anyone who has gone to the lottery page already is left alone.
   ------------------------------------------------------------------ */
function initLotteryPopup() {
  const pop = document.getElementById("lot-pop");
  if (!pop) return;

  const KEY = "cb-lot-pop-winterlight-2026";
  const QUIET = 7 * 24 * 60 * 60 * 1000;

  // Private windows and blocked site data make these throw. A popup is
  // not worth a broken page, so every touch is wrapped.
  const seen = () => {
    try {
      const at = Number(localStorage.getItem(KEY) || 0);
      return at > 0 && Date.now() - at < QUIET;
    } catch (e) {
      return false;
    }
  };
  const remember = () => {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch (e) {
      /* nothing to do: it shows again next time, which is the safe way to fail */
    }
  };

  if (seen()) return;

  let opener = null;

  function close() {
    pop.classList.remove("open");
    pop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    remember();
    if (opener && opener.focus) opener.focus();
    document.removeEventListener("keydown", onKey);
  }

  function onKey(e) {
    if (e.key === "Escape") close();
  }

  function open() {
    opener = document.activeElement;
    pop.classList.add("open");
    pop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    // the panel, not the close button: a keyboard user still lands
    // inside the dialog, and nothing wears a focus ring that reads as a
    // box drawn around the X by mistake
    const card = pop.querySelector(".lotpop-card");
    if (card) card.focus({ preventScroll: true });
  }

  pop.querySelectorAll("[data-lotpop-close]").forEach((el) =>
    el.addEventListener("click", close));
  // following a link out of the popup is an answer too
  pop.querySelectorAll("a[href]").forEach((a) =>
    a.addEventListener("click", remember));

  // let the page draw first; a popup over a half-painted screen reads
  // as an advert for something else
  const wait = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 400 : 1400;
  window.setTimeout(open, wait);
}


/* ------------------------------------------------------------------
   Composer filter

   Three buttons and three groups. Nothing is removed, only hidden, so
   the page still carries every name for a crawler and for anyone who
   arrives with JavaScript off: the groups are visible until a button is
   pressed, and there is no button to press without JavaScript.
   ------------------------------------------------------------------ */
function initComposerFilter() {
  const bar = document.querySelector(".comp-filter");
  if (!bar) return;
  const groups = [...document.querySelectorAll(".comp-group[data-group]")];
  if (!groups.length) return;

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest(".cf-btn");
    if (!btn) return;
    const want = btn.getAttribute("data-filter");
    bar.querySelectorAll(".cf-btn").forEach((b) =>
      b.classList.toggle("is-on", b === btn));
    groups.forEach((g) => {
      g.hidden = want !== "all" && g.getAttribute("data-group") !== want;
    });
  });
}


/* ------------------------------------------------------------------
   A completion page

   initConversions() counts a click on the way out to a form. That is
   not the same as the form coming back filled in, and on a grant
   account the difference is the one Google is being asked to optimise
   for. A page carrying data-cb-done exists only because somebody
   finished something, so it reports once, on arrival.
   ------------------------------------------------------------------ */
function initDoneEvent() {
  const el = document.querySelector("[data-cb-done]");
  if (!el) return;
  const name = el.getAttribute("data-cb-done");
  if (!name) return;
  const props = { page: location.pathname };
  try {
    if (typeof window.gtag === "function") window.gtag("event", name, props);
    if (typeof window.plausible === "function") window.plausible(name, { props: props });
    if (window.dataLayer && typeof window.dataLayer.push === "function" &&
        typeof window.gtag !== "function") {
      window.dataLayer.push(Object.assign({ event: name }, props));
    }
  } catch (e) {
    /* measurement is never worth a broken page */
  }
}

/* ============================================================
   DISCOGRAPHY GRID
   Thirteen records laid out one under another made a page fifteen
   thousand pixels tall, which is a scroll, not a discography. The
   sleeves are a grid now and a record opens under them.

   The panels stay in the document either way. The audio dock builds
   its queue from every .track inside #featured-tracks, so a closed
   record is still in the queue and the player still runs from the
   first track of the first record to the last of the last.

   Nothing is hidden in the markup: this collapses the panels itself,
   so with JavaScript off the page is what it was, every record open.
   ============================================================ */
function initRecordGrid() {
  const grid = document.getElementById("rec-grid");
  const wrap = document.getElementById("featured-tracks");
  if (!grid || !wrap) return;

  const panels = new Map();
  wrap.querySelectorAll(".rec").forEach((p) => panels.set(p.id, p));
  const tiles = Array.from(grid.querySelectorAll(".rec-tile"));
  if (!tiles.length || !panels.size) return;
  document.body.classList.add("has-rec-grid");

  function show(slug) {
    tiles.forEach((t) => {
      const on = t.getAttribute("data-rec") === slug;
      t.classList.toggle("is-open", on);
      t.setAttribute("aria-expanded", on ? "true" : "false");
    });
    panels.forEach((p, id) => p.classList.toggle("is-open", id === slug));
  }

  tiles.forEach((t) => {
    t.addEventListener("click", () => {
      const slug = t.getAttribute("data-rec");
      if (t.classList.contains("is-open")) {
        show(null);
        return;
      }
      show(slug);
      const panel = panels.get(slug);
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  wrap.querySelectorAll("[data-rec-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      show(null);
      grid.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // A link to discography.html#shostakovich-piano-trio-no-1 should land
  // on that record, not on a grid with everything shut.
  function fromHash() {
    let id = "";
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { id = ""; }
    if (id && panels.has(id)) {
      show(id);
      const panel = panels.get(id);
      if (panel) panel.scrollIntoView({ block: "start" });
    }
  }
  fromHash();
  window.addEventListener("hashchange", fromHash);
}

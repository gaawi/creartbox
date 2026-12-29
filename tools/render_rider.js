// Print technical.html to downloads/creartbox-technical-rider.pdf.
//
//     node tools/render_rider.js
//
// The PDF is the copy presenters forward, so it is printed from the page
// itself rather than written twice: there is no second source of truth to
// drift. The print stylesheet in assets/styles.css turns the rider into a
// white document and drops the masthead, the navigation and the footer.
//
// Afterwards the hash of data/technical.json is written next to the PDF.
// build_technical.py --check compares the two and fails when the data has
// moved on, which is what stops a stale rider going out.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { chromium } = require("playwright");
const chromiumPath = require("./chromium_path.js")();

const ROOT = path.resolve(__dirname, "..");
const PAGE = path.join(ROOT, "technical.html");
const DATA = path.join(ROOT, "data", "technical.json");
const OUT = path.join(ROOT, "downloads", "creartbox-technical-rider.pdf");
const STAMP = path.join(ROOT, "downloads", "creartbox-technical-rider.sha1");

// Chromium renders the running footer in a document of its own with
// resource loading switched off: a web font will not load there, by URL
// or as a data URI (a woff2 offered under three MIME types each fell
// back to the default face). So the footer carries the page number
// alone, where a neutral face at 8pt in the corner passes unnoticed,
// and every word of the rider stays in the site's own Archivo. The
// address a presenter needs is in the masthead and in the closing
// block, both of them set in it.
const FOOT = `
  <div style="width:100%;font-family:Helvetica,Arial,sans-serif;font-size:8pt;
              color:#777;padding:0 12mm;text-align:right;">
    <span class="pageNumber"></span> / <span class="totalPages"></span>
  </div>`;

const PAPER = {
  format: "Letter",
  printBackground: false,
  margin: { top: "11mm", bottom: "11mm", left: "12mm", right: "12mm" },
};

// Chromium will not say how many pages it made, so read it back off the
// page tree. On anything unexpected, say two, which only means the
// footer is drawn.
function pageCount(buf) {
  const counts = [...buf.toString("latin1").matchAll(/\/Count\s+(\d+)/g)]
    .map((m) => Number(m[1]));
  return counts.length ? Math.max(...counts) : 2;
}

(async () => {
  if (!fs.existsSync(PAGE)) {
    console.error("technical.html is not there. Run: python3 tools/build_technical.py");
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });

  const browser = await chromium.launch(
    chromiumPath ? { executablePath: chromiumPath } : {});
  const page = await browser.newPage();
  await page.goto("file://" + PAGE, { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  // the logo is display:none on screen and only appears in print, so wait
  // for it rather than trusting networkidle to have fetched a hidden image
  await page.waitForFunction(
    () => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0),
    null, { timeout: 15000 });
  // A page number on a one-page rider is noise, and dropping the footer
  // drops the one typeface in the document that is not the site's. So
  // print it bare, and only if the rider has outgrown a single sheet
  // print it again with the numbering.
  let pdf = await page.pdf(PAPER);
  const pages = pageCount(pdf);
  if (pages > 1) {
    pdf = await page.pdf({
      ...PAPER,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: FOOT,
    });
  }
  fs.writeFileSync(OUT, pdf);
  await browser.close();

  const hash = crypto.createHash("sha1").update(fs.readFileSync(DATA)).digest("hex");
  fs.writeFileSync(STAMP, hash + "\n");

  const kb = (pdf.length / 1024).toFixed(0);
  console.log(`wrote downloads/creartbox-technical-rider.pdf (${pages} page(s), ${kb} KB)`
    + (pages > 1 ? ", numbered" : ""));
})();

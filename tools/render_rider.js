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
// address a presenter needs is in the masthead on the first page and in
// the closing block on the last, both of them set in it.
const FOOT = `
  <div style="width:100%;font-family:Helvetica,Arial,sans-serif;font-size:8pt;
              color:#777;padding:0 15mm;text-align:right;">
    <span class="pageNumber"></span> / <span class="totalPages"></span>
  </div>`;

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
  await page.pdf({
    path: OUT,
    format: "Letter",
    printBackground: false,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: FOOT,
    margin: { top: "13mm", bottom: "14mm", left: "15mm", right: "15mm" },
  });
  await browser.close();

  const hash = crypto.createHash("sha1").update(fs.readFileSync(DATA)).digest("hex");
  fs.writeFileSync(STAMP, hash + "\n");

  const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
  console.log(`wrote downloads/creartbox-technical-rider.pdf (${kb} KB)`);
})();

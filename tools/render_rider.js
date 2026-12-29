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

// the running footer takes its address from the rider itself, so the two
// cannot name different people
const rider = JSON.parse(fs.readFileSync(DATA, "utf8"));
const email = (rider.contactTop || [])
  .filter(([k]) => /email/i.test(k))
  .map(([, v]) => v.replace(/^\[([^\]]+)\].*$/, "$1"))[0] || "info@creartbox.nyc";

const FOOT = `
  <div style="width:100%;font-family:Helvetica,Arial,sans-serif;font-size:8pt;
              color:#666;padding:0 14mm;display:flex;justify-content:space-between;">
    <span>CreArtBox, Inc. &middot; Technical Rider &middot; ${email}</span>
    <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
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
  await page.pdf({
    path: OUT,
    format: "Letter",
    printBackground: false,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: FOOT,
    margin: { top: "14mm", bottom: "15mm", left: "16mm", right: "16mm" },
  });
  await browser.close();

  const hash = crypto.createHash("sha1").update(fs.readFileSync(DATA)).digest("hex");
  fs.writeFileSync(STAMP, hash + "\n");

  const kb = (fs.statSync(OUT).size / 1024).toFixed(0);
  console.log(`wrote downloads/creartbox-technical-rider.pdf (${kb} KB)`);
})();

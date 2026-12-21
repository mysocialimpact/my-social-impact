import { loadBuffer } from "cheerio";
import { PDFDocument } from "pdf-lib";
import { publicUrl, publicFetch } from "./public-fetch";
import { extractPages, validatePdf } from "./documents";
import { AppError } from "./security";

// Import one public page only. No scripts, cookies, browser network or chapter crawling.
// The document preview is checked by the visitor before the normal upload is finalised.
const noText = () =>
  new AppError(
    422,
    "We couldn’t read enough report text here. Try the full report page or upload a saved copy. Pages that need a sign-in or scripts may not work.",
    "SOURCE_NO_TEXT",
  );

export function reportUrl(input: string) {
  let url: URL;
  try {
    url = publicUrl(input.trim());
  } catch {
    throw new AppError(
      400,
      "Please enter a public report link starting with https://.",
      "SOURCE_URL_INVALID",
    );
  }
  url.hash = "";
  return url;
}

export async function preparePage(
  bytes: Buffer,
  source: URL,
  contentType = "text/html",
) {
  if (bytes.length > 4_000_000)
    throw new AppError(
      422,
      "This web page is too large to capture. Please upload a saved copy of the report.",
    );
  const $ = loadBuffer(bytes, {
    encoding: {
      defaultEncoding: "utf-8",
      transportLayerEncodingLabel: contentType.match(
        /charset\s*=\s*["']?([\w-]+)/i,
      )?.[1],
    },
  });
  $(
    "script,noscript,iframe,frame,object,embed,base,meta,template,form,video,audio,source,canvas,dialog,nav,body > footer,[role=navigation],[role=dialog],[hidden]",
  ).remove();
  const title = $("title").first().text() || $("h1").first().text();
  const main = $("main,[role=main]").first();
  if (
    (main.length ? main : $("body")).text().replace(/\s+/g, " ").trim().length <
    250
  )
    throw noText();
  $("details").attr("open", "open");
  // Same-site styling and illustrations only, using the same DNS/robots checks as the document.
  const assets = $("link[rel=stylesheet][href]")
    .slice(0, 4)
    .add($("img[src]").slice(0, 8))
    .toArray();
  const budget = AbortSignal.timeout(8000);
  const policies = new Map<string, Promise<string>>();
  await Promise.all(
    assets.map(async (node) => {
      const el = $(node),
        css = el.is("link");
      try {
        const url = new URL(el.attr(css ? "href" : "src")!, source);
        if (url.origin !== source.origin || url.username || url.password)
          return;
        const file = await publicFetch(
          url.href,
          css ? 350000 : 800000,
          0,
          policies,
          budget,
        );
        if (file.status !== 200 || new URL(file.url).origin !== source.origin)
          return;
        const mime = file.type.split(";")[0].trim().toLowerCase();
        if (css && mime === "text/css")
          el.replaceWith(
            $("<style>").text(file.bytes.toString().replace(/<\/style/gi, "")),
          );
        if (!css && /^image\/(png|jpeg|webp|gif|avif)$/.test(mime))
          el.attr(
            "src",
            "data:" + mime + ";base64," + file.bytes.toString("base64"),
          );
      } catch {
        /* Missing optional assets must not hide readable text. */
      }
    }),
  );
  $("link").remove();
  $("*").each((_, el) => {
    if (!("attribs" in el)) return;
    for (const key of Object.keys(el.attribs)) {
      if (
        /^on|^(srcset|loading|ping|href|xlink:href|action|srcdoc|background|poster)$/i.test(
          key,
        ) ||
        (key === "src" &&
          !(
            el.name === "img" &&
            /^data:image\/(png|jpeg|gif|webp|avif);base64,/i.test(
              el.attribs[key],
            )
          ))
      )
        $(el).removeAttr(key);
    }
  });
  $("head").prepend(
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`,
  );
  $("head").append(
    "<style>@page{size:A4;margin:12mm}*{animation:none!important;transition:none!important}html,body,main{height:auto!important;overflow:visible!important}img,svg,table{max-width:100%}body{overflow-wrap:anywhere}h1,h2,h3{break-after:avoid}</style>",
  );
  return {
    html: $.html(),
    title: title
      .replace(/[\x00-\x1f/\\]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 115),
  };
}

let executable: Promise<string> | undefined;
export async function renderPage(html: string) {
  const [{ default: chromium }, { default: puppeteer }] = await Promise.all([
    import("@sparticuz/chromium"),
    import("puppeteer-core"),
  ]);
  executable ??= chromium.executablePath().catch((error) => {
    executable = undefined;
    throw error;
  });
  const browser = await puppeteer.launch({
    executablePath: await executable,
    headless: "shell",
    pipe: true,
    timeout: 12000,
    protocolTimeout: 16000,
    env: {
      HOME: "/tmp",
      LANG: "en_GB.UTF-8",
      LD_LIBRARY_PATH: process.env.LD_LIBRARY_PATH,
      FONTCONFIG_PATH: process.env.FONTCONFIG_PATH,
    },
    args: [
      "--no-sandbox",
      "--no-zygote",
      "--disable-gpu",
      "--disable-webgl",
      "--disable-background-networking",
      "--host-resolver-rules=MAP * ~NOTFOUND",
    ],
  });
  const timer = setTimeout(() => browser.process()?.kill("SIGKILL"), 24000);
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setOfflineMode(true);
    await page.setViewport({ width: 1024, height: 1200 });
    await page.emulateMediaType("screen");
    await page.setContent(html, { waitUntil: "load", timeout: 10000 });
    const pdf = await page.pdf({
      printBackground: true,
      format: "A4",
      tagged: false,
      timeout: 12000,
    });
    // Keep identical imports byte-stable so the existing private checksum reuse still applies.
    const doc = await PDFDocument.load(pdf, { updateMetadata: false });
    doc.setCreationDate(new Date(0));
    doc.setModificationDate(new Date(0));
    doc.context.trailerInfo.ID = undefined;
    return Buffer.from(await doc.save());
  } finally {
    await browser.close().catch(() => browser.process()?.kill("SIGKILL"));
    clearTimeout(timer);
  }
}

export async function importReport(input: string) {
  const url = reportUrl(input);
  const signal = AbortSignal.timeout(36000);
  let file;
  for (let i = 0; i < 2; i++) {
    try {
      file = await publicFetch(url.href, undefined, 0, true, signal);
      if (file.status === 200) break;
      if (![408, 500, 502, 503, 504].includes(file.status)) break;
    } catch (error) {
      if (error instanceof AppError) {
        if (error.code === "SOURCE_ACCESS_RESTRICTED")
          throw new AppError(
            422,
            "This website doesn’t allow automatic access. Please upload a saved copy of your report instead.",
            error.code,
          );
        throw error;
      }
    }
    if (signal.aborted) break;
  }
  if (!file || file.status !== 200)
    throw new AppError(
      422,
      "We couldn’t open this public link. Check the address or upload a saved copy of your report.",
      "SOURCE_UNAVAILABLE",
    );
  const source = reportUrl(file.url);
  const host = source.hostname.slice(0, 80);
  if (file.bytes.subarray(0, 5).toString() === "%PDF-") {
    const name = host + " report.pdf";
    await validatePdf(file.bytes, name);
    return { name, bytes: file.bytes, host, web: false };
  }
  if (!/^text\/html\b|^application\/xhtml\+xml\b/i.test(file.type))
    throw new AppError(
      422,
      "Please link to a public web page or the report file itself.",
    );
  try {
    const prepared = await preparePage(file.bytes, source, file.type);
    const bytes = await renderPage(prepared.html);
    const pages = await extractPages(bytes);
    const text = pages
      .map((p) => p.text)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (text.length < 250) throw noText();
    const name = (prepared.title || host + " report") + " (web page).pdf";
    return {
      name,
      bytes,
      host,
      web: true,
      pages: pages.length,
      excerpt: text.slice(0, 230),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error(
      "Report page capture failed",
      error instanceof Error ? error.name : "RendererError",
    );
    throw new AppError(
      422,
      "We couldn’t capture this web page. Try a direct report link or save and upload the report.",
    );
  }
}

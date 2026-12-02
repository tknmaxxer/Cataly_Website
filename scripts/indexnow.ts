// Tells IndexNow search engines about pages that a deploy creates, changes or deletes, and only those.
//
//   bun scripts/indexnow.ts plan [--dist dist] > indexnow-urls.txt   (before deploying: diff the build against the live site)
//   bun scripts/indexnow.ts submit indexnow-urls.txt [--dry-run]     (after deploying: notify, or print the payload)
//
// A URL is listed when it is in the new build's sitemap.xml and either missing from the live sitemap or its built
// HTML is not byte-for-byte the live HTML (nothing is normalised), and when it is in the live sitemap but not the new
// one (it now answers 404). Plan failures exit 1; submit failures are logged and exit 0 so they never fail a deploy.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";

const site = "https://cataly.dev";
const host = new URL(site).host;
const key = "86f65b276d76a7e08abaac5700713258";
const keyLocation = `${site}/${key}.txt`;
const endpoint = "https://api.indexnow.org/indexnow";
// IndexNow accepts at most 10,000 URLs per request.
const batchSize = 10_000;
const timeout = 30_000;

const log = (message: string) => console.error(`indexnow: ${message}`);

async function fetchLive(url: string) {
  return fetch(url, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(timeout) });
}

function sitemapUrls(xml: string) {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  return [...xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map(([, loc]) => loc.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => entities[name]));
}

function builtFile(dist: string, url: string) {
  const path = decodeURIComponent(new URL(url).pathname);
  return join(dist, path.endsWith("/") ? `${path}index.html` : path);
}

async function plan(dist: string) {
  const builtKey = await readFile(join(dist, `${key}.txt`), "utf8");
  if (builtKey !== key) throw new Error(`${dist}/${key}.txt must contain exactly the key`);

  const built = sitemapUrls(await readFile(join(dist, "sitemap.xml"), "utf8"));
  const liveResponse = await fetchLive(`${site}/sitemap.xml`);
  let live: string[] = [];
  if (liveResponse.status === 404) log("the live site has no sitemap.xml; every built page counts as new");
  else if (liveResponse.ok) live = sitemapUrls(await liveResponse.text());
  else throw new Error(`live sitemap.xml answered ${liveResponse.status}`);

  const liveSet = new Set(live);
  const builtSet = new Set(built);
  const changed = await Promise.all(
    built.map(async (url) => {
      if (!liveSet.has(url)) return `${url} (new)`;
      const response = await fetchLive(url);
      if (response.status === 404 || (response.status >= 300 && response.status < 400)) return `${url} (live ${response.status})`;
      if (response.status !== 200) throw new Error(`${url} answered ${response.status}`);
      const liveHtml = Buffer.from(await response.arrayBuffer());
      const builtHtml = await readFile(builtFile(dist, url));
      return builtHtml.equals(liveHtml) ? undefined : `${url} (changed)`;
    }),
  );
  const deleted = live.filter((url) => !builtSet.has(url)).map((url) => `${url} (deleted)`);
  const notes = [...changed.filter((note) => note !== undefined), ...deleted];
  for (const note of notes) log(note);
  log(`${notes.length} of ${new Set([...built, ...live]).size} URL(s) to notify`);
  for (const note of notes) console.log(note.slice(0, note.indexOf(" ")));
}

async function submit(file: string, dryRun: boolean) {
  const urls = [...new Set((await readFile(file, "utf8")).split("\n").map((line) => line.trim()).filter(Boolean))];
  if (urls.length === 0) {
    log("no changed URLs; nothing to submit");
    return;
  }
  for (let start = 0; start < urls.length; start += batchSize) {
    const payload = { host, key, keyLocation, urlList: urls.slice(start, start + batchSize) };
    if (dryRun) {
      console.log(JSON.stringify(payload, null, 2));
      continue;
    }
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeout),
      });
      const body = (await response.text()).trim();
      if (response.ok) log(`submitted ${payload.urlList.length} URL(s): ${response.status}`);
      else log(`IndexNow refused ${payload.urlList.length} URL(s): ${response.status}${body ? ` ${body}` : ""}`);
    } catch (error) {
      log(`could not reach IndexNow: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { dist: { type: "string", default: "dist" }, "dry-run": { type: "boolean", default: false } },
});
const [command, file] = positionals;

if (command === "plan") {
  try {
    await plan(values.dist);
  } catch (error) {
    log(`plan failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
} else if (command === "submit" && file) {
  try {
    await submit(file, values["dry-run"]);
  } catch (error) {
    log(`submit failed: ${error instanceof Error ? error.message : String(error)}`);
  }
} else {
  log("usage: bun scripts/indexnow.ts plan [--dist dist] | submit <url-file> [--dry-run]");
  process.exit(2);
}

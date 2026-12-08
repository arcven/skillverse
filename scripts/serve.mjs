import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { pathToFileURL } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".webmanifest": "application/manifest+json", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8"
};
export async function serve(port = 4173) {
  const [headerRules, redirectRules, notFound] = await Promise.all([
    readFile(resolve(dist, "_headers"), "utf8"),
    readFile(resolve(dist, "_redirects"), "utf8"),
    readFile(resolve(dist, "404.html"))
  ]);
  const headersByPath = {};
  let current = "";
  for (const line of headerRules.trimEnd().split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) {
      current = line.trim();
      headersByPath[current] = {};
    } else {
      const separator = line.indexOf(":");
      headersByPath[current][line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
    }
  }
  const matches = redirectRules.trim().split(/\r?\n/).map(line => {
    const [from, to, status] = line.split(/\s+/);
    const matcher = new RegExp("^" + from.replace(/:([a-z]+)/g, "(?<$1>[a-z0-9-]+)") + "/?$", "i");
    return { matcher, to, status: Number(status) };
  });
  const server = createServer(async (request, response) => {
    const headers = { "Cache-Control": "no-cache", ...headersByPath["/*"] };
    try {
      if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405).end(); return; }
      const url = new URL(request.url, "http://127.0.0.1");
      for (const { matcher, to, status } of matches) {
        const match = matcher.exec(url.pathname);
        if (match) {
          const location = to.replace(/:([a-z]+)/g, (_, name) => match.groups[name]);
          response.writeHead(status, { Location: location }).end();
          return;
        }
      }
      let file = resolve(dist, "." + decodeURIComponent(url.pathname));
      if (!file.startsWith(dist) && file !== resolve(dist)) { response.writeHead(404).end(); return; }
      if (["/_headers", "/_redirects"].includes(url.pathname)) throw new Error("Hosting configuration is not public.");
      if ((await stat(file)).isDirectory()) {
        if (!url.pathname.endsWith("/")) { response.writeHead(308, { Location: url.pathname + "/" }).end(); return; }
        file += sep + "index.html";
      }
      const data = await readFile(file);
      response.writeHead(200, { "Content-Type": mime[extname(file)] ?? "application/octet-stream",
        ...headers, ...headersByPath[url.pathname] }).end(request.method === "HEAD" ? undefined : data);
    } catch {
      response.writeHead(404, { ...headers, "Content-Type": "text/html; charset=utf-8" }).end(request.method === "HEAD" ? undefined : notFound);
    }
  });
  return new Promise((resolveServer, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolveServer(server));
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv.includes("--dist")) await import("./build.mjs");
  const server = await serve(Number(process.env.PORT ?? 4173));
  console.log("Local: http://127.0.0.1:" + server.address().port + "/");
}

// Serves the exported site in out/ the way a static host does. No dependencies.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../out", import.meta.url));
const base = (process.env.SITE_BASE_PATH ?? "").replace(/\/+$/, "");
const port = Number(process.env.PORT ?? 3000);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
};

if (!existsSync(join(root, "index.html"))) {
  console.error('There is no built site yet. Run "npm run build" first.');
  process.exit(1);
}

const isFile = (path) => existsSync(path) && statSync(path).isFile();
const isFolder = (path) => existsSync(path) && statSync(path).isDirectory();

createServer((request, response) => {
  const send = (status, path) => {
    response.writeHead(status, { "content-type": types[extname(path)] ?? "application/octet-stream" });
    createReadStream(path).pipe(response);
  };
  const notFound = () => send(404, join(root, "404.html"));

  let path;
  const [rawPath, query] = request.url.split("?");
  try {
    path = decodeURIComponent(rawPath);
  } catch {
    return notFound();
  }
  if (base && path !== base && !path.startsWith(`${base}/`)) return notFound();

  const file = normalize(join(root, path.slice(base.length)));
  if (file !== root && !file.startsWith(root + sep)) return notFound();
  if (isFolder(file)) {
    if (!path.endsWith("/")) {
      response.writeHead(301, { location: `${rawPath}/${query ? `?${query}` : ""}` });
      return response.end();
    }
    const index = join(file, "index.html");
    return isFile(index) ? send(200, index) : notFound();
  }
  return isFile(file) ? send(200, file) : notFound();
}).listen(port, "127.0.0.1", () => console.log(`Skillyard is at http://localhost:${port}${base}/`));

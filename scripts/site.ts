// Local preview for the GitHub Pages site: `npm run site`.
// Serves the same layout .github/workflows/pages.yml assembles, straight from the repo, so
// edits to site/, assets/ or progress.json show up on refresh:
//   /progress.json -> progress.json
//   /assets/*      -> assets/*
//   everything else -> site/*
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 4173;

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const resolve = (urlPath: string): string => {
  if (urlPath === '/progress.json') {
    return path.join(root, 'progress.json');
  }
  if (urlPath.startsWith('/assets/')) {
    return path.join(root, urlPath);
  }
  return path.join(root, 'site', urlPath.endsWith('/') ? `${urlPath}index.html` : urlPath);
};

const server = http.createServer(async (req, res) => {
  const urlPath = path.posix.normalize(
    decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname),
  );
  const file = resolve(urlPath);
  const allowed = [path.join(root, 'site') + path.sep, path.join(root, 'assets') + path.sep];

  if (file !== path.join(root, 'progress.json') && !allowed.some((dir) => file.startsWith(dir))) {
    res.writeHead(404).end('Not found');
    return;
  }

  try {
    const body = await fs.readFile(file);
    res.writeHead(200, {
      'content-type': types[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.listen(port, () => {
  console.info(`Site preview: http://localhost:${port}/`);
  console.info('Tip: add ?now=2026-12-05T21:00 to preview the page mid-event.');
});

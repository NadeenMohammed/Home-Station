import http from 'http';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// Load .env if present
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      let v = trimmed.slice(eqIdx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const PORT = Number(process.env.API_PORT || 3015);
const API_DIR = path.resolve(process.cwd(), 'server', 'api');

function matchRoute(pathname: string): { filePath: string; params: Record<string, string> } | null {
  const rel = pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const segments = rel ? rel.split('/') : [];

  // Exact file match or index.ts
  const directFile = path.join(API_DIR, ...segments) + '.ts';
  if (fs.existsSync(directFile) && fs.statSync(directFile).isFile()) {
    return { filePath: directFile, params: {} };
  }
  const indexFile = path.join(API_DIR, ...segments, 'index.ts');
  if (fs.existsSync(indexFile) && fs.statSync(indexFile).isFile()) {
    return { filePath: indexFile, params: {} };
  }

  // Dynamic segment matching ([id], etc.)
  function walk(dir: string, idx: number, params: Record<string, string>): string | null {
    if (!fs.existsSync(dir)) return null;
    if (idx === segments.length) {
      const idxPath = path.join(dir, 'index.ts');
      return fs.existsSync(idxPath) ? idxPath : null;
    }

    const seg = segments[idx];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    // 1. Exact directory or file
    if (idx === segments.length - 1) {
      const exactTs = entries.find((e) => e.isFile() && e.name === `${seg}.ts`);
      if (exactTs) return path.join(dir, exactTs.name);
    }
    const exactDir = entries.find((e) => e.isDirectory() && e.name === seg);
    if (exactDir) {
      const found = walk(path.join(dir, exactDir.name), idx + 1, params);
      if (found) return found;
    }

    // 2. Dynamic [param].ts or [param]/
    if (idx === segments.length - 1) {
      const dynTs = entries.find((e) => e.isFile() && /^\[.+\]\.ts$/.test(e.name));
      if (dynTs) {
        const paramName = dynTs.name.slice(1, -4);
        params[paramName] = seg;
        return path.join(dir, dynTs.name);
      }
    }
    const dynDir = entries.find((e) => e.isDirectory() && /^\[.+\]$/.test(e.name));
    if (dynDir) {
      const paramName = dynDir.name.slice(1, -1);
      params[paramName] = seg;
      const found = walk(path.join(dir, dynDir.name), idx + 1, params);
      if (found) return found;
      delete params[paramName];
    }

    return null;
  }

  const params: Record<string, string> = {};
  const matched = walk(API_DIR, 0, params);
  return matched ? { filePath: matched, params } : null;
}

function readBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8');
      if (!raw) return resolve(undefined);
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(raw);
      }
    });
    req.on('error', () => resolve(undefined));
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const match = matchRoute(urlObj.pathname);

  if (!match) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: `API route not found: ${urlObj.pathname}` }));
    return;
  }

  const body = await readBody(req);
  const query: Record<string, string | string[]> = { ...match.params };
  urlObj.searchParams.forEach((v, k) => {
    query[k] = v;
  });

  const vercelReq = Object.assign(req, {
    query,
    body,
    cookies: {},
  }) as unknown as VercelRequest;

  const vercelRes = Object.assign(res, {
    status(code: number) {
      res.statusCode = code;
      return vercelRes;
    },
    json(data: unknown) {
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json');
      }
      res.end(JSON.stringify(data));
      return vercelRes;
    },
    send(data: unknown) {
      if (typeof data === 'object' && data !== null) {
        return vercelRes.json(data);
      }
      res.end(String(data ?? ''));
      return vercelRes;
    },
  }) as unknown as VercelResponse;

  try {
    const mod = await import(pathToFileURL(match.filePath).href);
    const handler = mod.default;
    if (typeof handler !== 'function') {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: 'Invalid API handler export' }));
      return;
    }
    await handler(vercelReq, vercelRes);
  } catch (err) {
    console.error('[Dev API Error]', err);
    if (!res.writableEnded) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Home Station local API server listening on http://localhost:${PORT}`);
});

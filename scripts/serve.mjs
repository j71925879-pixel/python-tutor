/**
 * 极简静态文件服务器：用于本地预览构建产物（npm run serve）。
 * 不依赖 esbuild / vite，纯 Node http。
 * 用法：node scripts/serve.mjs [port]  （默认 4173，服务 dist/）
 * 环境变量：
 *   CSP=1        启用严格 CSP 响应头
 *   DUAL=1       双模式：根路径服务 dist/，/SUBDIR/* 服务 SUBDIST/（子路径部署验证）
 *   SUBDIR=      子路径前缀，默认 /python-workshop
 *   SUBDIST=     子路径构建产物目录，默认 dist-subpath
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist'));
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const dual = process.env.DUAL === '1';
const subdir = process.env.SUBDIR ?? '/python-workshop';
const subdist = resolve(join(dirname(fileURLToPath(import.meta.url)), '..', (process.env.SUBDIST ?? 'dist-subpath')));

/** 根据请求路径选择服务目录：子路径 → subdist，其余 → dist */
function resolveFile(urlPath) {
  if (dual && (urlPath === subdir || urlPath.startsWith(subdir + '/'))) {
    const inner = urlPath.slice(subdir.length) || '/';
    return { base: subdist, rel: inner };
  }
  return { base: root, rel: urlPath };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
};

/**
 * 严格 CSP（设置 CSP=1 环境变量时启用）。
 * 要点：WebAssembly 需要 script-src 含 'wasm-unsafe-eval'；
 * CodeMirror 需要 style-src 含 'unsafe-inline'；connect-src 'self'
 * 限制 Worker 内任何网络请求只能同源。
 */
const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const { base, rel } = resolveFile(urlPath);
  let filePath = normalize(join(base, rel === '/' ? 'index.html' : rel));
  if (!filePath.startsWith(base)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(filePath, 'index.html');
  }
  if (!existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const type = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  };
  // 实测（Chrome/Edge）：dedicated worker 不继承页面 CSP，其 CSP 取决于
  // worker 脚本自身响应头。因此 CSP 头加在 HTML 与 worker.js 上（其余资源
  // 附带无副作用），确保 eval 等能力在 Worker 内始终被阻止。
  if (process.env.CSP === '1' && (type.startsWith('text/html') || filePath.endsWith('worker.js'))) {
    headers['Content-Security-Policy'] = CSP_HEADER;
  }
  res.writeHead(200, headers);
  createReadStream(filePath).pipe(res);
}).listen(port, '127.0.0.1', () => {
  console.log(
    `[serve] 预览服务已启动: http://127.0.0.1:${port}  （目录: ${root}${dual ? `，子路径 ${subdir} → ${subdist}` : ''}${process.env.CSP === '1' ? '，CSP 已启用' : ''}）`,
  );
});

/**
 * 把 pyodide 运行时资源复制到 public/pyodide/，
 * 供 public/worker.js 通过 importScripts('/pyodide/pyodide.js') 加载。
 * 这样应用可以完全离线运行，不依赖 CDN。
 */
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkgDir = join(root, 'node_modules', 'pyodide');
const outDir = join(root, 'public', 'pyodide');

// 新版包把文件放在包根目录；旧版结构可能放在 dist/ 下，两种情况都兼容
const candidates = [pkgDir, join(pkgDir, 'dist')];
const srcDir = candidates.find((d) => existsSync(d) && existsSync(join(d, 'pyodide.js')));

if (!srcDir) {
  console.error('[copy-pyodide] 未找到 pyodide 包（node_modules/pyodide/pyodide.js）。请先执行 npm install。');
  process.exit(1);
}

// 运行期真正需要的文件
const wanted = (name) =>
  /^pyodide\.(js|mjs|asm\.(js|wasm|data))$/.test(name) ||
  /^python_stdlib\.zip$/.test(name) ||
  /^pyodide-lock\.json$/.test(name) ||
  /^repodata\.json$/.test(name) ||
  /\.whl$/.test(name) ||
  /^LICENSE/.test(name);

mkdirSync(outDir, { recursive: true });
let copied = 0;
for (const name of readdirSync(srcDir)) {
  const full = join(srcDir, name);
  if (!statSync(full).isFile()) continue;
  if (!wanted(name)) continue;
  cpSync(full, join(outDir, name));
  copied += 1;
  console.log(`  copied ${name}`);
}

if (copied === 0) {
  console.error('[copy-pyodide] 没有复制任何文件，请检查 pyodide 包结构。');
  process.exit(1);
}
console.log(`[copy-pyodide] 完成：已复制 ${copied} 个文件到 public/pyodide/`);

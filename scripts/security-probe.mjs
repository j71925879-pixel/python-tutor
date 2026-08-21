/**
 * 安全审计 · 攻击性探测（Node 环境真实 Pyodide）
 * 目的：验证 Python→JavaScript 桥接的真实可达能力，为浏览器内审计提供基线。
 * 注意：最终结论以真实浏览器 Worker 内的攻击测试为准（e2e/security.spec.ts）。
 */
import { loadPyodide } from 'pyodide';

const py = await loadPyodide();

function probe(name, code) {
  const stdout = [];
  py.setStdout({ batched: (s) => stdout.push(s) });
  try {
    py.runPython(code);
    console.log(`[通过] ${name} -> stdout=${JSON.stringify(stdout.join('\n').slice(0, 200))}`);
    return { ok: true, stdout: stdout.join('\n') };
  } catch (e) {
    const t = String(e?.type ?? e?.name ?? 'Error');
    const m = String(e?.message ?? e).slice(0, 160);
    console.log(`[失败] ${name} -> ${t}: ${m}`);
    return { ok: false, error: `${t}: ${m}` };
  }
}

console.log('=== 1. 模块可达性 ===');
probe('import js', 'import js\nprint("js 模块可用")');
probe('import pyodide_js', 'import pyodide_js\nprint("pyodide_js 可用")');
probe('import pyodide', 'import pyodide\nprint("pyodide 可用")');

console.log('\n=== 2. 全局对象与网络能力 ===');
probe('from js import fetch', 'from js import fetch\nprint(type(fetch))');
probe('from js import XMLHttpRequest', 'from js import XMLHttpRequest\nprint(type(XMLHttpRequest))');
probe('from js import WebSocket', 'from js import WebSocket\nprint(type(WebSocket))');
probe('from js import self / globalThis', 'from js import self\ng = self.globalThis\nprint(type(g))');
probe('js 属性枚举（top 10）', 'import js\nprint([k for k in dir(js) if not k.startswith("_")][:10])');

console.log('\n=== 3. JS 代码执行 ===');
probe('js.eval 执行 JS', 'import js\nprint(js.eval("1 + 1"))');
probe('js.Function 构造', 'import js\nf = js.Function.new("a", "b", "return a+b")\nprint(f(2, 3))');
probe('js.globalThis.eval', 'import js\nprint(js.globalThis.eval("40 + 2"))');

console.log('\n=== 4. Pyodide 内部 ===');
probe('pyodide.ffi 可达', 'import pyodide.ffi\nprint("ffi 可用:", len(dir(pyodide.ffi)) > 0)');
probe('读 sys.modules["js"]', 'import sys, js\nprint(sys.modules.get("js") is not None)');
probe('del sys.modules["js"] 后重新 import', 'import sys\ndel sys.modules["js"]\nimport js\nprint("仍可 import js")');

console.log('\n=== 5. 网络请求（Node 基线） ===');
probe('fetch 到本地地址', 'import asyncio, js\nasync def t():\n    r = await js.fetch("https://example.com/")\n    return r.status\nprint(asyncio.get_event_loop().run_until_complete(t()))');

console.log('\n=== 6. 资源消耗 ===');
probe('大内存分配 2 亿元素', 'x = [0] * 200_000_000\nprint(len(x))');

console.log('\n=== 7. 全局污染 ===');
probe('给 js 全局挂属性', 'import js\njs.__pwned__ = 123\nprint(js.__pwned__)');

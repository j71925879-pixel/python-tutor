/**
 * Python 执行 Worker（浏览器端，classic worker）。
 *
 * ⚠️ 安全设计（真实情况，不夸大）：
 *  Pyodide 会把整个 JS 全局对象暴露给 Python（js 模块），Python 代码可
 *  `import js`、`js.eval(...)` 执行任意 JS。本 Worker 是「教学沙箱」，采用
 *  以下加固：
 *
 *  1. 可信结果发送函数（postRaw/send）与任何认证信息保存在【IIFE 词法闭包】内，
 *     不在全局对象上、不在全局词法环境记录中 —— Python（仅能访问 globalThis
 *     属性）和全局 eval（只能访问全局环境记录）都无法取得或调用它们。
 *  2. 用户可达的全局 postMessage 是【拒绝桩】：调用即抛错，绝不替调用者附加
 *     任何认证信息。
 *  3. 每条 run 消息携带 runId（number），结果消息原样回显 runId；
 *     主线程只接受与当前运行匹配的 runId，并校验消息结构。
 *  4. 网络 API（fetch / XMLHttpRequest / WebSocket / EventSource /
 *     importScripts / caches）被替换为拒绝桩；close() 被移除。
 *  5. 输入消息严格校验：只接受 {type:'init'} 与 {type:'run', code, runId}。
 *
 *  仍无法阻止的能力：大内存分配、长时间同步计算（主线程超时 terminate 兜底）、
 *  Worker 内部任意 JS 计算。部署必须配合严格 CSP（见 README），产品不得包含
 *  同源敏感数据。
 *
 * 协议：
 *   主线程 -> Worker: { type:'init' } | { type:'run', code, runId, maxStdout }
 *   Worker -> 主线程: { type:'ready' } | { type:'fatal', error }
 *                     { type:'result', runId, result:{...} }
 */

(function () {
  'use strict';

  /* ---------- 可信发送通道（仅本闭包可见，用户代码不可达） ---------- */
  const postRaw = self.postMessage.bind(self);

  // 用户可达的全局 postMessage 改为拒绝桩：
  // 不转发、不附加任何认证信息，明确报错。
  self.postMessage = function () {
    throw new Error('直接发送 Worker 消息已禁用（Python 成长工坊教学环境）');
  };

  /* ---------- 状态 ---------- */
  let pyodide = null;
  let ready = false;
  // 每次运行开始时重置，用于按次捕获 stdout/stderr
  let capture = { stdout: [], stderr: [], bytes: 0, truncated: false };
  let maxStdoutBytes = 20000;
  // 本次运行的输入值队列（input() 按顺序读取；不足抛 EOF，绝不阻塞）
  let inputQueue = [];

  /**
   * 可信代码结构分析（Python ast）：提取赋值/数字与字符串常量/二元运算/
   * print 参数来源，供主线程做课程目标判定。纯解析，不执行用户代码副作用。
   */
  const ANALYSIS_SCRIPT = [
    'import ast',
    'def _summarize_value(node):',
    '    if isinstance(node, ast.Constant):',
    '        if isinstance(node.value, bool):',
    '            return {"kind": "other"}',
    '        if isinstance(node.value, int):',
    '            return {"kind": "num", "value": node.value}',
    '        if isinstance(node.value, str):',
    '            return {"kind": "str", "value": node.value}',
    '        return {"kind": "other"}',
    '    if isinstance(node, ast.Name):',
    '        return {"kind": "name", "value": node.id, "refs": [node.id]}',
    '    if isinstance(node, ast.BinOp):',
    '        op = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/", ast.FloorDiv: "//", ast.Mod: "%", ast.Pow: "**"}.get(type(node.op), "?")',
    '        left = _summarize_value(node.left)',
    '        right = _summarize_value(node.right)',
    '        refs = []',
    '        for part in (left, right):',
    '            if part.get("refs"):',
    '                refs.extend(part["refs"])',
    '        return {"kind": "binop", "op": op, "refs": refs}',
    '    return {"kind": "other"}',
    'def _analyze_py(code):',
    '    tree = ast.parse(code)',
    '    assignments = []',
    '    prints = []',
    '    binop_ops = []',
    '    for node in ast.walk(tree):',
    '        if isinstance(node, ast.Assign):',
    '            names = []',
    '            for t in node.targets:',
    '                if isinstance(t, ast.Name):',
    '                    names.append(t.id)',
    '            v = _summarize_value(node.value)',
    '            item = {"names": names, "valueKind": v["kind"]}',
    '            if v.get("value") is not None:',
    '                item["value"] = v["value"]',
    '            if v.get("op"):',
    '                item["op"] = v["op"]',
    '                if v["op"] not in binop_ops:',
    '                    binop_ops.append(v["op"])',
    '            if v.get("refs"):',
    '                item["refs"] = v["refs"]',
    '            assignments.append(item)',
    '        elif (',
    '            isinstance(node, ast.Expr)',
    '            and isinstance(node.value, ast.Call)',
    '            and isinstance(node.value.func, ast.Name)',
    '            and node.value.func.id == "print"',
    '        ):',
    '            for a in node.value.args:',
    '                s = _summarize_value(a)',
    '                prints.append({"argKind": s["kind"], "argName": (s.get("value") if s["kind"] == "name" else None), "refs": s.get("refs")})',
    '    return {"assignments": assignments, "prints": prints, "binopOps": binop_ops, "hasBinop": len(binop_ops) > 0}',
    '__pyw_analysis = _analyze_py(__pyw_code)',
  ].join('\n');

  /** 在 Worker 内用可信 Python 脚本分析用户代码结构；失败返回 null（不阻断运行结果） */
  function analyzeCode(code) {
    if (!pyodide) return null;
    try {
      pyodide.globals.set('__pyw_code', code);
      pyodide.runPython(ANALYSIS_SCRIPT);
      const proxy = pyodide.globals.get('__pyw_analysis');
      const out = proxy ? proxy.toJs({ dict_converter: Object.fromEntries }) : null;
      pyodide.globals.delete('__pyw_code');
      pyodide.globals.delete('__pyw_analysis');
      if (proxy) proxy.destroy();
      return out;
    } catch {
      return null;
    }
  }

  /* ---------- 收窄 Python 可触达的全局能力 ---------- */
  function hardenGlobals() {
    const denied = () => {
      throw new Error('网络访问已禁用（Python 成长工坊教学环境）');
    };
    const rm = (name) => {
      try {
        self[name] = undefined;
      } catch {
        /* 只读属性（如 caches 是 getter-only）忽略 */
      }
    };
    // 网络能力（postMessage 已在闭包外层替换为拒绝桩）
    self.fetch = denied;
    self.XMLHttpRequest = denied;
    self.WebSocket = denied;
    self.EventSource = denied;
    self.importScripts = denied;
    rm('caches');
    // 禁止关闭 Worker / 替换消息处理器
    rm('close');
    // 备注：即使部署者放宽 CSP 使 js.eval 可用，eval 也只能访问全局环境记录，
    // 本闭包内的 postRaw/send 仍不可达。
  }

  function extractLine(err) {
    const stack = String((err && err.stack) || (err && err.message) || '');
    const lines = [...stack.matchAll(/line\s+(\d+)/g)];
    if (lines.length) return Number(lines[lines.length - 1][1]);
    return undefined;
  }

  async function init() {
    try {
      // 相对路径基于 Worker 脚本自身 URL 解析，支持部署在子路径
      importScripts('pyodide/pyodide.js');
      pyodide = await self.loadPyodide({ indexURL: 'pyodide/' });
      hardenGlobals();
      // 安装 input()：从本次运行的输入队列读取，不足抛 __PYW_INPUT_EOF__（不阻塞）
      pyodide.globals.set('__pyw_next_input', (prompt) => {
        if (inputQueue.length === 0) {
          throw new Error('__PYW_INPUT_EOF__');
        }
        return String(inputQueue.shift());
      });
      pyodide.runPython(
        'import builtins\n' +
          'def _pyw_input(prompt=""):\n' +
          '    return __pyw_next_input(prompt)\n' +
          'builtins.input = _pyw_input\n',
      );
      // 按批（每次 print flush）捕获输出；总量超限丢弃并标记 truncated
      pyodide.setStdout({
        batched: (text) => {
          if (capture.bytes >= maxStdoutBytes) {
            capture.truncated = true;
            return;
          }
          const room = maxStdoutBytes - capture.bytes;
          const part = String(text).slice(0, room);
          capture.stdout.push(part);
          capture.bytes += part.length;
          if (String(text).length > room) capture.truncated = true;
        },
      });
      pyodide.setStderr({
        batched: (text) => {
          if (capture.bytes >= maxStdoutBytes) {
            capture.truncated = true;
            return;
          }
          const room = maxStdoutBytes - capture.bytes;
          const part = String(text).slice(0, room);
          capture.stderr.push(part);
          capture.bytes += part.length;
          if (String(text).length > room) capture.truncated = true;
        },
      });
      ready = true;
      postRaw({ type: 'ready' });
    } catch (e) {
      postRaw({ type: 'fatal', error: String((e && e.message) || e) });
    }
  }

  self.addEventListener('message', (e) => {
    const msg = e.data;
    // 严格校验输入：只接受预期字段
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'init') {
      if (ready || pyodide) return; // 已初始化则忽略
      init();
      return;
    }
    if (msg.type === 'run') {
      if (typeof msg.code !== 'string' || typeof msg.runId !== 'number') {
        postRaw({
          type: 'result',
          runId: typeof msg.runId === 'number' ? msg.runId : -1,
          generation: typeof msg.generation === 'number' ? msg.generation : -1,
          result: { status: 'env_error', stdout: '', stderr: '', friendlyMessage: '请求格式不正确。' },
        });
        return;
      }
      if (!ready || !pyodide) {
        postRaw({
          type: 'result',
          runId: msg.runId,
          generation: msg.generation,
          result: { status: 'env_error', stdout: '', stderr: '', friendlyMessage: 'Python 运行环境还没有准备好，请稍后再试。' },
        });
        return;
      }
      maxStdoutBytes = typeof msg.maxStdout === 'number' ? msg.maxStdout : 20000;
      capture = { stdout: [], stderr: [], bytes: 0, truncated: false };
      // 输入值快照：本次运行使用运行开始时携带的输入，运行期间修改输入不影响本次结果
      inputQueue = Array.isArray(msg.inputs) ? msg.inputs.map(String) : [];
      const code = msg.code;
      const t0 = performance.now();
      let runError = null;
      try {
        pyodide.runPython(code);
      } catch (err) {
        runError = err;
      }
      const dt = performance.now() - t0;
      // 代码结构分析（无论运行成败，均尝试分析用户最终代码；失败返回 null，不阻断结果）
      const analysis = analyzeCode(code);
      if (runError === null) {
        postRaw({
          type: 'result',
          runId: msg.runId,
          generation: msg.generation,
          result: {
            status: 'success',
            stdout: capture.stdout.join('\n'),
            stderr: capture.stderr.join('\n'),
            truncated: capture.truncated,
            executionTimeMs: Math.round(dt),
            analysis,
          },
        });
      } else {
        const rawErr = String((runError && runError.message) || runError || '');
        const isInputEOF = rawErr.includes('__PYW_INPUT_EOF__');
        const errorType = isInputEOF
          ? 'InputEOF'
          : String((runError && (runError.type || runError.name)) || 'Error');
        postRaw({
          type: 'result',
          runId: msg.runId,
          generation: msg.generation,
          result: {
            status: 'error',
            stdout: capture.stdout.join('\n'),
            stderr: capture.stderr.join('\n'),
            errorType,
            line: extractLine(runError),
            rawError: String((runError && runError.stack) || rawErr),
            truncated: capture.truncated,
            executionTimeMs: Math.round(dt),
            analysis,
          },
        });
      }
    }
  });
})();

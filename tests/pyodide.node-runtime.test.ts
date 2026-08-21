// @vitest-environment node
// ⚠️ 运行环境说明：本文件运行在「Node 进程」内的真实 Pyodide（CPython/WASM）上，
// 不是浏览器、不是 jsdom、不是模拟 Worker，也不经过最终构建产物。
// 它验证的是「Python 运行时语义 + 判定引擎」；浏览器端完整流程由 e2e/ 下的
// Playwright 真实浏览器测试覆盖。若无法加载 pyodide，整组测试跳过。
import { describe, it, expect } from 'vitest';
import { checkStep } from '../src/validation/engine';
import { normalizeResult } from '../src/engine/interpreter';
import { lesson1 } from '../src/course/lesson1';
import { lesson2 } from '../src/course/lesson2';
import type { CodeAnalysis } from '../src/course/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pyodide: any = null;
let loadFailed = false;
try {
  const { loadPyodide } = await import('pyodide');
  pyodide = await loadPyodide();
} catch {
  loadFailed = true;
}

interface RunOut {
  stdout: string;
  stderr: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error?: any;
}

function runPython(code: string): RunOut {
  const outChunks: string[] = [];
  const errChunks: string[] = [];
  pyodide.setStdout({ batched: (s: string) => outChunks.push(s) });
  pyodide.setStderr({ batched: (s: string) => errChunks.push(s) });
  try {
    pyodide.runPython(code);
    return { stdout: outChunks.join('\n'), stderr: errChunks.join('\n') };
  } catch (e) {
    return { stdout: outChunks.join('\n'), stderr: errChunks.join('\n'), error: e };
  }
}

const describePy = loadFailed ? describe.skip : describe;

describePy('Pyodide 集成冒烟（真实 Python 执行）', () => {
  it('print 输出被捕获', () => {
    const out = runPython('print("Hello, World!")');
    expect(out.stdout).toBe('Hello, World!');
  });

  it('支持中文输出与字符串拼接（变量）', () => {
    const out = runPython('name = "小明"\nprint("你好，" + name + "！")');
    expect(out.stdout).toBe('你好，小明！');
  });

  it('多次 print 分行输出', () => {
    const out = runPython('for i in range(3):\n    print(i)');
    expect(out.stdout).toBe('0\n1\n2');
  });

  it('有界循环正常执行（无限循环防护在 Worker 侧通过终止实现）', () => {
    const out = runPython('total = 0\nfor i in range(100000):\n    total += i\nprint(total)');
    expect(out.stdout).toBe('4999950000');
  });

  it('NameError 抛出且可识别类型', () => {
    const out = runPython('print(x)');
    expect(out.error).toBeTruthy();
    expect(String(out.error?.type ?? out.error?.name)).toContain('NameError');
  });

  it('SyntaxError 抛出且可识别类型', () => {
    const out = runPython('print("x"');
    expect(out.error).toBeTruthy();
    expect(String(out.error?.type ?? out.error?.name)).toContain('SyntaxError');
  });

  it('运行时错误（除零）抛出', () => {
    const out = runPython('print(1 / 0)');
    expect(out.error).toBeTruthy();
    expect(String(out.error?.type ?? out.error?.name)).toContain('ZeroDivisionError');
  });
});

/** 模拟 public/worker.js 的捕获逻辑，得到与浏览器一致的原始结果形状 */
function workerStyleRun(code: string) {
  const out = runPython(code);
  if (!out.error) {
    return normalizeResult({ status: 'success', stdout: out.stdout, stderr: out.stderr, executionTimeMs: 1 });
  }
  const errorType = String(out.error?.type ?? out.error?.name ?? 'Error');
  return normalizeResult({
    status: 'error',
    errorType,
    rawError: String(out.error?.stack ?? out.error?.message ?? out.error),
    stderr: out.stderr,
    line: undefined,
  });
}

describePy('第一课端到端：真实 Python 执行 → 标准化 → 验证判定', () => {
  const [s1, s2, s3, s4] = lesson1.steps;

  it('步骤 1：初始代码运行即通过（观察）', () => {
    const result = workerStyleRun(s1.starterCode);
    const out = checkStep(s1, { code: s1.starterCode, starterCode: s1.starterCode, result });
    expect(out.passed).toBe(true);
  });

  it('步骤 2：改成自己的名字后通过（不限定名字）', () => {
    const code = 'print("你好，小红！")';
    const result = workerStyleRun(code);
    const out = checkStep(s2, { code, starterCode: s2.starterCode, result });
    expect(out.passed).toBe(true);
  });

  it('步骤 2：不改代码直接运行则失败', () => {
    const result = workerStyleRun(s2.starterCode);
    const out = checkStep(s2, { code: s2.starterCode, starterCode: s2.starterCode, result });
    expect(out.passed).toBe(false);
  });

  it('步骤 3：修改变量名后通过（真实字符串拼接）', () => {
    const code = 'name = "小刚"\nprint("你好，" + name + "！")';
    const result = workerStyleRun(code);
    const out = checkStep(s3, { code, starterCode: s3.starterCode, result });
    expect(out.passed).toBe(true);
    expect(result.stdout).toBe('你好，小刚！');
  });

  it('步骤 4：独立挑战精确输出通过', () => {
    const code = 'print("我正在学习 Python！")';
    const result = workerStyleRun(code);
    const out = checkStep(s4, { code, starterCode: s4.starterCode, result });
    expect(out.passed).toBe(true);
  });

  it('步骤 4：输出内容不同（如漏字/错字）则判定失败', () => {
    const code = 'print("我正在学习python！")';
    const result = workerStyleRun(code);
    const out = checkStep(s4, { code, starterCode: s4.starterCode, result });
    expect(out.passed).toBe(false);
  });

  it('步骤 4：查看完整答案后须完成变式题', () => {
    const code = 'print("我正在认真学 Python！")';
    const result = workerStyleRun(code);
    const out = checkStep(s4, { code, starterCode: s4.starterCode, result }, { hintLevelRevealed: 3 });
    expect(out.passed).toBe(true);
  });

  it('语法错误经标准化后能给出友好提示与行号', () => {
    const out = runPython('print("你好")\nprint(1 + )');
    const errorType = String(out.error?.type ?? out.error?.name ?? 'Error');
    const result = normalizeResult({
      status: 'error',
      errorType,
      rawError: String(out.error?.stack ?? out.error?.message ?? out.error),
    });
    expect(result.status).toBe('syntax_error');
    expect(result.friendlyMessage).toBeTruthy();
    expect(result.line).toBe(2);
  });
});

describePy('第一课对抗性判定（真实 Python 执行）', () => {
  const [, , s3, s4] = lesson1.steps;
  const judge = (step: typeof s4, code: string, opts?: { hintLevelRevealed?: number }) =>
    checkStep(step, { code, starterCode: step.starterCode, result: workerStyleRun(code) }, opts);

  it('只写注释（无输出）→ 不通过', () => {
    expect(judge(s4, '# 我正在学习 Python！').passed).toBe(false);
  });

  it('目标文本赋值但不输出 → 不通过', () => {
    expect(judge(s4, 'x = "我正在学习 Python！"').passed).toBe(false);
  });

  it('多个 print 产生额外输出 → 不通过（精确匹配）', () => {
    expect(judge(s4, 'print("我正在学习 Python！")\nprint("额外一行")').passed).toBe(false);
  });

  it('先输出错误内容再输出正确内容 → 不通过', () => {
    expect(judge(s4, 'print("错的")\nprint("我正在学习 Python！")').passed).toBe(false);
  });

  it('全角/半角标点不混淆 → 不通过', () => {
    expect(judge(s4, 'print("我正在学习 Python!")').passed).toBe(false);
  });

  it('硬编码输出绕过步骤 3（print 不引用 name）→ 不通过', () => {
    const code = 'name = "小红"\nprint("你好，小红！")';
    expect(judge(s3, code).passed).toBe(false);
  });

  it('保留变量结构但实际不使用（输出仍为默认）→ 不通过', () => {
    const code = 'name = "小红"\nprint("你好，小明！")';
    expect(judge(s3, code).passed).toBe(false);
  });

  it('步骤 3 正确用变量 → 通过（真实执行）', () => {
    const code = 'name = "小红"\nprint("你好，" + name + "！")';
    expect(judge(s3, code).passed).toBe(true);
  });

  it('运行成功但产生 stderr → stdout 正确仍通过，stderr 被捕获', () => {
    const code = 'import sys\nprint("警告！", file=sys.stderr)\nprint("我正在学习 Python！")';
    const result = workerStyleRun(code);
    expect(result.status).toBe('success');
    expect(result.stderr).toContain('警告');
    const out = checkStep(s4, { code, starterCode: s4.starterCode, result });
    expect(out.passed).toBe(true);
  });

  it('查看完整答案后提交原题 → 不通过；变式答案 → 通过', () => {
    expect(judge(s4, 'print("我正在学习 Python！")', { hintLevelRevealed: 3 }).passed).toBe(false);
    expect(judge(s4, 'print("我正在认真学 Python！")', { hintLevelRevealed: 3 }).passed).toBe(true);
  });
});

/**
 * 第二课对抗性判定（真实 Python 执行 + 真实 Python ast 分析）。
 * 分析脚本与 public/worker.js 中的 ANALYSIS_SCRIPT 语义一致：
 * 提取赋值/数字与字符串常量/二元运算/print 参数来源。
 */
const ANALYZE_SCRIPT = [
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
  '        op = {ast.Add: "+", ast.Sub: "-", ast.Mult: "*", ast.Div: "/"}.get(type(node.op), "?")',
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
  '            names = [t.id for t in node.targets if isinstance(t, ast.Name)]',
  '            v = _summarize_value(node.value)',
  '            item = {"names": names, "valueKind": v["kind"]}',
  '            if v.get("value") is not None: item["value"] = v["value"]',
  '            if v.get("op"):',
  '                item["op"] = v["op"]',
  '                if v["op"] not in binop_ops: binop_ops.append(v["op"])',
  '            if v.get("refs"): item["refs"] = v["refs"]',
  '            assignments.append(item)',
  '        elif isinstance(node, ast.Expr) and isinstance(node.value, ast.Call) and isinstance(node.value.func, ast.Name) and node.value.func.id == "print":',
  '            for a in node.value.args:',
  '                s = _summarize_value(a)',
  '                prints.append({"argKind": s["kind"], "argName": (s.get("value") if s["kind"] == "name" else None), "refs": s.get("refs")})',
  '    return {"assignments": assignments, "prints": prints, "binopOps": binop_ops, "hasBinop": len(binop_ops) > 0}',
].join('\n');

function analyzePy(code: string): CodeAnalysis | undefined {
  try {
    pyodide.globals.set('__t_code', code);
    pyodide.runPython(ANALYZE_SCRIPT + '\n__t_result = _analyze_py(__t_code)');
    const proxy = pyodide.globals.get('__t_result');
    const out = proxy.toJs({ dict_converter: Object.fromEntries }) as unknown as CodeAnalysis;
    pyodide.globals.delete('__t_code');
    pyodide.globals.delete('__t_result');
    return out;
  } catch {
    return undefined;
  }
}

function judge2(
  step: typeof lesson2.steps[number],
  code: string,
  opts: { hintLevelRevealed?: number; experienced?: string[] } = {},
) {
  const out = runPython(code);
  const result = out.error
    ? normalizeResult({
        status: 'error',
        errorType: String(out.error?.type ?? out.error?.name ?? 'Error'),
        rawError: String(out.error?.stack ?? out.error?.message ?? out.error),
        stdout: out.stdout,
        stderr: out.stderr,
      })
    : normalizeResult({ status: 'success', stdout: out.stdout, stderr: out.stderr });
  return checkStep(
    step,
    {
      code,
      starterCode: step.starterCode,
      result,
      analysis: analyzePy(code),
      experiencedErrorTypes: opts.experienced,
    },
    { hintLevelRevealed: opts.hintLevelRevealed },
  );
}

describePy('第二课对抗性判定（真实 Python 执行 + 真实 AST）', () => {
  const [s1, s2, s3, s4, s5] = lesson2.steps;

  it('步骤 1：运行即通过', () => {
    expect(judge2(s1, s1.starterCode).passed).toBe(true);
  });

  it('步骤 2：未修改 count（count=4）→ 不通过', () => {
    expect(judge2(s2, 'price = 6\ncount = 4\ntotal = price * count\nprint(total)').passed).toBe(false);
  });

  it('步骤 2：count=5 正确修改 → 通过', () => {
    expect(judge2(s2, 'price = 6\ncount = 5\ntotal = price * count\nprint(total)').passed).toBe(true);
  });

  it('步骤 2：total 硬编码 30（不引用 price/count）→ 不通过', () => {
    expect(judge2(s2, 'price = 6\ncount = 5\ntotal = 30\nprint(total)').passed).toBe(false);
  });

  it('步骤 3：count=4 正确 → 通过', () => {
    expect(judge2(s3, 'money = 50\nprice = 8\ncount = 4\nspent = price * count\nleft = money - spent\nprint(left)').passed).toBe(true);
  });

  it('步骤 3：spent 硬编码 → 不通过', () => {
    expect(judge2(s3, 'money = 50\nprice = 8\ncount = 4\nspent = 32\nleft = money - spent\nprint(left)').passed).toBe(false);
  });

  it('步骤 4：未经历 TypeError 直接提交修复 → 不通过', () => {
    expect(judge2(s4, 'money = 50\nleft = money - 20\nprint(left)').passed).toBe(false);
  });

  it('步骤 4：经历 TypeError 后正确修复 → 通过', () => {
    expect(judge2(s4, 'money = 50\nleft = money - 20\nprint(left)', { experienced: ['TypeError'] }).passed).toBe(true);
  });

  it('步骤 4：经历 TypeError 但 money 仍是字符串（无法运行，输出不符）→ 不通过', () => {
    expect(judge2(s4, 'money = "50"\nprint(money)', { experienced: ['TypeError'] }).passed).toBe(false);
  });

  it('步骤 4：修复但硬编码输出 print(30) → 不通过', () => {
    expect(judge2(s4, 'money = 50\nprint(30)', { experienced: ['TypeError'] }).passed).toBe(false);
  });

  // ---- 步骤 5：独立项目 ----
  it('步骤 5：print(52) 硬编码 → 不通过', () => {
    expect(judge2(s5, 'print(52)').passed).toBe(false);
  });

  it('步骤 5：answer = 52; print(answer) → 不通过（无计算过程）', () => {
    expect(judge2(s5, 'answer = 52\nprint(answer)').passed).toBe(false);
  });

  it('步骤 5：无关变量 + print(52) → 不通过', () => {
    expect(judge2(s5, 'x = 1\ny = 2\nprint(52)').passed).toBe(false);
  });

  it('步骤 5：注释里写乘法和减法 → 不通过（AST 不解析注释）', () => {
    expect(judge2(s5, '# 10 * 7 - 18\nprint(52)').passed).toBe(false);
  });

  it('步骤 5：字符串里写 * 和 - → 不通过', () => {
    expect(judge2(s5, 'op = "* -"\nprint(52)').passed).toBe(false);
  });

  it('步骤 5：变量存在但没参与计算 → 不通过', () => {
    expect(judge2(s5, 'a = 10\nb = 7\nc = 18\nprint(52)').passed).toBe(false);
  });

  it('步骤 5：计算了但输出硬编码 → 不通过', () => {
    expect(judge2(s5, 'total = 10 * 7\nprint(52)').passed).toBe(false);
  });

  it('步骤 5：只用 70 - 18（无乘法）→ 不通过', () => {
    expect(judge2(s5, 'left = 70 - 18\nprint(left)').passed).toBe(false);
  });

  it('步骤 5：多变量两步计算（参考答案）→ 通过', () => {
    const code = 'daily_money = 10\ndays = 7\nstationery = 18\n\ntotal_money = daily_money * days\nleft = total_money - stationery\n\nprint(left)';
    expect(judge2(s5, code).passed).toBe(true);
  });

  it('步骤 5：不同英文变量名（合理拆分）→ 通过', () => {
    const code = 'per_day = 10\nnum_days = 7\ncost = 18\n\nearned = per_day * num_days\nremaining = earned - cost\n\nprint(remaining)';
    expect(judge2(s5, code).passed).toBe(true);
  });

  it('步骤 5：多余输出 → 不通过（精确匹配）', () => {
    const code = 'daily = 10\ndays = 7\ncost = 18\ntotal = daily * days\nleft = total - cost\nprint("计算中")\nprint(left)';
    expect(judge2(s5, code).passed).toBe(false);
  });

  it('步骤 5：print("52")（字符串）→ 不通过（输出依赖计算）', () => {
    expect(judge2(s5, 'print("52")').passed).toBe(false);
  });

  it('步骤 5：print("52") 与数字 52 区分（字符串被拦截）', () => {
    const str = judge2(s5, 'print("52")');
    expect(str.passed).toBe(false);
    const num = judge2(s5, 'a = 10\nb = 7\nc = 18\nt = a * b\nl = t - c\nprint(l)');
    expect(num.passed).toBe(true);
  });

  it('变式：硬编码 37 → 不通过', () => {
    expect(judge2(s5, 'print(37)', { hintLevelRevealed: 3 }).passed).toBe(false);
  });

  it('变式：正确变量计算（每天 12、5 天、花 23）→ 通过', () => {
    const code = 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)';
    expect(judge2(s5, code, { hintLevelRevealed: 3 }).passed).toBe(true);
  });

  it('查看完整答案后提交原题（输出 52）→ 不通过（变式切换）', () => {
    const code = 'daily = 10\ndays = 7\ncost = 18\ntotal = daily * days\nleft = total - cost\nprint(left)';
    expect(judge2(s5, code, { hintLevelRevealed: 3 }).passed).toBe(false);
  });
});

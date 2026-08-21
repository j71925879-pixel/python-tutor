// @vitest-environment node
// 第 8 课综合项目最小运行时测试：三场景验证 + 硬编码拦截 + 变式。
import { describe, it, expect } from 'vitest';
import { checkStep } from '../src/validation/engine';
import { normalizeResult } from '../src/engine/interpreter';
import { lesson8 } from '../src/course/lesson8';
import type { ExecutionResult } from '../src/course/types';

let pyodide: any = null;
let loadFailed = false;
try {
  const { loadPyodide } = await import('pyodide');
  pyodide = await loadPyodide();
} catch {
  loadFailed = true;
}

function installInput(queue: string[]) {
  pyodide.globals.set('__t_next_input', () => {
    if (queue.length === 0) throw new Error('__PYW_INPUT_EOF__');
    return String(queue.shift());
  });
  pyodide.runPython(
    'import builtins\n' +
      'def _t_input(prompt=""):\n' +
      '    return __t_next_input(prompt)\n' +
      'builtins.input = _t_input\n',
  );
}

function run(code: string, inputs: string[]): { stdout: string; error?: any } {
  const out: string[] = [];
  pyodide.setStdout({ batched: (s: string) => out.push(s) });
  installInput([...inputs]);
  try {
    pyodide.runPython(code);
    return { stdout: out.join('\n') };
  } catch (e) {
    return { stdout: out.join('\n'), error: e };
  }
}

function toResult(code: string, inputs: string[]): ExecutionResult {
  const r = run(code, inputs);
  if (!r.error) return normalizeResult({ status: 'success', stdout: r.stdout, stderr: '' });
  const raw = String(r.error?.message ?? r.error ?? '');
  const isEOF = raw.includes('__PYW_INPUT_EOF__');
  return normalizeResult({
    status: 'error',
    errorType: isEOF ? 'InputEOF' : String(r.error?.type ?? r.error?.name ?? 'Error'),
    rawError: String(r.error?.stack ?? raw),
    stdout: r.stdout,
    stderr: '',
  });
}

const FULL_CODE = [
  'def calculate_total(prices):',
  '    total = 0',
  '    for price in prices:',
  '        total = total + price',
  '    return total',
  '',
  '',
  'def checkout(prices):',
  '    total = calculate_total(prices)',
  '    if total >= 20:',
  '        total = total - 2',
  '    return total',
  '',
  '',
  'name = input("你叫什么名字？")',
  'budget_text = input("你的购物预算是多少？")',
  'budget = int(budget_text)',
  '',
  'items = ["牛奶", "面包", "苹果", "鸡蛋"]',
  'prices = [6, 8, 5, 4]',
  '',
  'print(f"{name}的购物清单：")',
  '',
  'for item in items:',
  '    print(f"- {item}")',
  '',
  'original_total = calculate_total(prices)',
  'payment = checkout(prices)',
  '',
  'print(f"原价：{original_total} 元")',
  'print(f"优惠后：{payment} 元")',
  '',
  'if budget >= payment:',
  '    left = budget - payment',
  '    print(f"预算足够，还剩 {left} 元")',
  'else:',
  '    need = payment - budget',
  '    print(f"预算不够，还差 {need} 元")',
].join('\n');

function judgeMilestone(step: { starterCode: string; validation: unknown }, code: string, inputs: string[], observedCases: { inputs: string[]; output: string }[]) {
  const result = toResult(code, inputs);
  return checkStep(
    step as never,
    { code, starterCode: (step as { starterCode: string }).starterCode, result, inputs, observedCases },
  );
}

const describePy = loadFailed ? describe.skip : describe;

describePy('第 8 课：综合项目（最小运行时测试）', () => {
  const [, m2, m3, m4, m5] = lesson8.steps;

  it('里程碑 2：calculate_total 函数输出 23', () => {
    const code = 'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\nprices = [6, 8, 5, 4]\nprint(calculate_total(prices))';
    expect(judgeMilestone(m2, code, [], []).passed).toBe(true);
  });

  it('里程碑 3：checkout 满减输出原价 23 和优惠后 21', () => {
    const code =
      'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\n\ndef checkout(prices):\n    total = calculate_total(prices)\n    if total >= 20:\n        total = total - 2\n    return total\n\nprices = [6, 8, 5, 4]\nprint(f"原价：{calculate_total(prices)} 元")\nprint(f"优惠后：{checkout(prices)} 元")';
    expect(judgeMilestone(m3, code, [], []).passed).toBe(true);
  });

  it('里程碑 4：输入姓名预算 → 优惠后 21 + 还剩 9', () => {
    const result = toResult(FULL_CODE, ['小雨', '30']);
    expect(result.stdout).toContain('小雨的购物清单');
    expect(result.stdout).toContain('优惠后：21');
    expect(result.stdout).toContain('还剩 9');
    expect(judgeMilestone(m4, FULL_CODE, ['小雨', '30'], []).passed).toBe(true);
  });

  it('里程碑 5：三个场景全部通过', () => {
    const cases = [];
    for (const [name, budget] of [
      ['小雨', '30'],
      ['阿杰', '20'],
      ['小林', '21'],
    ] as const) {
      const r = toResult(FULL_CODE, [name, budget]);
      cases.push({ inputs: [name, budget], output: r.stdout });
    }
    expect(judgeMilestone(m5, FULL_CODE, ['小雨', '30'], cases).passed).toBe(true);
  });

  it('里程碑 5：明显硬编码单一输出不能通过', () => {
    const hardcode = 'name = input("你叫什么名字？")\nbudget_text = input("你的购物预算是多少？")\nbudget = int(budget_text)\nprint(f"{name}的购物清单：")\nprint("原价：23 元")\nprint("优惠后：21 元")\nprint("预算足够，还剩 9 元")';
    const cases = [];
    for (const [name, budget] of [
      ['小雨', '30'],
      ['阿杰', '20'],
      ['小林', '21'],
    ] as const) {
      const r = toResult(hardcode, [name, budget]);
      cases.push({ inputs: [name, budget], output: r.stdout });
    }
    expect(judgeMilestone(m5, hardcode, ['小雨', '30'], cases).passed).toBe(false);
  });

  it('变式：满 30 减 5（31 → 26）通过', () => {
    const variant = FULL_CODE
      .replace('items = ["牛奶", "面包", "苹果", "鸡蛋"]', 'items = ["铅笔", "橡皮", "尺子"]')
      .replace('prices = [6, 8, 5, 4]', 'prices = [10, 12, 9]')
      .replace('if total >= 20:\n        total = total - 2', 'if total >= 30:\n        total = total - 5');
    const cases = [];
    for (const [name, budget] of [
      ['小雨', '30'],
      ['阿杰', '25'],
    ] as const) {
      const r = toResult(variant, [name, budget]);
      cases.push({ inputs: [name, budget], output: r.stdout });
    }
    expect(judgeMilestone(m5, variant, ['小雨', '30'], cases, )).not.toBeNull();
    const result = checkStep(
      m5 as never,
      { code: variant, starterCode: m5.starterCode, result: toResult(variant, ['小雨', '30']), inputs: ['小雨', '30'], observedCases: cases },
      { hintLevelRevealed: 3 },
    );
    expect(result.passed).toBe(true);
  });
});

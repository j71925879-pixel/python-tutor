// @vitest-environment node
// 第 5/6/7 课最小运行时测试：真实 Pyodide + 判定引擎。
import { describe, it, expect } from 'vitest';
import { checkStep } from '../src/validation/engine';
import { normalizeResult } from '../src/engine/interpreter';
import { lesson5 } from '../src/course/lesson5';
import { lesson6 } from '../src/course/lesson6';
import { lesson7 } from '../src/course/lesson7';
import type { ExecutionResult } from '../src/course/types';

let pyodide: any = null;
let loadFailed = false;
try {
  const { loadPyodide } = await import('pyodide');
  pyodide = await loadPyodide();
} catch {
  loadFailed = true;
}

function run(code: string): { stdout: string; error?: any } {
  const out: string[] = [];
  pyodide.setStdout({ batched: (s: string) => out.push(s) });
  try {
    pyodide.runPython(code);
    return { stdout: out.join('\n') };
  } catch (e) {
    return { stdout: out.join('\n'), error: e };
  }
}

function toResult(code: string): ExecutionResult {
  const r = run(code);
  if (!r.error) return normalizeResult({ status: 'success', stdout: r.stdout, stderr: '' });
  return normalizeResult({
    status: 'error',
    errorType: String(r.error?.type ?? r.error?.name ?? 'Error'),
    rawError: String(r.error?.stack ?? r.error?.message ?? r.error),
    stdout: r.stdout,
    stderr: '',
  });
}

function judge(step: { starterCode: string; validation: unknown }, code: string, opts: { hintLevelRevealed?: number } = {}) {
  const result = toResult(code);
  return checkStep(
    step as never,
    { code, starterCode: (step as { starterCode: string }).starterCode, result },
    { hintLevelRevealed: opts.hintLevelRevealed },
  );
}

const describePy = loadFailed ? describe.skip : describe;

describePy('第 5 课：列表（最小运行时测试）', () => {
  const [, s2, s3, s4, s5] = lesson5.steps;

  it('步骤 2：索引 1 → 面包 通过；越界索引报 IndexError', () => {
    expect(judge(s2, 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping[1])').passed).toBe(true);
    const r = run('shopping = ["牛奶", "面包", "苹果"]\nprint(shopping[5])');
    expect(String(r.error?.type ?? r.error?.name)).toContain('IndexError');
  });

  it('步骤 3：加「鸡蛋」→ 输出 4', () => {
    expect(judge(s3, 'shopping = ["牛奶", "面包", "苹果", "鸡蛋"]\nprint(len(shopping))').passed).toBe(true);
  });

  it('步骤 4：append 加「鸡蛋」通过', () => {
    expect(judge(s4, 'shopping = ["牛奶", "面包"]\nshopping.append("苹果")\nshopping.append("鸡蛋")\nprint(shopping)').passed).toBe(true);
  });

  it('步骤 5：独立项目通过（四商品 + 数量 4）', () => {
    const code = 'shopping = ["牛奶", "面包", "苹果"]\nshopping.append("鸡蛋")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")';
    expect(judge(s5, code).passed).toBe(true);
  });

  it('步骤 5：缺少 append 不通过；变式通过', () => {
    expect(judge(s5, 'shopping = ["牛奶", "面包", "苹果", "鸡蛋"]\nprint(f"一共有 {len(shopping)} 件商品")').passed).toBe(false);
    const variant = 'shopping = ["铅笔", "橡皮"]\nshopping.append("尺子")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")';
    expect(judge(s5, variant, { hintLevelRevealed: 3 }).passed).toBe(true);
  });
});

describePy('第 6 课：循环（最小运行时测试）', () => {
  const [, s2, s3, s4, s5] = lesson6.steps;

  it('步骤 2：f-string 格式输出通过', () => {
    const code = 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(f"要买：{item}")';
    expect(judge(s2, code).passed).toBe(true);
  });

  it('步骤 3：range(5) 通过', () => {
    const code = 'for number in range(5):\n    print("检查购物清单")';
    expect(judge(s3, code).passed).toBe(true);
  });

  it('步骤 4：增加价格 4 → 23', () => {
    const code = 'prices = [6, 8, 5, 4]\ntotal = 0\n\nfor price in prices:\n    total = total + price\n\nprint(total)';
    expect(judge(s4, code).passed).toBe(true);
  });

  it('步骤 5：独立项目通过（总价 19 元）；硬编码总价不通过', () => {
    const ok = 'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\nfor item in items:\n    print(item)\n\ntotal = 0\nfor price in prices:\n    total = total + price\n\nprint(f"总价：{total} 元")';
    expect(judge(s5, ok).passed).toBe(true);
    const hardcode = 'for item in ["牛奶", "面包", "苹果"]:\n    print(item)\nprint("总价：19 元")';
    expect(judge(s5, hardcode).passed).toBe(false);
  });

  it('步骤 5：变式（总价 10 元）通过', () => {
    const variant = 'items = ["铅笔", "橡皮", "尺子"]\nprices = [2, 3, 5]\n\nfor item in items:\n    print(item)\n\ntotal = 0\nfor price in prices:\n    total = total + price\n\nprint(f"总价：{total} 元")';
    expect(judge(s5, variant, { hintLevelRevealed: 3 }).passed).toBe(true);
  });
});

describePy('第 7 课：函数（最小运行时测试）', () => {
  const [, s2, s3, s4, s5] = lesson7.steps;

  it('步骤 2：两次调用输出两行商品', () => {
    const code = 'def show_item(item):\n    print(f"商品：{item}")\n\nshow_item("牛奶")\nshow_item("面包")';
    expect(judge(s2, code).passed).toBe(true);
  });

  it('步骤 3：第二个价格改 10 → 16', () => {
    const code = 'def add_price(price1, price2):\n    total = price1 + price2\n    return total\n\nresult = add_price(6, 10)\nprint(result)';
    expect(judge(s3, code).passed).toBe(true);
  });

  it('步骤 4：价格列表加 4 → 23', () => {
    const code = 'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\nresult = calculate_total([6, 8, 5, 4])\nprint(result)';
    expect(judge(s4, code).passed).toBe(true);
  });

  it('步骤 5：双测试通过（19 和 21）', () => {
    const code = 'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 20:\n        total = total - 2\n    return total\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))';
    expect(judge(s5, code).passed).toBe(true);
  });

  it('步骤 5：硬编码 19/21 不通过；变式（满 30 减 5）通过', () => {
    expect(judge(s5, 'print(19)\nprint(21)').passed).toBe(false);
    const variant =
      'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 30:\n        total = total - 5\n    return total\n\nprint(checkout([10, 12]))\nprint(checkout([10, 12, 9]))';
    expect(judge(s5, variant, { hintLevelRevealed: 3 }).passed).toBe(true);
  });
});

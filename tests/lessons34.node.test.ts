// @vitest-environment node
// 第 3/4 课最小运行时测试：真实 Pyodide + input() 输入队列 + 判定引擎。
// 模拟 public/worker.js 的 input() 安装逻辑（从队列读取，不足抛 EOF）。
import { describe, it, expect } from 'vitest';
import { checkStep } from '../src/validation/engine';
import { normalizeResult } from '../src/engine/interpreter';
import { lesson3 } from '../src/course/lesson3';
import { lesson4 } from '../src/course/lesson4';
import type { ExecutionResult } from '../src/course/types';

let pyodide: any = null;
let loadFailed = false;
try {
  const { loadPyodide } = await import('pyodide');
  pyodide = await loadPyodide();
} catch {
  loadFailed = true;
}

/** 安装 input()（与 worker.js 一致：从队列读，不足抛 EOF） */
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

function judge(
  step: { starterCode: string; validation: unknown },
  code: string,
  inputs: string[],
  extra: { experienced?: string[]; observedOutputs?: string[]; observedCases?: { inputs: string[]; output: string }[] } = {},
) {
  const result = toResult(code, inputs);
  return checkStep(
    step as never,
    {
      code,
      starterCode: (step as { starterCode: string }).starterCode,
      result,
      inputs,
      experiencedErrorTypes: extra.experienced,
      observedOutputs: extra.observedOutputs,
      observedCases: extra.observedCases,
    },
  );
}

const describePy = loadFailed ? describe.skip : describe;

describePy('第 3 课：输入与转换（最小运行时测试）', () => {
  const [, s2, , s4, s5] = lesson3.steps;

  it('步骤 1/2：输入姓名后完成问候（输出包含输入值）', () => {
    const code = 'name = input("你叫什么名字？")\nprint(f"你好，{name}！")';
    expect(judge(s2, code, ['小雨']).passed).toBe(true);
  });

  it('步骤 3：input() 数字未转换时报 TypeError', () => {
    const r = run('age = input("你今年几岁？")\nnext_age = age + 1\nprint(next_age)', ['18']);
    expect(r.error).toBeTruthy();
    expect(String(r.error?.type ?? r.error?.name)).toContain('TypeError');
  });

  it('步骤 4：使用 int() 后输出正确（18 → 19）', () => {
    const code = 'age_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(next_age)';
    expect(judge(s4, code, ['18']).passed).toBe(true);
  });

  it('步骤 5：独立项目用两项输入完成（小雨/18 → 明年 19 岁）', () => {
    const code =
      'name = input("你叫什么名字？")\nage_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(f"{name}，你明年 {next_age} 岁！")';
    expect(judge(s5, code, ['小雨', '18']).passed).toBe(true);
  });

  it('步骤 5：硬编码名字（不读 input）不能通过', () => {
    const code = 'name = "小雨"\nage_text = input("你今年几岁？")\nage = int(age_text)\nprint(f"{name}，你明年 {age + 1} 岁！")';
    // 输入换成别的名字 → 输出不含输入值 → 拦截
    expect(judge(s5, code, ['阿杰', '18']).passed).toBe(false);
  });

  it('输入不足：InputEOF 友好错误', () => {
    const r = toResult('name = input("名字？")\nage = input("年龄？")\nprint(name)', ['小雨']);
    expect(r.status).toBe('runtime_error');
    expect(r.errorType).toBe('InputEOF');
  });
});

describePy('第 4 课：条件判断（最小运行时测试）', () => {
  const [s1, s2, s3, , s5] = lesson4.steps;

  it('步骤 1：age=16 输出 False 通过', () => {
    expect(judge(s1, 'age = 16\nprint(age >= 18)', []).passed).toBe(true);
  });

  it('步骤 2：if/else 正确答案（age=20 → 成人票）通过', () => {
    const code = 'age = 20\n\nif age >= 18:\n    print("可以买成人票")\nelse:\n    print("可以买学生票")';
    expect(judge(s2, code, []).passed).toBe(true);
  });

  it('步骤 3：缺少缩进得到 IndentationError（友好引导）', () => {
    const r = run('age = 16\n\nif age < 18:\nprint("未成年")', []);
    expect(r.error).toBeTruthy();
    expect(String(r.error?.type ?? r.error?.name)).toContain('IndentationError');
    // 修复缩进 + 经历过错误 → 通过
    const fixed = 'age = 16\n\nif age < 18:\n    print("未成年")';
    expect(judge(s3, fixed, [], { experienced: ['IndentationError'] }).passed).toBe(true);
  });

  it('步骤 5：三个年龄用例都通过', () => {
    const code =
      'age_text = input("请输入年龄：")\nage = int(age_text)\n\nif age < 6:\n    print("免票")\nelif age < 18:\n    print("学生票")\nelse:\n    print("成人票")';
    const out5 = run(code, ['5']).stdout;
    const out12 = run(code, ['12']).stdout;
    const out25 = run(code, ['25']).stdout;
    const observedCases = [
      { inputs: ['5'], output: out5 },
      { inputs: ['12'], output: out12 },
      { inputs: ['25'], output: out25 },
    ];
    expect(judge(s5, code, ['25'], { observedCases }).passed).toBe(true);
  });

  it('步骤 5：明显错误实现（硬编码）不能通过', () => {
    const code = 'print("免票")';
    const observedCases = [
      { inputs: ['5'], output: '免票' },
      { inputs: ['12'], output: '免票' }, // 错误：12 也应输出免票
      { inputs: ['25'], output: '免票' },
    ];
    expect(judge(s5, code, ['5'], { observedCases }).passed).toBe(false);
  });
});

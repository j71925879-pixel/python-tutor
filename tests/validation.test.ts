import { describe, it, expect } from 'vitest';
import { checkStep, evaluateRule, normalizeOutput } from '../src/validation/engine';
import type { ExecutionResult, Step } from '../src/course/types';

const ok = (stdout: string, extra: Partial<ExecutionResult> = {}): ExecutionResult => ({
  status: 'success',
  stdout,
  stderr: '',
  ...extra,
});

const step: Step = {
  id: 's1',
  title: '测试步骤',
  explanation: '',
  task: '',
  starterCode: 'print("Hello, World!")\n',
  hints: [],
  successMessage: '成功',
  validation: {
    type: 'all',
    rules: [
      { type: 'executed_successfully' },
      { type: 'stdout_equals', text: '我正在学习 Python！' },
    ],
  },
  variantValidation: {
    type: 'all',
    rules: [
      { type: 'executed_successfully' },
      { type: 'stdout_equals', text: '我正在认真学 Python！' },
    ],
  },
};

describe('normalizeOutput', () => {
  it('去除首尾空白并统一换行', () => {
    expect(normalizeOutput('  abc\r\n')).toBe('abc');
  });
});

describe('evaluateRule', () => {
  it('stdout_equals 精确匹配（忽略首尾空白）', () => {
    const r = { type: 'stdout_equals' as const, text: '你好' };
    expect(evaluateRule(r, { code: '', starterCode: '', result: ok('你好\n') }).passed).toBe(true);
    expect(evaluateRule(r, { code: '', starterCode: '', result: ok('你 好') }).passed).toBe(false);
  });

  it('stdout_contains 部分包含', () => {
    const r = { type: 'stdout_contains' as const, text: 'World' };
    expect(evaluateRule(r, { code: '', starterCode: '', result: ok('Hello, World!') }).passed).toBe(true);
    expect(evaluateRule(r, { code: '', starterCode: '', result: ok('Hello') }).passed).toBe(false);
  });

  it('code_changed 比较代码与初始代码', () => {
    const r = { type: 'code_changed' as const };
    expect(evaluateRule(r, { code: 'print("x")', starterCode: 'print("x")' , result: ok('x')}).passed).toBe(false);
    expect(evaluateRule(r, { code: 'print("y")', starterCode: 'print("x")' , result: ok('y')}).passed).toBe(true);
  });

  it('code_matches 正则检查（name = "…" 赋值）', () => {
    const r = { type: 'code_matches' as const, pattern: 'name\\s*=\\s*["\']', description: '要有变量赋值' };
    expect(evaluateRule(r, { code: 'name = "小红"', starterCode: '', result: ok('x') }).passed).toBe(true);
    expect(evaluateRule(r, { code: 'print(name)', starterCode: '', result: ok('x') }).passed).toBe(false);
  });

  it('all 规则短路返回第一个失败项', () => {
    const r = {
      type: 'all' as const,
      rules: [{ type: 'executed_successfully' as const }, { type: 'stdout_equals' as const, text: '目标' }],
    };
    const failed = evaluateRule(r, { code: '', starterCode: '', result: ok('别的') });
    expect(failed.passed).toBe(false);
    expect(failed.expected).toContain('目标');
  });
});

describe('checkStep 与变式', () => {
  it('未看答案时按原验证判定', () => {
    const out = checkStep(step, { code: '', starterCode: step.starterCode, result: ok('我正在学习 Python！') });
    expect(out.passed).toBe(true);
  });

  it('输出不符时判定失败并给出期望/实际', () => {
    const out = checkStep(step, { code: '', starterCode: step.starterCode, result: ok('我') });
    expect(out.passed).toBe(false);
    expect(out.expected).toContain('我正在学习 Python！');
    expect(out.actual).toContain('我');
  });

  it('查看完整答案（>=3 级）后切换为变式验证', () => {
    const orig = checkStep(step, { code: '', starterCode: step.starterCode, result: ok('我正在学习 Python！') }, { hintLevelRevealed: 3 });
    expect(orig.passed).toBe(false);
    const variant = checkStep(step, { code: '', starterCode: step.starterCode, result: ok('我正在认真学 Python！') }, { hintLevelRevealed: 3 });
    expect(variant.passed).toBe(true);
  });
});

import { describe, it, expect } from 'vitest';
import { checkStep } from '../src/validation/engine';
import { lesson1 } from '../src/course/lesson1';
import type { ExecutionResult, Step } from '../src/course/types';

/**
 * 第一课答案判定的对抗性测试。
 * 明确每步验证什么：
 *  - 步骤 1：验证「观察/运行」——成功执行且输出包含 Hello, World!
 *  - 步骤 2：验证「确实修改了内容并产生相应输出」——成功 + 代码已改 + 输出非空且 ≠ 原文
 *  - 步骤 3：验证「变量被赋值且实际参与输出」——name 赋值 + print 使用 name + 变量值出现在输出
 *  - 步骤 4：验证「独立产出精确目标结果」——成功 + stdout 精确等于目标（允许首尾空白，由课程数据决定）
 * 多余输出是否允许：步骤 4 为精确匹配（不允许额外输出）；stderr 不参与任何步骤判定（反馈区会展示）。
 */

const [s1, s2, s3, s4] = lesson1.steps;

function judge(step: Step, code: string, stdout: string, opts: { hintLevelRevealed?: number } = {}) {
  const result: ExecutionResult = { status: 'success', stdout, stderr: '' };
  return checkStep(step, { code, starterCode: step.starterCode, result }, opts);
}

function judgeWithError(step: Step, code: string) {
  const result: ExecutionResult = { status: 'syntax_error', stdout: '', stderr: '', errorType: 'SyntaxError' };
  return checkStep(step, { code, starterCode: step.starterCode, result });
}

describe('步骤 1（观察/运行）对抗', () => {
  it('基线：运行成功且输出包含 Hello, World! → 通过', () => {
    expect(judge(s1, s1.starterCode, 'Hello, World!').passed).toBe(true);
  });
  it('语法错误 → 不通过', () => {
    expect(judgeWithError(s1, s1.starterCode).passed).toBe(false);
  });
  it('输出缺少目标文字 → 不通过', () => {
    expect(judge(s1, s1.starterCode, 'hello world').passed).toBe(false);
  });
});

describe('步骤 2（修改内容）对抗', () => {
  it('基线：改成中文名字 → 通过', () => {
    const code = 'print("你好，小明！")';
    expect(judge(s2, code, '你好，小明！').passed).toBe(true);
  });
  it('未修改代码（原文运行）→ 不通过', () => {
    expect(judge(s2, s2.starterCode, 'Hello, World!').passed).toBe(false);
  });
  it('只改代码但输出仍为原文 → 不通过（输出没有变化）', () => {
    const code = 'print("Hello, World!")';
    expect(judge(s2, code, 'Hello, World!').passed).toBe(false);
  });
});

describe('步骤 3（变量学习目标）对抗', () => {
  it('基线：改 name 值 + print 使用 name → 通过', () => {
    const code = 'name = "小红"\nprint("你好，" + name + "！")';
    expect(judge(s3, code, '你好，小红！').passed).toBe(true);
  });
  it('硬编码输出绕过（print 不引用 name）→ 不通过', () => {
    const code = 'name = "小红"\nprint("你好，小红！")';
    expect(judge(s3, code, '你好，小红！').passed).toBe(false);
  });
  it('保留变量结构但实际不使用（输出仍为默认）→ 不通过', () => {
    const code = 'name = "小红"\nprint("你好，小明！")';
    expect(judge(s3, code, '你好，小明！').passed).toBe(false);
  });
  it('变量值未出现在输出 → 不通过', () => {
    const code = 'name = "小红"\nprint("你好，" + other + "！")';
    expect(judge(s3, code, '你好，小刚！').passed).toBe(false);
  });
  it('只赋值不输出 → 不通过', () => {
    const code = 'name = "小红"';
    expect(judge(s3, code, '').passed).toBe(false);
  });
  it('改变量名为 n（不是 name）→ 不通过（任务要求使用 name 变量）', () => {
    const code = 'n = "小红"\nprint("你好，" + n + "！")';
    expect(judge(s3, code, '你好，小红！').passed).toBe(false);
  });
});

describe('步骤 4（独立产出精确结果）对抗', () => {
  it('基线：精确输出 → 通过', () => {
    const code = 'print("我正在学习 Python！")';
    expect(judge(s4, code, '我正在学习 Python！').passed).toBe(true);
  });
  it('只写注释中的目标文本（无输出）→ 不通过', () => {
    const code = '# 我正在学习 Python！';
    expect(judge(s4, code, '').passed).toBe(false);
  });
  it('目标文本赋值但不输出 → 不通过', () => {
    const code = 'x = "我正在学习 Python！"';
    expect(judge(s4, code, '').passed).toBe(false);
  });
  it('多个 print 产生额外输出 → 不通过（精确匹配）', () => {
    const code = 'print("我正在学习 Python！")\nprint("再来一行")';
    expect(judge(s4, code, '我正在学习 Python！\n再来一行').passed).toBe(false);
  });
  it('先输出错误内容再输出正确内容 → 不通过', () => {
    const code = 'print("错误内容")\nprint("我正在学习 Python！")';
    expect(judge(s4, code, '错误内容\n我正在学习 Python！').passed).toBe(false);
  });
  it('输出前后多余空格/换行 → 通过（课程数据明确允许首尾空白）', () => {
    const code = 'print("我正在学习 Python！")';
    expect(judge(s4, code, '\n\n我正在学习 Python！\n\n').passed).toBe(true);
  });
  it('全角/半角标点不混淆 → 不通过', () => {
    const code = 'print("我正在学习 Python!")';
    expect(judge(s4, code, '我正在学习 Python!').passed).toBe(false);
  });
  it('多一个空格 → 不通过', () => {
    const code = 'print("我正在学习  Python！")';
    expect(judge(s4, code, '我正在学习  Python！').passed).toBe(false);
  });
  it('查看完整答案后提交原题 → 不通过（变式切换）', () => {
    const code = 'print("我正在学习 Python！")';
    expect(judge(s4, code, '我正在学习 Python！', { hintLevelRevealed: 3 }).passed).toBe(false);
    const variant = 'print("我正在认真学 Python！")';
    expect(judge(s4, variant, '我正在认真学 Python！', { hintLevelRevealed: 3 }).passed).toBe(true);
  });
  it('运行成功但产生 stderr → 仍按 stdout 判定（通过），stderr 由反馈区展示', () => {
    const code = 'import sys\nsys.stderr.write("警告")\nprint("我正在学习 Python！")';
    const result: ExecutionResult = { status: 'success', stdout: '我正在学习 Python！', stderr: '警告' };
    const out = checkStep(s4, { code, starterCode: s4.starterCode, result });
    expect(out.passed).toBe(true);
  });
  it('语法错误 → 不通过', () => {
    expect(judgeWithError(s4, 'print("x"').passed).toBe(false);
  });
});

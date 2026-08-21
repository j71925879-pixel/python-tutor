import { describe, it, expect } from 'vitest';
import { course, getLesson, lessonsInOrder } from '../src/course';
import { lesson1 } from '../src/course/lesson1';
import { lesson2 } from '../src/course/lesson2';

describe('课程数据完整性', () => {
  it('第一课包含 4 个步骤，id 全局唯一', () => {
    expect(lesson1.steps).toHaveLength(4);
    const ids = lesson1.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    // 与注册表一致
    expect(getLesson('lesson-1')).toBe(lesson1);
  });

  it('每个步骤都有：讲解、任务、初始代码、成功说明、验证规则', () => {
    for (const s of lesson1.steps) {
      expect(s.explanation.length).toBeGreaterThan(0);
      expect(s.task.length).toBeGreaterThan(0);
      expect(s.starterCode.length).toBeGreaterThan(0);
      expect(s.successMessage.length).toBeGreaterThan(0);
      expect(s.validation).toBeDefined();
      expect(s.hints.length).toBeGreaterThanOrEqual(0);
    }
  });

  it('独立挑战（第 4 步）提供三级渐进提示并带变式验证', () => {
    const challenge = lesson1.steps[3];
    expect(challenge.hints.map((h) => h.level)).toEqual([1, 2, 3]);
    expect(challenge.variantValidation).toBeDefined();
    expect(challenge.variantTask).toBeDefined();
  });

  it('前两步的验证要求“代码已修改”或输出差异，避免固定答案', () => {
    const step2 = lesson1.steps[1];
    const step3 = lesson1.steps[2];
    // 步骤 2：必须修改代码 + 输出与原文不同
    expect(step2.validation).toMatchObject({ type: 'all' });
    // 步骤 3：保留变量赋值 + 输出变化
    const rules = (step3.validation as { rules: unknown[] }).rules;
    expect(rules.some((r) => (r as { type: string }).type === 'code_matches')).toBe(true);
  });

  it('步骤 1 不要求修改代码，只要求成功执行且输出包含 Hello, World!', () => {
    const step1 = lesson1.steps[0];
    expect(step1.starterCode.trim()).toBe('print("Hello, World!")');
    const rules = (step1.validation as { rules: unknown[] }).rules;
    const types = rules.map((r) => (r as { type: string }).type);
    expect(types).toContain('executed_successfully');
    expect(types).toContain('stdout_contains');
  });

  it('课程注册表：五章，第 1-8 课全部真实，第 8 课为综合项目', () => {
    expect(course.chapters.map((c) => c.id)).toEqual(['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4', 'chapter-5']);
    expect(course.chapters[0].lessonIds).toEqual(['lesson-1', 'lesson-2']);
    expect(course.chapters[1].lessonIds).toEqual(['lesson-3', 'lesson-4']);
    expect(course.chapters[2].lessonIds).toEqual(['lesson-5', 'lesson-6']);
    expect(course.chapters[3].lessonIds).toEqual(['lesson-7']);
    expect(course.chapters[4].lessonIds).toEqual(['lesson-8']);
    expect(lessonsInOrder().map((x) => x.lessonId)).toEqual([
      'lesson-1', 'lesson-2', 'lesson-3', 'lesson-4', 'lesson-5', 'lesson-6', 'lesson-7', 'lesson-8',
    ]);
    for (const id of ['lesson-1', 'lesson-2', 'lesson-3', 'lesson-4', 'lesson-5', 'lesson-6', 'lesson-7', 'lesson-8']) {
      expect(getLesson(id)?.comingSoon).toBeFalsy();
    }
    expect(getLesson('lesson-5')?.chapterId).toBe('chapter-3');
    expect(getLesson('lesson-7')?.chapterId).toBe('chapter-4');
    expect(getLesson('lesson-8')?.isProject).toBe(true);
    expect(getLesson('lesson-8')?.steps).toHaveLength(5);
    expect(getLesson('lesson-8')?.completionPage?.points.length).toBeGreaterThanOrEqual(5);
  });

  it('第 3 课：5 个步骤，输入声明与错误引导完整', () => {
    const l3 = getLesson('lesson-3')!;
    expect(l3.steps).toHaveLength(5);
    for (const s of l3.steps) {
      expect(s.validation).toBeDefined();
      expect(s.successMessage.length).toBeGreaterThan(0);
    }
    expect(l3.steps[0].inputs?.[0]?.label).toBe('名字');
    expect(l3.steps[3].errorGuidance?.ValueError?.friendlyMessage).toContain('数字');
    expect(l3.steps[4].inputs?.length).toBe(2);
    expect(l3.steps[4].variantTask).toContain('阿杰');
  });

  it('第 4 课：5 个步骤，缩进错误引导与三用例验证', () => {
    const l4 = getLesson('lesson-4')!;
    expect(l4.steps).toHaveLength(5);
    expect(l4.steps[2].errorGuidance?.IndentationError?.friendlyMessage).toContain('缩进');
    expect(l4.steps[3].validation).toBeDefined();
    const s5 = l4.steps[4];
    expect(s5.inputs?.[0]?.label).toBe('年龄');
    const rules = (s5.validation as { rules: { type: string; cases?: { input: string }[] }[] }).rules;
    const cases = rules.find((r) => r.type === 'all_cases_pass')?.cases ?? [];
    expect(cases.map((c) => c.input)).toEqual(['5', '12', '25']);
  });

  it('第二课：5 个步骤，id 唯一，每步含讲解/任务/初始代码/验证/成功说明', () => {
    expect(lesson2.steps).toHaveLength(5);
    const ids = lesson2.steps.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of lesson2.steps) {
      expect(s.explanation.length).toBeGreaterThan(0);
      expect(s.task.length).toBeGreaterThan(0);
      expect(s.starterCode.length).toBeGreaterThan(0);
      expect(s.successMessage.length).toBeGreaterThan(0);
      expect(s.validation).toBeDefined();
    }
  });

  it('第二课步骤 4：提供错误引导且需先经历 TypeError', () => {
    const s4 = lesson2.steps[3];
    expect(s4.starterCode).toContain('"50"');
    expect(s4.errorGuidance?.TypeError?.friendlyMessage).toContain('文字');
    const rules = (s4.validation as { rules: { type: string }[] }).rules;
    const must = rules.find((r) => r.type === 'must_experience_error') as { errorTypes: string[] } | undefined;
    expect(must?.errorTypes).toContain('TypeError');
  });

  it('第二课步骤 5：三级提示 + 变式题 + 按题总结', () => {
    const s5 = lesson2.steps[4];
    expect(s5.hints.map((h) => h.level)).toEqual([1, 2, 3]);
    expect(s5.variantValidation).toBeDefined();
    expect(s5.variantTask).toContain('37');
    expect(s5.successSummary?.original).toContain('10');
    expect(s5.successSummary?.original).toContain('52');
    expect(s5.successSummary?.variant).toContain('37');
    expect(s5.variantHints?.length).toBeGreaterThanOrEqual(2);
  });

  it('变式题与答案不同（确实是“轻微变化”）', () => {
    const challenge = lesson1.steps[3];
    type TextRule = { type: string; text: string };
    const rules = (challenge.validation as { rules: TextRule[] }).rules;
    const variantRules = (challenge.variantValidation as { rules: TextRule[] }).rules;
    const answer = rules.find((r) => r.type === 'stdout_equals')!.text;
    const variant = variantRules.find((r) => r.type === 'stdout_equals')!.text;
    expect(answer).toBe('我正在学习 Python！');
    expect(variant).toBe('我正在认真学 Python！');
    expect(answer).not.toBe(variant);
  });
});

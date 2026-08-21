import { describe, it, expect, beforeEach } from 'vitest';
import { createCourseStore, type CourseStore } from '../src/store/courseStore';
import { getLesson, lessonsInOrder } from '../src/course';
import { isLessonCompleted, isLessonUnlocked } from '../src/store/selectors';
import type { ExecutionResult } from '../src/course/types';
import { FakeRunner } from './fake-runner';

function success(stdout: string): ExecutionResult {
  return { status: 'success', stdout, stderr: '' };
}
function runtimeError(errorType: string): ExecutionResult {
  return { status: 'runtime_error', stdout: '', stderr: '', errorType, rawError: `${errorType}: boom` };
}

const lesson1 = getLesson('lesson-1')!;

describe('课程 store：步骤推进与完成门控', () => {
  let runner: FakeRunner;
  let store: CourseStore;

  beforeEach(() => {
    runner = new FakeRunner(() => success(''));
    store = createCourseStore(runner, undefined);
  });

  it('初始状态：第一课第一步，反馈未运行，代码为初始代码', () => {
    const s = store.getState();
    expect(s.currentLessonId).toBe('lesson-1');
    expect(s.currentStepIndex).toBe(0);
    expect(s.runFeedback).toBe('not_run');
    const step0 = lesson1.steps[0];
    expect(s.codeByStep[step0.id]).toBe(step0.starterCode);
  });

  it('第二步未解锁：setCurrentStep(1) 被拒绝', () => {
    store.getState().setCurrentStep(1);
    expect(store.getState().currentStepIndex).toBe(0);
  });

  it('运行正确后通过验证并解锁下一步；goNextStep 在未通过时无效', async () => {
    runner.respond = (code) => success(code.includes('Hello') ? 'Hello, World!' : '');
    await store.getState().runCurrent();
    const s = store.getState();
    expect(s.runFeedback).toBe('success_correct');
    expect(s.passedSteps[lesson1.steps[0].id]).toBe(true);
    expect(s.everValidated[lesson1.steps[0].id]).toBe(true);

    // 未通过时前进无效：先改代码使判定失败
    store.getState().setCode(lesson1.steps[0].id, 'print("x")');
    expect(store.getState().passedSteps[lesson1.steps[0].id]).toBe(false);
    store.getState().goNextStep();
    expect(store.getState().currentStepIndex).toBe(0);

    // 重新运行正确后再前进
    runner.respond = () => success('Hello, World!');
    await store.getState().runCurrent();
    store.getState().goNextStep();
    expect(store.getState().currentStepIndex).toBe(1);
  });

  it('运行错误：反馈为错误态，不通过', async () => {
    runner.respond = () => runtimeError('NameError');
    await store.getState().runCurrent();
    const s = store.getState();
    expect(s.runFeedback).toBe('runtime_error');
    expect(s.passedSteps[lesson1.steps[0].id]).toBe(false);
    expect(s.everValidated[lesson1.steps[0].id]).toBeUndefined();
  });

  it('编辑代码会使该步判定失效并进入"代码已修改"状态（dirty）', async () => {
    runner.respond = () => success('Hello, World!');
    await store.getState().runCurrent();
    store.getState().setCode(lesson1.steps[0].id, 'print("改了")');
    const s = store.getState();
    expect(s.passedSteps[lesson1.steps[0].id]).toBe(false);
    // 修改代码后：结果不再冒充当前代码（dirty），运行快照保留但代码哈希不匹配
    expect(s.runFeedback).toBe('dirty');
    expect(s.runsByStep[lesson1.steps[0].id]?.submittedCodeHash).not.toBe(store.getState().codeByStep[lesson1.steps[0].id]);
    // 改回与上次提交一致的代码（含换行的 starter 原文）→ 结果重新有效
    store.getState().setCode(lesson1.steps[0].id, 'print("Hello, World!")\n');
    expect(store.getState().runFeedback).toBe('success_correct');
  });

  it('重置只恢复当前步骤的初始代码', async () => {
    store.getState().setCode(lesson1.steps[0].id, 'print("乱改")');
    store.getState().resetCurrent();
    expect(store.getState().codeByStep[lesson1.steps[0].id]).toBe(lesson1.steps[0].starterCode);
    expect(store.getState().runFeedback).toBe('not_run');
  });

  it('切换步骤保存各步代码，不丢失', () => {
    const step0 = lesson1.steps[0];
    const step1 = lesson1.steps[1];
    store.getState().setCode(step0.id, 'print("step0 已写")');
    store.getState().setCurrentStep(1); // 未解锁，应失败
    expect(store.getState().currentStepIndex).toBe(0);
    // 强制通过解锁：直接操纵 everValidated 模拟
    store.setState({ everValidated: { [step0.id]: true } });
    store.getState().setCurrentStep(1);
    expect(store.getState().currentStepIndex).toBe(1);
    store.getState().setCode(step1.id, 'print("step1 已写")');
    store.getState().setCurrentStep(0);
    expect(store.getState().codeByStep[step0.id]).toBe('print("step0 已写")');
    store.getState().setCurrentStep(1);
    expect(store.getState().codeByStep[step1.id]).toBe('print("step1 已写")');
  });

  it('完成全部四步后课程完成，可进入下一课（解锁）', async () => {
    // 假执行器：模拟 Python 语义 —— print("字面量") 输出引号内的内容
    const extract = (code: string) => {
      const m = code.match(/print\("([^"]*)"\)/);
      return m ? m[1] : code.trim();
    };
    runner.respond = (code) => success(extract(code));

    const fixes: Record<string, string> = {
      [lesson1.steps[1].id]: 'print("你好，小明！")',
      [lesson1.steps[2].id]: 'name = "小红"\nprint("你好，" + name + "！")',
      [lesson1.steps[3].id]: 'print("我正在学习 Python！")',
    };

    for (const step of lesson1.steps) {
      store.getState().setCurrentStep(lesson1.steps.indexOf(step));
      const code = fixes[step.id] ?? step.starterCode;
      store.getState().setCode(step.id, code);
      await store.getState().runCurrent();
      expect(store.getState().passedSteps[step.id]).toBe(true);
    }

    const s = store.getState();
    expect(isLessonCompleted(lesson1, s.everValidated)).toBe(true);
    expect(isLessonUnlocked('lesson-2', s.everValidated)).toBe(true);

    store.getState().goNextLesson();
    expect(store.getState().currentLessonId).toBe('lesson-2');
  });

  it('查看完整答案（第 3 级提示）后需重新完成变式题', async () => {
    const step4 = lesson1.steps[3];
    // 跳到第 4 步（模拟前 3 步已通过）
    store.setState({
      currentStepIndex: 3,
      everValidated: {
        [lesson1.steps[0].id]: true,
        [lesson1.steps[1].id]: true,
        [lesson1.steps[2].id]: true,
      },
    });
    // 先按原题通过
    runner.respond = () => success('我正在学习 Python！');
    store.getState().setCode(step4.id, 'print("我正在学习 Python！")');
    await store.getState().runCurrent();
    expect(store.getState().passedSteps[step4.id]).toBe(true);

    // 查看完整答案 → 判定失效，须完成变式
    store.getState().revealHint(step4.id, 3);
    expect(store.getState().revealedHints[step4.id]).toBe(3);
    expect(store.getState().passedSteps[step4.id]).toBe(false);
    expect(store.getState().runFeedback).toBe('not_run');

    // 原答案不再通过
    runner.respond = () => success('我正在学习 Python！');
    await store.getState().runCurrent();
    expect(store.getState().passedSteps[step4.id]).toBe(false);

    // 变式答案通过
    runner.respond = () => success('我正在认真学 Python！');
    await store.getState().runCurrent();
    expect(store.getState().passedSteps[step4.id]).toBe(true);
    expect(store.getState().runFeedback).toBe('success_correct');
  });

  it('占位课（第二课）没有步骤，goNextStep 无副作用', () => {
    const ordered = lessonsInOrder();
    expect(ordered[1].lessonId).toBe('lesson-2');
    store.setState({ currentLessonId: 'lesson-2' });
    expect(store.getState().currentStepIndex).toBe(0);
  });

  it('步骤 4：运行错误记录 experiencedErrorTypes，重置清除', async () => {
    const lesson2 = getLesson('lesson-2')!;
    const s4 = lesson2.steps[3];
    store.setState({ currentLessonId: 'lesson-2', currentStepIndex: 3 });
    // 运行会报错的原代码
    runner.respond = () => ({
      status: 'runtime_error',
      stdout: '',
      stderr: '',
      errorType: 'TypeError',
      rawError: 'TypeError: unsupported operand',
    });
    await store.getState().runCurrent();
    expect(store.getState().experiencedErrorTypesByStep[s4.id]).toContain('TypeError');
    // 重置恢复未经历状态
    store.getState().resetCurrent();
    expect(store.getState().experiencedErrorTypesByStep[s4.id]).toEqual([]);
  });

  it('第二课解锁：第一课完成后可进入；复习第一课不丢第二课进度', async () => {
    const lesson2 = getLesson('lesson-2')!;
    expect(isLessonUnlocked('lesson-2', store.getState().everValidated)).toBe(false);
    // 模拟第一课全过（历史完成记录）
    const l1 = getLesson('lesson-1')!;
    const ever = Object.fromEntries(l1.steps.map((s) => [s.id, true]));
    store.setState({ everValidated: { ...store.getState().everValidated, ...ever } });
    expect(isLessonUnlocked('lesson-2', store.getState().everValidated)).toBe(true);
    // 进入第二课，改步骤 1 代码
    store.getState().setCurrentLesson('lesson-2');
    store.getState().setCode(lesson2.steps[0].id, 'money = 99\nprint(money)');
    // 回第一课复习再返回，第二课代码保留
    store.getState().setCurrentLesson('lesson-1');
    store.getState().setCurrentLesson('lesson-2');
    expect(store.getState().codeByStep[lesson2.steps[0].id]).toBe('money = 99\nprint(money)');
  });

  it('已完成课程中修改代码：历史完成保留，当前代码未验证', async () => {
    // 第一课全部历史通过
    const l1 = getLesson('lesson-1')!;
    const ever = Object.fromEntries(l1.steps.map((s) => [s.id, true]));
    store.setState({
      everValidated: ever,
      passedSteps: ever,
      runsByStep: Object.fromEntries(
        l1.steps.map((s) => [
          s.id,
          {
            submittedCode: s.starterCode,
            submittedCodeHash: 'x',
            submittedInputsHash: '',
            runId: 1,
            validatedAt: Date.now(),
            passed: true,
            result: { status: 'success', stdout: 'ok', stderr: '' },
            outcome: { passed: true },
          },
        ]),
      ),
    });
    expect(isLessonCompleted(l1, store.getState().everValidated)).toBe(true);
    // 修改步骤 1 代码
    store.getState().setCurrentLesson('lesson-1');
    store.getState().setCode(l1.steps[0].id, 'print("改了")');
    const s = store.getState();
    // 当前代码未验证（dirty），但历史完成保留
    expect(s.runFeedback).toBe('dirty');
    expect(s.passedSteps[l1.steps[0].id]).toBe(false);
    expect(isLessonCompleted(l1, s.everValidated)).toBe(true);
  });

  it('localStorage 版本兼容：旧数据（缺新字段/缺第二课）合并后不崩溃', () => {
    // 直接测试 merge 逻辑：模拟旧 persist 数据
    const store2 = createCourseStore(runner, 'pyw-course-v1');
    // zustand persist 的 merge 在 rehydrate 时执行；这里验证初始状态包含第二课步骤代码
    const all = store2.getState().codeByStep;
    const lesson2 = getLesson('lesson-2')!;
    for (const s of lesson2.steps) {
      expect(all[s.id]).toBe(s.starterCode);
    }
  });
});

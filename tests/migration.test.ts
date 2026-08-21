import { describe, it, expect, beforeEach } from 'vitest';
import { createCourseStore, PERSIST_VERSION } from '../src/store/courseStore';
import { getLesson } from '../src/course';
import { FakeRunner } from './fake-runner';
import { success } from './helpers-results';

const KEY = 'pyw-course-migration-test';

function writeStorage(data: unknown) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function flush() {
  return new Promise<void>((r) => setTimeout(r, 0));
}

function makeStore() {
  return createCourseStore(new FakeRunner(() => success('')), KEY);
}

beforeEach(() => {
  localStorage.clear();
});

describe('持久化版本迁移', () => {
  it('旧版本（无 version / 第一阶段结构）：保留旧进度，缺失字段补默认值', async () => {
    // 第一阶段旧结构：只有第一课的部分字段
    writeStorage({
      state: {
        currentLessonId: 'lesson-1',
        currentStepIndex: 2,
        codeByStep: { 'lesson-1-step-1': 'print("Hello, World!")\n' },
        passedSteps: { 'lesson-1-step-1': true },
        everValidated: { 'lesson-1-step-1': true },
        revealedHints: {},
      },
      version: 0,
    });
    const store = makeStore();
    await flush();
    const s = store.getState();
    // 旧进度保留
    expect(s.currentLessonId).toBe('lesson-1');
    expect(s.currentStepIndex).toBe(2);
    expect(s.everValidated['lesson-1-step-1']).toBe(true);
    // 新字段默认补齐
    expect(s.runsByStep).toEqual({});
    expect(s.experiencedErrorTypesByStep).toEqual({});
    expect(s.lastStepByLesson).toEqual({});
    // 新增课程（第二课）的步骤代码自动补齐默认初始代码
    const lesson2 = getLesson('lesson-2')!;
    for (const step of lesson2.steps) {
      expect(s.codeByStep[step.id]).toBe(step.starterCode);
    }
  });

  it('未知未来版本：不应用为当前版本（回退默认状态，不静默混用）', async () => {
    writeStorage({
      state: {
        currentLessonId: 'lesson-2',
        currentStepIndex: 3,
        everValidated: { 'lesson-1-step-1': true, 'future-field': 'x' },
        unknownField: { weird: true },
      },
      version: 9999, // 未来版本
    });
    const store = makeStore();
    await flush();
    const s = store.getState();
    // 未来数据未被当作当前版本：回到默认
    expect(s.currentLessonId).toBe('lesson-1');
    expect(s.currentStepIndex).toBe(0);
    // 未知字段被清理
    expect((s as unknown as Record<string, unknown>).unknownField).toBeUndefined();
    expect(s.everValidated['future-field']).toBeUndefined();
  });

  it('损坏 JSON：安全回退默认状态，不崩溃', async () => {
    localStorage.setItem(KEY, '{broken json!!!');
    const store = makeStore();
    await flush();
    const s = store.getState();
    expect(s.currentLessonId).toBe('lesson-1');
    expect(s.codeByStep['lesson-1-step-1']).toBe('print("Hello, World!")\n');
  });

  it('按稳定 stepId 合并：课程新增步骤不会错位', async () => {
    // 旧数据只有第一课代码；迁移后第一课代码保留、第二课代码按 stepId 补齐
    writeStorage({
      state: {
        currentLessonId: 'lesson-1',
        currentStepIndex: 0,
        codeByStep: { 'lesson-1-step-1': 'print("改过的第一课")' },
        everValidated: {},
        revealedHints: {},
      },
      version: 1,
    });
    const store = makeStore();
    await flush();
    const s = store.getState();
    expect(s.codeByStep['lesson-1-step-1']).toBe('print("改过的第一课")');
    expect(s.codeByStep['lesson-2-step-1']).toBe('money = 20\nprint(money)\n');
  });

  it('写入时使用当前版本号', async () => {
    const store = makeStore();
    await flush();
    store.getState().setCode('lesson-1-step-1', 'print("x")');
    await flush();
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    expect(raw.version).toBe(PERSIST_VERSION);
  });
});

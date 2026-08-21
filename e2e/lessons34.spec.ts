import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, reload } from './helpers';

/** 第 3/4 课最小浏览器 E2E（Demo 优先，不追求数量） */

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];
const L3 = ['lesson-3-step-1', 'lesson-3-step-2', 'lesson-3-step-3', 'lesson-3-step-4', 'lesson-3-step-5'];
const L4 = ['lesson-4-step-1', 'lesson-4-step-2', 'lesson-4-step-3', 'lesson-4-step-4', 'lesson-4-step-5'];

const lesson12Done = {
  passedSteps: {
    ...Object.fromEntries(L1.map((id) => [id, true])),
    ...Object.fromEntries(L2.map((id) => [id, true])),
  },
  everValidated: {
    ...Object.fromEntries(L1.map((id) => [id, true])),
    ...Object.fromEntries(L2.map((id) => [id, true])),
  },
};

/** 预置：第 3/4 课指定步骤（前几步已通过；第 3/4 课解锁前提是第一、二课完成） */
function presetLesson(page: Page, lessonId: string, steps: string[], stepIndex: number, codeByStep: Record<string, string>) {
  const state = {
    currentLessonId: lessonId,
    currentStepIndex: stepIndex,
    codeByStep,
    passedSteps: { ...lesson12Done.passedSteps, ...Object.fromEntries(steps.slice(0, stepIndex).map((id) => [id, true])) },
    everValidated: { ...lesson12Done.everValidated, ...Object.fromEntries(steps.slice(0, stepIndex).map((id) => [id, true])) },
    revealedHints: {},
  };
  return page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

const l3code = {
  [L3[0]]: 'name = input("你叫什么名字？")\nprint(name)\n',
  [L3[1]]: 'name = input("你叫什么名字？")\nprint(f"你好，{name}！")\n',
  [L3[2]]: 'age = input("你今年几岁？")\nnext_age = age + 1\nprint(next_age)\n',
  [L3[3]]: 'age_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(next_age)\n',
  [L3[4]]: '# 在这里写下你的年龄预测器\n',
};
const l4code = {
  [L4[0]]: 'age = 18\nprint(age >= 18)\n',
  [L4[1]]: 'age = 16\n\nif age >= 18:\n    print("可以买成人票")\nelse:\n    print("可以买学生票")\n',
  [L4[2]]: 'age = 16\n\nif age < 18:\nprint("未成年")\n',
  [L4[3]]: 'age = 6\n\nif age < 6:\n    print("免票")\nelif age < 18:\n    print("学生票")\nelse:\n    print("成人票")\n',
  [L4[4]]: '# 在这里写下你的购票小助手\n',
};

async function fillInputs(page: Page, values: string[]) {
  const fields = page.locator('.program-input-field');
  for (let i = 0; i < values.length; i++) {
    await fields.nth(i).fill(values[i]);
  }
}

test.describe('第 3 课：输入与转换（真实浏览器）', () => {
  test('输入姓名后能完成问候', async ({ page }) => {
    await presetLesson(page, 'lesson-3', L3, 1, l3code);
    await page.goto('/');
    await fillInputs(page, ['小雨']);
    await runAndWait(page);
    await expectFeedback(page, '你好，小雨！');
  });

  test('input() 数字未转换时出现友好错误（步骤 3）', async ({ page }) => {
    await presetLesson(page, 'lesson-3', L3, 2, l3code);
    await page.goto('/');
    await fillInputs(page, ['18']);
    await runAndWait(page);
    await expectFeedback(page, '文字不能直接和数字 1 相加');
  });

  test('使用 int() 后输出正确（18 → 19）', async ({ page }) => {
    await presetLesson(page, 'lesson-3', L3, 3, l3code);
    await page.goto('/');
    await fillInputs(page, ['18']);
    await runAndWait(page);
    await expectFeedback(page, '19');
  });

  test('最终项目用两项输入完成（小雨/18 → 明年 19 岁）', async ({ page }) => {
    await presetLesson(page, 'lesson-3', L3, 4, l3code);
    await page.goto('/');
    await setCode(
      page,
      'name = input("你叫什么名字？")\nage_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(f"{name}，你明年 {next_age} 岁！")',
    );
    await fillInputs(page, ['小雨', '18']);
    await runAndWait(page);
    await expectFeedback(page, '小雨，你明年 19 岁！');
    await expectFeedback(page, '你完成了第一个真正接收用户信息的程序');
  });

  test('修改输入后旧结果失效（dirty）', async ({ page }) => {
    await presetLesson(page, 'lesson-3', L3, 3, l3code);
    await page.goto('/');
    await fillInputs(page, ['18']);
    await runAndWait(page);
    await expectFeedback(page, '19');
    await fillInputs(page, ['20']);
    await expect(page.locator('.output-panel')).toContainText('代码或输入已修改');
    await expect(page.locator('.feedback-success')).toHaveCount(0);
  });
});

test.describe('第 4 课：条件判断（真实浏览器）', () => {
  test('if/else 正确答案通过（age=20 → 成人票）', async ({ page }) => {
    await presetLesson(page, 'lesson-4', L4, 1, l4code);
    await page.goto('/');
    await setCode(page, 'age = 20\n\nif age >= 18:\n    print("可以买成人票")\nelse:\n    print("可以买学生票")');
    await runAndWait(page);
    await expectFeedback(page, '可以买成人票');
  });

  test('缩进错误得到友好反馈', async ({ page }) => {
    await presetLesson(page, 'lesson-4', L4, 2, l4code);
    await page.goto('/');
    await runAndWait(page);
    await expectFeedback(page, 'if 下面要执行的代码需要向右缩进');
  });

  test('最终项目三个年龄用例通过', async ({ page }) => {
    await presetLesson(page, 'lesson-4', L4, 4, l4code);
    await page.goto('/');
    await setCode(
      page,
      'age_text = input("请输入年龄：")\nage = int(age_text)\n\nif age < 6:\n    print("免票")\nelif age < 18:\n    print("学生票")\nelse:\n    print("成人票")',
    );
    for (const [input, expected] of [
      ['5', '免票'],
      ['12', '学生票'],
      ['25', '成人票'],
    ] as const) {
      await fillInputs(page, [input]);
      await runAndWait(page);
      await expectFeedback(page, expected);
    }
    await expectFeedback(page, '🎉 你的程序已经能根据不同情况作出决定');
  });

  test('明显错误实现不能通过（硬编码）', async ({ page }) => {
    await presetLesson(page, 'lesson-4', L4, 4, l4code);
    await page.goto('/');
    await setCode(page, 'print("免票")');
    await fillInputs(page, ['5']);
    await runAndWait(page);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
    await expect(page.locator('.output-panel')).toContainText('运行成功了，但输出还不符合任务要求');
  });
});

test.describe('全局：课程解锁与进度', () => {
  test('第二课完成后第三课解锁；第三课完成后第四课解锁', async ({ page }) => {
    // 一次性写入（addInitScript 会在 reload 时覆盖，这里不用）
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, { ...lesson12Done, currentLessonId: 'lesson-2', currentStepIndex: 0, codeByStep: {}, revealedHints: {} });
    await reload(page);
    // 打开完整目录：第 3 课可点（解锁），第 8 课尚未解锁
    await page.getByRole('button', { name: '课程目录' }).click();
    await expect(page.locator('.drawer-lesson-row', { hasText: '输入与转换' })).toBeEnabled();
    await expect(page.locator('.drawer-lesson-row', { hasText: '购物预算助手' })).toBeDisabled();
    await page.getByRole('button', { name: '关闭目录' }).click();
    // 打开第 3 课
    await page.locator('.lesson-row', { hasText: '输入与转换' }).click();
    await expect(page.locator('.lesson-title')).toContainText('输入与转换');
    // 模拟第 3 课完成 → 第 4 课解锁
    await page.evaluate((s) => {
      localStorage.setItem(
        'pyw-course-v1',
        JSON.stringify({
          state: { ...s, everValidated: { ...s.everValidated, ...Object.fromEntries(['lesson-3-step-1','lesson-3-step-2','lesson-3-step-3','lesson-3-step-4','lesson-3-step-5'].map((id) => [id, true])) }, welcomeDismissed: true },
          version: 0,
        }),
      );
    }, { ...lesson12Done, currentLessonId: 'lesson-3', currentStepIndex: 0, codeByStep: {}, revealedHints: {} });
    await reload(page);
    await page.locator('.lesson-row', { hasText: '条件判断' }).click();
    await expect(page.locator('.lesson-title')).toContainText('条件判断');
  });

  test('刷新不丢当前课程和代码（第 3 课）', async ({ page }) => {
    // 一次性写入预置（含 inputsByStep 默认值）
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      currentLessonId: 'lesson-3',
      currentStepIndex: 1,
      codeByStep: l3code,
      passedSteps: { ...lesson12Done.passedSteps, [L3[0]]: true },
      everValidated: { ...lesson12Done.everValidated, [L3[0]]: true },
      revealedHints: {},
    });
    await reload(page);
    await setCode(page, 'name = input("你叫什么名字？")\nprint(f"你好，{name}！")');
    await fillInputs(page, ['小雨']);
    await runAndWait(page);
    await expectFeedback(page, '你好，小雨！');
    await reload(page);
    await expect(page.locator('.lesson-title')).toContainText('输入与转换');
    await expect(page.locator('.cm-content')).toContainText('print(f"你好，{name}！")');
    // 输入保留
    await expect(page.locator('.program-input-field').first()).toHaveValue('小雨');
  });

  test('第一、二课仍可打开', async ({ page }) => {
    await page.addInitScript((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, { ...lesson12Done, currentLessonId: 'lesson-1', currentStepIndex: 0, codeByStep: {}, revealedHints: {} });
    await page.goto('/');
    await expect(page.locator('.lesson-title')).toContainText('让 Python 向你问好');
    await page.locator('.lesson-row', { hasText: '变量与数字' }).click();
    await expect(page.locator('.lesson-title')).toContainText('变量与数字');
  });
});

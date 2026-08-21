import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback } from './helpers';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = 'artifacts/screenshots/demo';
mkdirSync(SHOT_DIR, { recursive: true });

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];
const L3 = ['lesson-3-step-1', 'lesson-3-step-2', 'lesson-3-step-3', 'lesson-3-step-4', 'lesson-3-step-5'];
const L4 = ['lesson-4-step-1', 'lesson-4-step-2', 'lesson-4-step-3', 'lesson-4-step-4', 'lesson-4-step-5'];

const lesson12Done = {
  passedSteps: { ...Object.fromEntries(L1.map((id) => [id, true])), ...Object.fromEntries(L2.map((id) => [id, true])) },
  everValidated: { ...Object.fromEntries(L1.map((id) => [id, true])), ...Object.fromEntries(L2.map((id) => [id, true])) },
};

/** 预置状态：viewport 先于 goto 设置（渲染时序稳定；截图测试不 reload） */
async function preset(page: Page, state: Record<string, unknown>, viewport = { width: 1280, height: 800 }) {
  await page.setViewportSize(viewport);
  await page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
  await page.goto('/');
}

async function settleAndShot(page: Page, name: string) {
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    el?.blur?.();
  });
  await page.screenshot({ path: `${SHOT_DIR}/${name}`, fullPage: false });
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

test('Demo 截图 1/4：第二课完成状态（代码与 37 对应，编辑器完整可见）', async ({ page }) => {
  await preset(page, {
    currentLessonId: 'lesson-2',
    currentStepIndex: 4,
    codeByStep: {
      [L2[0]]: 'money = 20\nprint(money)\n',
      [L2[1]]: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
      [L2[2]]: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
      [L2[3]]: 'money = "50"\nleft = money - 20\nprint(left)\n',
      [L2[4]]: '# 在这里写下你的零花钱计算器\n',
    },
    passedSteps: { ...lesson12Done.passedSteps, ...Object.fromEntries(L2.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lesson12Done.everValidated, ...Object.fromEntries(L2.slice(0, 4).map((id) => [id, true])) },
    revealedHints: { [L2[4]]: 3 },
  });
  const code = 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)';
  await setCode(page, code);
  await runAndWait(page);
  await expectFeedback(page, '37');
  await expectFeedback(page, '🎉 本课完成！');
  // 编辑器内容与输出对应；若编辑器内部可滚动，滚动到底再截图，
  // 保证截图能证明计算与输出一致（print 行可见）。
  await page.evaluate(() => {
    const host = document.querySelector('.editor-host') as HTMLElement;
    if (host.scrollHeight > host.clientHeight + 1) {
      host.scrollTop = host.scrollHeight;
    }
  });
  const after = await page.evaluate(() => (document.querySelector('.cm-content') as HTMLElement)?.innerText ?? '');
  expect(after).toContain('print(left)');
  await settleAndShot(page, '01-lesson2-complete.png');
});

test('Demo 截图 2/4：第 3 课程序输入区和运行结果', async ({ page }) => {
  await preset(page, {
    currentLessonId: 'lesson-3',
    currentStepIndex: 4,
    codeByStep: l3code,
    passedSteps: { ...lesson12Done.passedSteps, ...Object.fromEntries(L3.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lesson12Done.everValidated, ...Object.fromEntries(L3.slice(0, 4).map((id) => [id, true])) },
    revealedHints: {},
  });
  await setCode(
    page,
    'name = input("你叫什么名字？")\nage_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(f"{name}，你明年 {next_age} 岁！")',
  );
  await fillInputs(page, ['小雨', '18']);
  await runAndWait(page);
  await expectFeedback(page, '小雨，你明年 19 岁！');
  await settleAndShot(page, '02-lesson3-inputs.png');
});

test('Demo 截图 3/4：第 4 课三个测试用例结果', async ({ page }) => {
  await preset(page, {
    currentLessonId: 'lesson-4',
    currentStepIndex: 4,
    codeByStep: l4code,
    passedSteps: { ...lesson12Done.passedSteps, ...Object.fromEntries(L4.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lesson12Done.everValidated, ...Object.fromEntries(L4.slice(0, 4).map((id) => [id, true])) },
    revealedHints: {},
  });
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
  await settleAndShot(page, '03-lesson4-cases.png');
});

test('Demo 截图 4/4：前四课完整目录（学习路径）', async ({ page }) => {
  await preset(page, {
    ...lesson12Done,
    currentLessonId: 'lesson-1',
    currentStepIndex: 0,
    codeByStep: {},
    revealedHints: {},
  });
  await page.getByRole('button', { name: '课程目录' }).click();
  await expect(page.locator('.drawer')).toBeVisible();
  await settleAndShot(page, '04-catalog.png');
});

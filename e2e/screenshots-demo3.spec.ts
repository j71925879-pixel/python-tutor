import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback } from './helpers';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = 'artifacts/screenshots/demo3';
mkdirSync(SHOT_DIR, { recursive: true });

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];
const L3 = ['lesson-3-step-1', 'lesson-3-step-2', 'lesson-3-step-3', 'lesson-3-step-4', 'lesson-3-step-5'];
const L4 = ['lesson-4-step-1', 'lesson-4-step-2', 'lesson-4-step-3', 'lesson-4-step-4', 'lesson-4-step-5'];
const L5 = ['lesson-5-step-1', 'lesson-5-step-2', 'lesson-5-step-3', 'lesson-5-step-4', 'lesson-5-step-5'];
const L6 = ['lesson-6-step-1', 'lesson-6-step-2', 'lesson-6-step-3', 'lesson-6-step-4', 'lesson-6-step-5'];
const L7 = ['lesson-7-step-1', 'lesson-7-step-2', 'lesson-7-step-3', 'lesson-7-step-4', 'lesson-7-step-5'];
const M8 = ['lesson-8-milestone-1', 'lesson-8-milestone-2', 'lesson-8-milestone-3', 'lesson-8-milestone-4', 'lesson-8-milestone-5'];

const lessons34Done = {
  passedSteps: { ...Object.fromEntries([...L1, ...L2, ...L3, ...L4].map((id) => [id, true])) },
  everValidated: { ...Object.fromEntries([...L1, ...L2, ...L3, ...L4].map((id) => [id, true])) },
};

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

async function fillInputs(page: Page, values: string[]) {
  const fields = page.locator('.program-input-field');
  for (let i = 0; i < values.length; i++) {
    await fields.nth(i).fill(values[i]);
  }
}

test('Demo3 截图 1/5：第七课完成（7/8 + 第八课解锁）', async ({ page }) => {
  const done = { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])) };
  await preset(page, {
    currentLessonId: 'lesson-7',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])) },
    everValidated: done,
  });
  await expect(page.locator('.header-progress')).toContainText('7/8');
  await expect(page.locator('.lesson-row', { hasText: '函数：制作结账计算器' })).toContainText('已完成');
  // 第八课在相邻预览中已解锁
  await expect(page.locator('.lesson-row', { hasText: '综合项目：制作购物预算助手' })).toBeEnabled();
  await settleAndShot(page, '01-lesson7-7of8.png');
});

test('Demo3 截图 2/5：第八课项目编辑状态（程序输入 + 代码）', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-8',
    currentStepIndex: 3, // 里程碑 4（输入姓名预算）
    codeByStep: {},
    revealedHints: {},
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 3).map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 3).map((id) => [id, true])) },
  });
  await expect(page.locator('.step-tabs-label')).toContainText('项目进度 4 / 5');
  await setCode(page, FULL_CODE);
  await fillInputs(page, ['小雨', '30']);
  await runAndWait(page);
  await expectFeedback(page, '还剩 9');
  await settleAndShot(page, '02-lesson8-edit.png');
});

test('Demo3 截图 3/5：三个项目场景全部通过', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])) },
  });
  await setCode(page, FULL_CODE);
  for (const [name, budget] of [
    ['小雨', '30'],
    ['阿杰', '20'],
    ['小林', '21'],
  ] as const) {
    await fillInputs(page, [name, budget]);
    await runAndWait(page);
  }
  await expectFeedback(page, '🎉 购物预算助手完成！');
  await settleAndShot(page, '03-lesson8-scenarios.png');
});

test('Demo3 截图 4/5：项目完成反馈', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])), ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])) },
  });
  await setCode(page, FULL_CODE);
  for (const [name, budget] of [
    ['小雨', '30'],
    ['阿杰', '20'],
    ['小林', '21'],
  ] as const) {
    await fillInputs(page, [name, budget]);
    await runAndWait(page);
  }
  await expectFeedback(page, '🎉 购物预算助手完成！');
  // 项目完成页（能力清单 + 两个操作）
  await expect(page.locator('.project-done-points')).toContainText('用函数组织代码');
  await settleAndShot(page, '04-lesson8-complete.png');
});

test('Demo3 截图 5/5：学习总结页（8/8 + 能力地图）', async ({ page }) => {
  const all = Object.fromEntries([...L1, ...L2, ...L3, ...L4, ...L5, ...L6, ...L7, ...M8].map((id) => [id, true]));
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    passedSteps: all,
    everValidated: { ...lessons34Done.everValidated, ...all },
  });
  await page.getByRole('button', { name: '学习总结' }).click();
  await expect(page.locator('.summary-stat-num').first()).toContainText('8/8');
  await expect(page.locator('.skill-item.is-mastered')).toHaveCount(8);
  await settleAndShot(page, '05-learning-summary.png');
});

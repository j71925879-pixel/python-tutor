import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback } from './helpers';
import { mkdirSync } from 'node:fs';

/** 零基础试玩准备：欢迎层 / 继续学习 / 第 8 课完成卡 / 学习总结（指标 + 试玩操作） */

const SHOT_DIR = 'artifacts/screenshots/demo4';
mkdirSync(SHOT_DIR, { recursive: true });

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];
const L3 = ['lesson-3-step-1', 'lesson-3-step-2', 'lesson-3-step-3', 'lesson-3-step-4', 'lesson-3-step-5'];
const L4 = ['lesson-4-step-1', 'lesson-4-step-2', 'lesson-4-step-3', 'lesson-4-step-4', 'lesson-4-step-5'];
const L5 = ['lesson-5-step-1', 'lesson-5-step-2', 'lesson-5-step-3', 'lesson-5-step-4', 'lesson-5-step-5'];
const L6 = ['lesson-6-step-1', 'lesson-6-step-2', 'lesson-6-step-3', 'lesson-6-step-4', 'lesson-6-step-5'];
const L7 = ['lesson-7-step-1', 'lesson-7-step-2', 'lesson-7-step-3', 'lesson-7-step-4', 'lesson-7-step-5'];
const M8 = ['lesson-8-milestone-1', 'lesson-8-milestone-2', 'lesson-8-milestone-3', 'lesson-8-milestone-4', 'lesson-8-milestone-5'];

const ALL_STEPS = [...L1, ...L2, ...L3, ...L4, ...L5, ...L6, ...L7, ...M8];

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
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: s, version: 0 }));
  }, state);
  await page.goto('/');
}

async function settleAndShot(page: Page, name: string) {
  await page.waitForTimeout(700);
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

test('Demo4 截图 1/4：新用户欢迎层（开始第一课 + Demo 说明）', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/'); // 无任何记录 → 新用户
  await expect(page.locator('.welcome-card')).toBeVisible();
  await expect(page.locator('.welcome-title')).toContainText('欢迎来到 Python 成长工坊');
  await expect(page.getByRole('button', { name: '开始第一课' })).toBeVisible();
  await expect(page.getByRole('button', { name: '我已经学过，继续上次进度' })).toBeVisible();
  await expect(page.locator('.welcome-note')).toContainText('Demo 版');
  await settleAndShot(page, '01-welcome-new.png');
});

test('Demo4 截图 2/4：有进度的用户欢迎层（继续学习上次课程）', async ({ page }) => {
  const done = Object.fromEntries([...L1, ...L2, ...L3, ...L4].map((id) => [id, true]));
  await preset(page, {
    currentLessonId: 'lesson-5',
    currentStepIndex: 0,
    codeByStep: {},
    revealedHints: {},
    passedSteps: done,
    everValidated: done,
  });
  await expect(page.locator('.welcome-card')).toBeVisible();
  await expect(page.getByRole('button', { name: /继续学习：/ })).toContainText('继续学习：列表：制作购物清单');
  await settleAndShot(page, '02-welcome-returning.png');
});

test('Demo4 截图 3/4：第 8 课完成卡置顶（无需滚动）+ 输出折叠', async ({ page }) => {
  await preset(page, {
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    welcomeDismissed: true,
    passedSteps: { ...Object.fromEntries(ALL_STEPS.slice(0, ALL_STEPS.length - 1).map((id) => [id, true])) },
    everValidated: { ...Object.fromEntries(ALL_STEPS.slice(0, ALL_STEPS.length - 1).map((id) => [id, true])) },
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
  // 完成卡在首屏（应用自动把结果区滚入视野）
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const card = document.querySelector('.project-done-top');
          if (!card) return false;
          const r = card.getBoundingClientRect();
          return r.top >= 0 && r.bottom <= window.innerHeight;
        }),
      { timeout: 5000 },
    )
    .toBe(true);
  await expect(page.getByRole('button', { name: '查看我的学习总结' })).toBeVisible();
  await expect(page.getByRole('button', { name: '重新运行项目' })).toBeVisible();
  await expect(page.locator('.output-collapse summary')).toContainText('查看最后一次运行结果');
  await settleAndShot(page, '03-lesson8-complete-card-top.png');
});

test('Demo4 截图 4/4：学习总结（8/8 · 7/7 · 1/1 + 试玩操作）', async ({ page }) => {
  const all = Object.fromEntries(ALL_STEPS.map((id) => [id, true]));
  await preset(page, {
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    welcomeDismissed: true,
    passedSteps: all,
    everValidated: all,
  });
  await page.getByRole('button', { name: '学习总结' }).click();
  await expect(page.locator('.summary-stat-num')).toHaveText(['8/8', '7/7', '1/1']);
  await expect(page.locator('.summary-stat-label')).toHaveText(['已完成课程', '基础课程', '综合项目']);
  await expect(page.getByRole('button', { name: '重新查看欢迎介绍' })).toBeVisible();
  await expect(page.getByRole('button', { name: '导出试玩记录' })).toBeVisible();
  await expect(page.getByRole('button', { name: '重新开始学习' })).toBeVisible();
  await expect(page.locator('.summary-save-note')).toContainText('Demo 版');
  await settleAndShot(page, '04-summary-trial-actions.png');
});

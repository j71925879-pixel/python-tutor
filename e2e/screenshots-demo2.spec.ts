import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback } from './helpers';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = 'artifacts/screenshots/demo2';
mkdirSync(SHOT_DIR, { recursive: true });

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];
const L3 = ['lesson-3-step-1', 'lesson-3-step-2', 'lesson-3-step-3', 'lesson-3-step-4', 'lesson-3-step-5'];
const L4 = ['lesson-4-step-1', 'lesson-4-step-2', 'lesson-4-step-3', 'lesson-4-step-4', 'lesson-4-step-5'];
const L5 = ['lesson-5-step-1', 'lesson-5-step-2', 'lesson-5-step-3', 'lesson-5-step-4', 'lesson-5-step-5'];
const L6 = ['lesson-6-step-1', 'lesson-6-step-2', 'lesson-6-step-3', 'lesson-6-step-4', 'lesson-6-step-5'];
const L7 = ['lesson-7-step-1', 'lesson-7-step-2', 'lesson-7-step-3', 'lesson-7-step-4', 'lesson-7-step-5'];

const lessons12Done = {
  passedSteps: { ...Object.fromEntries(L1.map((id) => [id, true])), ...Object.fromEntries(L2.map((id) => [id, true])) },
  everValidated: { ...Object.fromEntries(L1.map((id) => [id, true])), ...Object.fromEntries(L2.map((id) => [id, true])) },
};
const lessons34Done = {
  passedSteps: { ...lessons12Done.passedSteps, ...Object.fromEntries(L3.map((id) => [id, true])), ...Object.fromEntries(L4.map((id) => [id, true])) },
  everValidated: { ...lessons12Done.everValidated, ...Object.fromEntries(L3.map((id) => [id, true])), ...Object.fromEntries(L4.map((id) => [id, true])) },
};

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

test('Demo2 截图 1/5：第四课完成状态（左侧已完成、4/7、第五课解锁）', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-4',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
  });
  await expect(page.locator('.header-progress')).toContainText('4/8');
  await expect(page.locator('.lesson-row', { hasText: '条件判断' })).toContainText('已完成');
  await expect(page.locator('.lesson-row', { hasText: '列表：制作购物清单' })).toBeEnabled();
  await settleAndShot(page, '01-lesson4-complete.png');
});

test('Demo2 截图 2/5：第五课购物清单项目完成', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-5',
    currentStepIndex: 4,
    codeByStep: {
      [L5[0]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping)\n',
      [L5[1]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping[0])\n',
      [L5[2]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(len(shopping))\n',
      [L5[3]]: 'shopping = ["牛奶", "面包"]\nshopping.append("苹果")\nprint(shopping)\n',
      [L5[4]]: '# 在这里写下你的购物清单\n',
    },
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries(L5.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries(L5.slice(0, 4).map((id) => [id, true])) },
    revealedHints: {},
  });
  await setCode(
    page,
    'shopping = ["牛奶", "面包", "苹果"]\nshopping.append("鸡蛋")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")',
  );
  await runAndWait(page);
  await expectFeedback(page, '一共有 4 件商品');
  await settleAndShot(page, '02-lesson5-shopping.png');
});

test('Demo2 截图 3/5：第六课购物金额统计完成（合法状态：1-6 课完成 → 6/8）', async ({ page }) => {
  const lesson56Done = {
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries(L5.map((id) => [id, true])), ...Object.fromEntries(L6.map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries(L5.map((id) => [id, true])), ...Object.fromEntries(L6.map((id) => [id, true])) },
  };
  await preset(page, {
    ...lesson56Done,
    currentLessonId: 'lesson-6',
    currentStepIndex: 4,
    codeByStep: {
      [L6[0]]: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
      [L6[1]]: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
      [L6[2]]: 'for number in range(3):\n    print("检查购物清单")\n',
      [L6[3]]: 'prices = [6, 8, 5]\ntotal = 0\n\nfor price in prices:\n    total = total + price\n\nprint(total)\n',
      [L6[4]]: 'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\n# 在这里写你的循环\n',
    },
    passedSteps: { ...lesson56Done.passedSteps, ...Object.fromEntries(L6.slice(0, 4).map((id) => [id, true])) },
    everValidated: lesson56Done.everValidated,
    revealedHints: {},
  });
  await expect(page.locator('.header-progress')).toContainText('6/8');
  await setCode(
    page,
    'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\nfor item in items:\n    print(item)\n\ntotal = 0\nfor price in prices:\n    total = total + price\n\nprint(f"总价：{total} 元")',
  );
  await runAndWait(page);
  await expectFeedback(page, '总价：19 元');
  await settleAndShot(page, '03-lesson6-loop.png');
});

test('Demo2 截图 4/5：第七课两个结账测试全部通过（合法状态：1-7 课完成 → 7/8）', async ({ page }) => {
  const lesson57Done = {
    passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])) },
    everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])) },
  };
  await preset(page, {
    ...lesson57Done,
    currentLessonId: 'lesson-7',
    currentStepIndex: 4,
    codeByStep: {
      [L7[0]]: 'def say_hello():\n    print("欢迎使用购物助手！")\n\nsay_hello()\n',
      [L7[1]]: 'def show_item(item):\n    print(f"商品：{item}")\n\nshow_item("牛奶")\n',
      [L7[2]]: 'def add_price(price1, price2):\n    total = price1 + price2\n    return total\n\nresult = add_price(6, 8)\nprint(result)\n',
      [L7[3]]: 'def calculate_total(prices):\n    total = 0\n\n    for price in prices:\n        total = total + price\n\n    return total\n\nprices = [6, 8, 5]\nresult = calculate_total(prices)\nprint(result)\n',
      [L7[4]]: 'def checkout(prices):\n    # 在这里写你的结账计算器\n    pass\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))\n',
    },
    passedSteps: { ...lesson57Done.passedSteps, ...Object.fromEntries(L7.slice(0, 4).map((id) => [id, true])) },
    everValidated: lesson57Done.everValidated,
    revealedHints: {},
  });
  await expect(page.locator('.header-progress')).toContainText('7/8');
  await setCode(
    page,
    'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 20:\n        total = total - 2\n    return total\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))',
  );
  await runAndWait(page);
  await expectFeedback(page, '🎉 你已经能把列表、循环、条件和函数组合起来解决问题');
  await settleAndShot(page, '04-lesson7-checkout.png');
});

test('Demo2 截图 5/5：完整目录（1-7 已完成，第 8 课综合项目）', async ({ page }) => {
  await preset(page, {
    ...lessons34Done,
    currentLessonId: 'lesson-1',
    currentStepIndex: 0,
    codeByStep: {},
    revealedHints: {},
  });
  await page.getByRole('button', { name: '课程目录' }).click();
  await expect(page.locator('.drawer')).toBeVisible();
  await expect(page.locator('.drawer-lesson-row', { hasText: '购物预算助手' })).toBeVisible();
  await settleAndShot(page, '05-catalog.png');
});

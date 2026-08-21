import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, reload } from './helpers';

/** 第 5/6/7 课最小浏览器 E2E（Demo 优先） */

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

const l5code = {
  [L5[0]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping)\n',
  [L5[1]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping[0])\n',
  [L5[2]]: 'shopping = ["牛奶", "面包", "苹果"]\nprint(len(shopping))\n',
  [L5[3]]: 'shopping = ["牛奶", "面包"]\nshopping.append("苹果")\nprint(shopping)\n',
  [L5[4]]: '# 在这里写下你的购物清单\n',
};
const l6code = {
  [L6[0]]: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
  [L6[1]]: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
  [L6[2]]: 'for number in range(3):\n    print("检查购物清单")\n',
  [L6[3]]: 'prices = [6, 8, 5]\ntotal = 0\n\nfor price in prices:\n    total = total + price\n\nprint(total)\n',
  [L6[4]]: 'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\n# 在这里写你的循环\n',
};
const l7code = {
  [L7[0]]: 'def say_hello():\n    print("欢迎使用购物助手！")\n\nsay_hello()\n',
  [L7[1]]: 'def show_item(item):\n    print(f"商品：{item}")\n\nshow_item("牛奶")\n',
  [L7[2]]: 'def add_price(price1, price2):\n    total = price1 + price2\n    return total\n\nresult = add_price(6, 8)\nprint(result)\n',
  [L7[3]]: 'def calculate_total(prices):\n    total = 0\n\n    for price in prices:\n        total = total + price\n\n    return total\n\nprices = [6, 8, 5]\nresult = calculate_total(prices)\nprint(result)\n',
  [L7[4]]: 'def checkout(prices):\n    # 在这里写你的结账计算器\n    pass\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))\n',
};

/** 预置：指定课的最后一步（前几步已通过，前序课已完成） */
async function presetAt(page: Page, lessonId: string, steps: string[], done: { passedSteps: Record<string, boolean>; everValidated: Record<string, boolean> }, codeByStep: Record<string, string>) {
  await page.goto('/');
  await page.evaluate((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, {
    currentLessonId: lessonId,
    currentStepIndex: 4,
    codeByStep,
    passedSteps: { ...done.passedSteps, ...Object.fromEntries(steps.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...done.everValidated, ...Object.fromEntries(steps.slice(0, 4).map((id) => [id, true])) },
    revealedHints: {},
  });
  await reload(page);
}

test.describe('第 5 课：列表（真实浏览器）', () => {
  test('独立项目正确通过（四商品 + 数量 4）', async ({ page }) => {
    await presetAt(page, 'lesson-5', L5, lessons34Done, l5code);
    await setCode(
      page,
      'shopping = ["牛奶", "面包", "苹果"]\nshopping.append("鸡蛋")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")',
    );
    await runAndWait(page);
    await expectFeedback(page, '鸡蛋');
    await expectFeedback(page, '一共有 4 件商品');
  });

  test('缺少 append 不通过', async ({ page }) => {
    await presetAt(page, 'lesson-5', L5, lessons34Done, l5code);
    await setCode(page, 'shopping = ["牛奶", "面包", "苹果", "鸡蛋"]\nprint(f"一共有 {len(shopping)} 件商品")');
    await runAndWait(page);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('变式通过（铅笔/橡皮/尺子 → 3 件）', async ({ page }) => {
    await presetAt(page, 'lesson-5', L5, lessons34Done, l5code);
    const step5 = L5[4];
    await page.evaluate(({ s, step }) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, revealedHints: { [step]: 3 }, welcomeDismissed: true }, version: 0 }));
    }, {
      s: {
        currentLessonId: 'lesson-5',
        currentStepIndex: 4,
        codeByStep: l5code,
        passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries(L5.slice(0, 4).map((id) => [id, true])) },
        everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries(L5.slice(0, 4).map((id) => [id, true])) },
        revealedHints: {},
      },
      step: step5,
    });
    await reload(page);
    await setCode(page, 'shopping = ["铅笔", "橡皮"]\nshopping.append("尺子")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")');
    await runAndWait(page);
    await expectFeedback(page, '尺子');
    await expectFeedback(page, '一共有 3 件商品');
  });
});

test.describe('第 6 课：循环（真实浏览器）', () => {
  test('独立项目通过（总价 19 元）', async ({ page }) => {
    await presetAt(page, 'lesson-6', L6, lessons34Done, l6code);
    await setCode(
      page,
      'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\nfor item in items:\n    print(item)\n\ntotal = 0\nfor price in prices:\n    total = total + price\n\nprint(f"总价：{total} 元")',
    );
    await runAndWait(page);
    await expectFeedback(page, '总价：19 元');
  });

  test('硬编码总价不通过', async ({ page }) => {
    await presetAt(page, 'lesson-6', L6, lessons34Done, l6code);
    await setCode(page, 'for item in ["牛奶", "面包", "苹果"]:\n    print(item)\nprint("总价：19 元")');
    await runAndWait(page);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });
});

test.describe('第 7 课：函数（真实浏览器）', () => {
  test('双测试通过（19 和 21）', async ({ page }) => {
    await presetAt(page, 'lesson-7', L7, lessons34Done, l7code);
    await setCode(
      page,
      'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 20:\n        total = total - 2\n    return total\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))',
    );
    await runAndWait(page);
    await expectFeedback(page, '19');
    await expectFeedback(page, '21');
    await expectFeedback(page, '🎉 你已经能把列表、循环、条件和函数组合起来解决问题');
  });

  test('硬编码 19/21 不通过', async ({ page }) => {
    await presetAt(page, 'lesson-7', L7, lessons34Done, l7code);
    await setCode(page, 'print(19)\nprint(21)');
    await runAndWait(page);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });
});

test.describe('全局：解锁链与进度（真实浏览器）', () => {
  test('第四课完成 → 4/7 + 第五课解锁；已完成第四课复习显示"已完成"（修复回归）', async ({ page }) => {
    // 第 1-4 课全部完成
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      currentLessonId: 'lesson-4',
      currentStepIndex: 4,
      codeByStep: {},
      passedSteps: lessons34Done.passedSteps,
      everValidated: lessons34Done.everValidated,
      revealedHints: {},
    });
    await reload(page);
    // 顶部 4/7
    await expect(page.locator('.header-progress')).toContainText('4/8');
    // 侧栏第四课"已完成"（不是未解锁）
    const l4row = page.locator('.lesson-row', { hasText: '条件判断' });
    await expect(l4row).toContainText('已完成');
    await expect(l4row).not.toContainText('未解锁');
    // 第五课解锁（可点击）、第六/七课锁定
    await page.getByRole('button', { name: '课程目录' }).click();
    await expect(page.locator('.drawer-lesson-row', { hasText: '列表：制作购物清单' })).toBeEnabled();
    await expect(page.locator('.drawer-lesson-row', { hasText: '循环：自动处理购物清单' })).toBeDisabled();
    await expect(page.locator('.drawer-lesson-row', { hasText: '函数：制作结账计算器' })).toBeDisabled();
  });

  test('第五课完成后第六课解锁；第六课完成后第七课解锁', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      ...lessons34Done,
      currentLessonId: 'lesson-5',
      currentStepIndex: 4,
      codeByStep: {},
      revealedHints: {},
      everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries(L5.map((id) => [id, true])) },
    });
    await reload(page);
    await expect(page.locator('.header-progress')).toContainText('5/8');
    // 第六课解锁、第七课锁定
    await page.getByRole('button', { name: '课程目录' }).click();
    await expect(page.locator('.drawer-lesson-row', { hasText: '循环：自动处理购物清单' })).toBeEnabled();
    await expect(page.locator('.drawer-lesson-row', { hasText: '函数：制作结账计算器' })).toBeDisabled();
    await page.getByRole('button', { name: '关闭目录' }).click();
    // 第六课完成 → 第七课解锁（状态需保留第五课完成记录）
    await page.evaluate(({ s, l5, l6 }) => {
      localStorage.setItem(
        'pyw-course-v1',
        JSON.stringify({
          state: {
            ...s,
            everValidated: {
              ...s.everValidated,
              ...Object.fromEntries(l5.map((id: string) => [id, true])),
              ...Object.fromEntries(l6.map((id: string) => [id, true])),
            },
          },
          version: 0,
        }),
      );
    }, {
      s: {
        ...lessons34Done,
        currentLessonId: 'lesson-6',
        currentStepIndex: 4,
        codeByStep: {},
        revealedHints: {},
        welcomeDismissed: true,
      },
      l5: L5,
      l6: L6,
    });
    await reload(page);
    await page.locator('.lesson-row', { hasText: '函数：制作结账计算器' }).click();
    await expect(page.locator('.lesson-title')).toContainText('函数：制作结账计算器');
  });

  test('第七课完成后 7/7 + 第八课解锁', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(({ s, allIds }) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, everValidated: { ...s.everValidated, ...Object.fromEntries(allIds.map((id: string) => [id, true])) }, welcomeDismissed: true }, version: 0 }));
    }, {
      s: {
        ...lessons34Done,
        currentLessonId: 'lesson-7',
        currentStepIndex: 4,
        codeByStep: {},
        revealedHints: {},
      },
      allIds: [...L5, ...L6, ...L7],
    });
    await reload(page);
    await expect(page.locator('.header-progress')).toContainText('7/8');
    // 第八课（综合项目）已解锁
    await page.getByRole('button', { name: '课程目录' }).click();
    await expect(page.locator('.drawer-lesson-row', { hasText: '购物预算助手' })).toBeEnabled();
  });

  test('刷新保留第 7 课进度', async ({ page }) => {
    await presetAt(page, 'lesson-7', L7, lessons34Done, l7code);
    await setCode(
      page,
      'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 20:\n        total = total - 2\n    return total\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))',
    );
    await runAndWait(page);
    await expectFeedback(page, '🎉');
    await reload(page);
    await expect(page.locator('.lesson-title')).toContainText('函数：制作结账计算器');
    await expect(page.locator('.cm-content')).toContainText('def checkout');
    await expect(page.locator('.feedback-success')).toBeVisible();
  });
});

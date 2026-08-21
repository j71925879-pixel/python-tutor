import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, reload } from './helpers';

/** 第 8 课综合项目 + 完成状态单一事实来源回归（Demo 最小集） */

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

async function fillInputs(page: Page, values: string[]) {
  const fields = page.locator('.program-input-field');
  for (let i = 0; i < values.length; i++) {
    await fields.nth(i).fill(values[i]);
  }
}

/** 预置：第 8 课里程碑 5（第 1-7 课完成，合法状态） */
async function presetM5(page: Page) {
  await page.goto('/');
  await page.evaluate((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, {
    ...lessons34Done,
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    passedSteps: {
      ...lessons34Done.passedSteps,
      ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])),
      ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])),
    },
    everValidated: {
      ...lessons34Done.everValidated,
      ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])),
      ...Object.fromEntries(M8.slice(0, 4).map((id) => [id, true])),
    },
  });
  await reload(page);
}

test.describe('完成状态单一事实来源（回归）', () => {
  test('第 5、6、7 课依次完成 → 顶部 5/8、6/8、7/8，并依次解锁下一课', async ({ page }) => {
    for (const [lessonId, steps, expectedProgress, nextTitle] of [
      ['lesson-5', L5, '5/8', '循环：自动处理购物清单'],
      ['lesson-6', L6, '6/8', '函数：制作结账计算器'],
      ['lesson-7', L7, '7/8', '综合项目：制作购物预算助手'],
    ] as const) {
      await page.goto('/');
      // 前序课程完成 + 本课全部步骤完成（合法完整状态）
      const ever = { ...lessons34Done.everValidated };
      for (const [lid, stepsArr] of [['lesson-5', L5], ['lesson-6', L6], ['lesson-7', L7]] as const) {
        if (lid === lessonId) break;
        for (const id of stepsArr) ever[id] = true;
      }
      for (const id of steps) ever[id] = true;
      await page.evaluate((s) => {
        localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
      }, {
        currentLessonId: lessonId,
        currentStepIndex: 4,
        codeByStep: {},
        passedSteps: { ...lessons34Done.passedSteps, ...Object.fromEntries([...L5, ...L6, ...L7].filter((id) => ever[id]).map((id) => [id, true])) },
        everValidated: ever,
        revealedHints: {},
      });
      await reload(page);
      await expect(page.locator('.header-progress')).toContainText(expectedProgress);
      // 下一课已解锁
      await page.getByRole('button', { name: '课程目录' }).click();
      await expect(page.locator('.drawer-lesson-row', { hasText: nextTitle })).toBeEnabled();
      await page.getByRole('button', { name: '关闭目录' }).click();
    }
  });

  test('第 7 课完成后第 8 课解锁', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      ...lessons34Done,
      currentLessonId: 'lesson-7',
      currentStepIndex: 4,
      codeByStep: {},
      revealedHints: {},
      everValidated: { ...lessons34Done.everValidated, ...Object.fromEntries([...L5, ...L6, ...L7].map((id) => [id, true])) },
    });
    await reload(page);
    await expect(page.locator('.header-progress')).toContainText('7/8');
    await page.getByRole('button', { name: '课程目录' }).click();
    await expect(page.locator('.drawer-lesson-row', { hasText: '购物预算助手' })).toBeEnabled();
  });
});

test.describe('第 8 课：综合项目（真实浏览器）', () => {
  test('三个场景全部通过 + 项目完成页（8/8 + 🎉 + 能力清单）', async ({ page }) => {
    await presetM5(page);
    await expect(page.locator('.step-tabs-label')).toContainText('项目进度 5 / 5');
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
    await expect(page.locator('.header-progress')).toContainText('8/8');
    // 项目完成页：能力清单 + 两个操作（不显示"下一课正在准备中"）
    await expect(page.locator('.project-done-points')).toContainText('接收用户输入');
    await expect(page.locator('.project-done-points')).toContainText('用函数组织代码');
    await expect(page.getByRole('button', { name: '重新运行项目' })).toBeVisible();
    await expect(page.getByRole('button', { name: '查看我的学习总结' })).toBeVisible();
    // 项目完成页不再提示"下一课正在准备中"
    await expect(page.locator('.output-panel')).not.toContainText('下一课正在准备中');
  });

  test('明显硬编码答案不能完成项目', async ({ page }) => {
    await presetM5(page);
    await setCode(
      page,
      'name = input("你叫什么名字？")\nbudget_text = input("你的购物预算是多少？")\nbudget = int(budget_text)\nprint(f"{name}的购物清单：")\nprint("原价：23 元")\nprint("优惠后：21 元")\nprint("预算足够，还剩 9 元")',
    );
    for (const [name, budget] of [
      ['小雨', '30'],
      ['阿杰', '20'],
      ['小林', '21'],
    ] as const) {
      await fillInputs(page, [name, budget]);
      await runAndWait(page);
    }
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '查看我的学习总结' })).toHaveCount(0);
  });

  test('学习总结页：8 门课 + 能力地图 + 回到复习', async ({ page }) => {
    await presetM5(page);
    // 模拟完成全部 8 课
    const allIds = [...L1, ...L2, ...L3, ...L4, ...L5, ...L6, ...L7, ...M8];
    await page.evaluate(({ s, ids }) => {
      const all = Object.fromEntries(ids.map((id: string) => [id, true]));
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, everValidated: { ...s.everValidated, ...all }, welcomeDismissed: true }, version: 0 }));
    }, {
      s: {
        ...lessons34Done,
        currentLessonId: 'lesson-8',
        currentStepIndex: 4,
        codeByStep: {},
        revealedHints: {},
      },
      ids: allIds,
    });
    await reload(page);
    await page.getByRole('button', { name: '学习总结' }).click();
    await expect(page.locator('.drawer', { hasText: '学习总结' })).toBeVisible();
    await expect(page.locator('.summary-stat-num').first()).toContainText('8/8');
    await expect(page.locator('.skill-map')).toContainText('基础输出');
    await expect(page.locator('.skill-map')).toContainText('综合应用');
    await expect(page.locator('.skill-item.is-mastered')).toHaveCount(8);
    await expect(page.locator('.summary-save-note')).toContainText('当前浏览器');
    await page.getByRole('button', { name: '回到课程复习' }).click();
    await expect(page.locator('.drawer')).toHaveCount(0);
  });

  test('刷新保留第 8 课项目代码、输入和完成状态', async ({ page }) => {
    await presetM5(page);
    await setCode(page, FULL_CODE);
    await fillInputs(page, ['小雨', '30']);
    await runAndWait(page);
    await expectFeedback(page, '还剩 9');
    // 三场景全过 → 完成
    for (const [name, budget] of [
      ['阿杰', '20'],
      ['小林', '21'],
    ] as const) {
      await fillInputs(page, [name, budget]);
      await runAndWait(page);
    }
    await expectFeedback(page, '🎉 购物预算助手完成！');
    await reload(page);
    await expect(page.locator('.lesson-title')).toContainText('综合项目');
    await expect(page.locator('.cm-content')).toContainText('def checkout');
    await expect(page.locator('.feedback-success')).toBeVisible();
    await expect(page.locator('.header-progress')).toContainText('8/8');
  });

  test('第一课仍能打开并运行', async ({ page }) => {
    await presetM5(page);
    // 从第 8 课回到第一课：走课程目录（侧栏只显示当前章节）
    await page.getByRole('button', { name: '课程目录' }).click();
    await page.locator('.drawer-lesson-row', { hasText: '让 Python 向你问好' }).click();
    await expect(page.locator('.lesson-title')).toContainText('让 Python 向你问好');
    await runAndWait(page);
    await expectFeedback(page, 'Hello, World!');
  });
});

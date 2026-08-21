import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback } from './helpers';

/** 零基础试玩准备的最小验证 */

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

async function fillInputs(page: Page, values: string[]) {
  const fields = page.locator('.program-input-field');
  for (let i = 0; i < values.length; i++) {
    await fields.nth(i).fill(values[i]);
  }
}

async function presetM5(page: Page) {
  await page.goto('/');
  await page.evaluate((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: s, version: 0 }));
  }, {
    currentLessonId: 'lesson-8',
    currentStepIndex: 4,
    codeByStep: {},
    revealedHints: {},
    welcomeDismissed: true, // 已看过欢迎层
    passedSteps: { ...Object.fromEntries(ALL_STEPS.slice(0, ALL_STEPS.length - 1).map((id) => [id, true])) },
    everValidated: { ...Object.fromEntries(ALL_STEPS.slice(0, ALL_STEPS.length - 1).map((id) => [id, true])) },
  });
  await page.reload();
}

test.describe('试玩准备（最小验证）', () => {
  test('1. 新用户能看到欢迎入口并进入第一课', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.welcome-card')).toBeVisible();
    await expect(page.locator('.welcome-title')).toContainText('欢迎来到 Python 成长工坊');
    await expect(page.locator('.welcome-meta')).toContainText('共 8 课');
    await expect(page.locator('.welcome-note')).toContainText('Demo 版');
    await page.getByRole('button', { name: '开始第一课' }).click();
    await expect(page.locator('.welcome-card')).toHaveCount(0);
    await expect(page.locator('.lesson-title')).toContainText('让 Python 向你问好');
    // 关闭后刷新不再出现
    await page.reload();
    await expect(page.locator('.welcome-card')).toHaveCount(0);
  });

  test('2. 有进度的用户：欢迎层突出「继续学习」并显示上次课程', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: s, version: 0 }));
    }, {
      currentLessonId: 'lesson-5',
      currentStepIndex: 0,
      codeByStep: {},
      revealedHints: {},
      passedSteps: { ...Object.fromEntries([...L1, ...L2, ...L3, ...L4].map((id) => [id, true])) },
      everValidated: { ...Object.fromEntries([...L1, ...L2, ...L3, ...L4].map((id) => [id, true])) },
    });
    await page.reload();
    await expect(page.locator('.welcome-card')).toBeVisible();
    await expect(page.getByRole('button', { name: /继续学习：/ })).toBeVisible();
    await page.getByRole('button', { name: /继续学习：/ }).click();
    await expect(page.locator('.welcome-card')).toHaveCount(0);
  });

  test('3. 第 8 课完成卡无需滚动即可看到（输出折叠）', async ({ page }) => {
    await presetM5(page);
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
    // 完成卡在首屏（视口内）：运行结束后应用会自动把结果区滚入视野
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
    // 主操作"查看我的学习总结"，次操作"重新运行项目"
    await expect(page.getByRole('button', { name: '查看我的学习总结' })).toBeVisible();
    await expect(page.getByRole('button', { name: '重新运行项目' })).toBeVisible();
    // 实际输出折叠为"查看最后一次运行结果"
    await expect(page.locator('.output-collapse summary')).toContainText('查看最后一次运行结果');
  });

  test('4. 学习总结指标：已完成课程 8/8、基础课程 7/7、综合项目 1/1，标签准确', async ({ page }) => {
    await presetM5(page);
    await page.evaluate((ids) => {
      const all = Object.fromEntries(ids.map((id: string) => [id, true]));
      const s = JSON.parse(localStorage.getItem('pyw-course-v1')!);
      s.state.everValidated = { ...s.state.everValidated, ...all };
      localStorage.setItem('pyw-course-v1', JSON.stringify(s));
    }, ALL_STEPS);
    await page.reload();
    await page.getByRole('button', { name: '学习总结' }).click();
    const nums = await page.locator('.summary-stat-num').allInnerTexts();
    const labels = await page.locator('.summary-stat-label').allInnerTexts();
    expect(nums).toEqual(['8/8', '7/7', '1/1']);
    expect(labels).toEqual(['已完成课程', '基础课程', '综合项目']);
  });

  test('5. 重置只清除本产品数据，不影响其他同源数据，并回到欢迎状态', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.setItem('other-site-data', 'keep-me');
      localStorage.setItem(
        'pyw-course-v1',
        JSON.stringify({
          state: {
            currentLessonId: 'lesson-3',
            currentStepIndex: 0,
            codeByStep: {},
            revealedHints: {},
            everValidated: { 'lesson-1-step-1': true },
            welcomeDismissed: true,
          },
          version: 0,
        }),
      );
    });
    await page.reload();
    await page.getByRole('button', { name: '学习总结' }).click();
    await page.getByRole('button', { name: '重新开始学习' }).click();
    await expect(page.locator('.reset-confirm')).toContainText('无法撤销');
    await page.getByRole('button', { name: '确定重新开始' }).click();
    // 本产品 key 被删除、其他 key 保留
    const after = await page.evaluate(() => ({
      own: localStorage.getItem('pyw-course-v1'),
      other: localStorage.getItem('other-site-data'),
    }));
    expect(after.own).toBeNull();
    expect(after.other).toBe('keep-me');
    // 回到欢迎状态
    await page.reload();
    await expect(page.locator('.welcome-card')).toBeVisible();
  });

  test('6. 导出试玩记录不包含姓名、代码和输入内容', async ({ page }) => {
    await presetM5(page);
    await setCode(page, FULL_CODE);
    await fillInputs(page, ['小雨', '30']);
    await runAndWait(page);
    await expectFeedback(page, '还剩 9');
    await page.getByRole('button', { name: '学习总结' }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出试玩记录' }).click();
    const download = await downloadPromise;
    const path = await download.path();
    const fs = await import('node:fs');
    const text = fs.readFileSync(path!, 'utf-8');
    const record = JSON.parse(text);
    expect(record.demoVersion).toBeTruthy();
    expect(record.exportedAt).toBeTruthy();
    expect(Array.isArray(record.lessons)).toBe(true);
    expect(record.lessons[0].steps[0].attempts).toBeGreaterThanOrEqual(0);
    // 不含敏感内容
    expect(text).not.toContain('小雨');
    expect(text).not.toContain('calculate_total'); // 不含代码全文
    expect(text).not.toContain('codeByStep');
    expect(text).not.toContain('inputsByStep');
    expect(text).not.toContain('rawError');
  });
});

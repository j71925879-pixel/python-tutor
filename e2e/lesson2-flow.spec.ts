import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, reload, revealAllHints } from './helpers';
import { execFileSync } from 'node:child_process';

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];

/** 第一课全部完成的进度（第二课解锁的前提） */
const lesson1Done = {
  passedSteps: Object.fromEntries(L1.map((id) => [id, true])),
  everValidated: Object.fromEntries(L1.map((id) => [id, true])),
};

/** 预置：第二课指定步骤（前几步已通过） */
function presetLesson2(page: Page, stepIndex: number, opts: { revealedHints?: Record<string, number> } = {}) {
  const state = {
    currentLessonId: 'lesson-2',
    currentStepIndex: stepIndex,
    codeByStep: {
      [L2[0]]: 'money = 20\nprint(money)\n',
      [L2[1]]: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
      [L2[2]]: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
      [L2[3]]: 'money = "50"\nleft = money - 20\nprint(left)\n',
      [L2[4]]: '# 在这里写下你的零花钱计算器\n',
    },
    passedSteps: {
      ...lesson1Done.passedSteps,
      ...Object.fromEntries(L2.slice(0, stepIndex).map((id) => [id, true])),
    },
    everValidated: {
      ...lesson1Done.everValidated,
      ...Object.fromEntries(L2.slice(0, stepIndex).map((id) => [id, true])),
    },
    revealedHints: opts.revealedHints ?? {},
  };
  return page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

test.describe('第二课：变量与数字（真实浏览器）', () => {
  test('1. 第一课完成后第二课解锁', async ({ page }) => {
    await page.addInitScript((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, { ...lesson1Done, currentLessonId: 'lesson-1', currentStepIndex: 0, codeByStep: {}, revealedHints: {} });
    await page.goto('/');
    // 第二课可点击（未锁定）
    const l2row = page.locator('.lesson-row', { hasText: '变量与数字' });
    await expect(l2row).toBeEnabled();
    await l2row.click();
    await expect(page.locator('.lesson-title')).toContainText('变量与数字');
  });

  test('2. 打开第二课：标题与 5 个步骤', async ({ page }) => {
    await presetLesson2(page, 0);
    await page.goto('/');
    await expect(page.locator('.lesson-title')).toContainText('变量与数字：制作零花钱计算器');
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 1 / 5');
    await expect(page.locator('.cm-content')).toContainText('money = 20');
  });

  test('3. 步骤 1 正确运行（输出 20）', async ({ page }) => {
    await presetLesson2(page, 0);
    await page.goto('/');
    await runAndWait(page);
    await expectFeedback(page, '20');
    await expectFeedback(page, '这个盒子现在保存着数字 20');
  });

  test('4. 步骤 2 未修改时不能通过', async ({ page }) => {
    await presetLesson2(page, 1);
    await page.goto('/');
    await runAndWait(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('5. 步骤 2 正确修改（count=5 → 30）并通过', async ({ page }) => {
    await presetLesson2(page, 1);
    await page.goto('/');
    await setCode(page, 'price = 6\ncount = 5\ntotal = price * count\nprint(total)');
    await runAndWait(page);
    await expectFeedback(page, '30');
    await expectFeedback(page, '让 Python 用单价和数量计算出了总价');
    await page.getByRole('button', { name: /进入下一步/ }).click();
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 5');
  });

  test('6. 步骤 3 正确完成（count=4 → 18）', async ({ page }) => {
    await presetLesson2(page, 2);
    await page.goto('/');
    await setCode(page, 'money = 50\nprice = 8\ncount = 4\n\nspent = price * count\nleft = money - spent\n\nprint(left)');
    await runAndWait(page);
    await expectFeedback(page, '18');
    await expectFeedback(page, '大问题拆成小步骤');
  });

  test('7. 步骤 4 首次产生预期 TypeError 且提示友好', async ({ page }) => {
    await presetLesson2(page, 3);
    await page.goto('/');
    // 运行会报错的原代码
    await runAndWait(page);
    await expectFeedback(page, '文字');
    await expectFeedback(page, '去掉 50 两边的引号');
    await expect(page.locator('.output-panel')).toContainText('程序运行时报错了');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('8. 步骤 4 修复后通过（money=50 → 30）', async ({ page }) => {
    await presetLesson2(page, 3);
    await page.goto('/');
    // 先经历错误（记录体验）
    await runAndWait(page);
    await expectFeedback(page, '去掉 50 两边的引号');
    // 修复
    await setCode(page, 'money = 50\nleft = money - 20\nprint(left)');
    await runAndWait(page);
    await expectFeedback(page, '30');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toBeVisible();
  });

  test('9. 步骤 5 硬编码答案（print(52)）不能通过', async ({ page }) => {
    await presetLesson2(page, 4);
    await page.goto('/');
    await setCode(page, 'print(52)');
    await runAndWait(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('10. 步骤 5 使用变量和计算通过', async ({ page }) => {
    await presetLesson2(page, 4);
    await page.goto('/');
    await setCode(
      page,
      'daily_money = 10\ndays = 7\nstationery = 18\n\ntotal_money = daily_money * days\nleft = total_money - stationery\n\nprint(left)',
    );
    await runAndWait(page);
    await expectFeedback(page, '52');
    await expectFeedback(page, '你完成了第一个计算器');
  });

  test('11. 提示逐级展开', async ({ page }) => {
    await presetLesson2(page, 4);
    await page.goto('/');
    await page.getByRole('button', { name: /需要一点提示/ }).click();
    const h2 = page.locator('.hint-card', { hasText: '提示 2' }).getByRole('button');
    const h3 = page.locator('.hint-card', { hasText: '完整答案' }).getByRole('button');
    await expect(h2).toBeDisabled();
    await expect(h3).toBeDisabled();
    await page.locator('.hint-card', { hasText: '提示 1' }).getByRole('button', { name: '查看' }).click();
    await expect(page.locator('.hint-card', { hasText: '提示 1' })).toContainText('先计算 7 天一共有多少钱');
    await expect(h2).toBeEnabled();
    await h2.click();
    await expect(page.locator('.hint-card', { hasText: '提示 2' })).toContainText('总金额');
  });

  test('12. 查看完整答案后切换为变式题（37）', async ({ page }) => {
    await presetLesson2(page, 4);
    await page.goto('/');
    await revealAllHints(page);
    await expect(page.locator('.variant-badge')).toBeVisible();
    await expect(page.locator('.task-card')).toContainText('37');
    // 变式提示条明确告知
    await expect(page.locator('.variant-notice')).toContainText('数字不同的题');
    // 原题答案不再通过
    await setCode(
      page,
      'daily_money = 10\ndays = 7\nstationery = 18\n\ntotal_money = daily_money * days\nleft = total_money - stationery\n\nprint(left)',
    );
    await runAndWait(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
  });

  test('13. 变式硬编码（print(37)）不能通过', async ({ page }) => {
    await presetLesson2(page, 4, { revealedHints: { [L2[4]]: 3 } });
    await page.goto('/');
    await setCode(page, 'print(37)');
    await runAndWait(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
  });

  test('14. 变式正确完成（每天 12、5 天、花 23 → 37）', async ({ page }) => {
    await presetLesson2(page, 4, { revealedHints: { [L2[4]]: 3 } });
    await page.goto('/');
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)');
    await runAndWait(page);
    await expectFeedback(page, '37');
    await expectFeedback(page, '你完成了第一个计算器');
  });

  test('15. 第二课完成：🎉 + 变式计算过程总结 + 解锁第三课', async ({ page }) => {
    await presetLesson2(page, 4, { revealedHints: { [L2[4]]: 3 } });
    await page.goto('/');
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)');
    await runAndWait(page);
    await expectFeedback(page, '🎉 本课完成！');
    // 变式完成总结：与当前通过的题目一致（12 × 5 − 23 = 37）
    await expect(page.locator('.lesson-summary-pre')).toContainText('每天 12 元 × 5 天 = 60 元');
    await expect(page.locator('.lesson-summary-pre')).toContainText('37 元');
    await expect(page.locator('.lesson-summary-pre')).not.toContainText('10 元 × 7 天');
    await expect(page.locator('.lesson-summary-note')).toContainText('计算步骤没有变');
    // 第 3 课已解锁：出现"下一课：输入与转换"按钮（真实课程，非占位）
    await expect(page.getByRole('button', { name: /下一课：输入与转换/ })).toBeVisible();
    // 头部进度（已完成 2/7 可完成课程），侧栏第二课已完成
    await expect(page.locator('.header-progress')).toContainText('2/8');
    await expect(page.locator('.lesson-row', { hasText: '变量与数字' })).toContainText('已完成');
  });

  test('16. 刷新保留第二课进度', async ({ page }) => {
    // 一次性写入预置状态（addInitScript 会在每次 reload 时覆盖真实进度，这里不用）
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      currentLessonId: 'lesson-2',
      currentStepIndex: 1,
      codeByStep: {
        [L2[0]]: 'money = 20\nprint(money)\n',
        [L2[1]]: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
        [L2[2]]: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
        [L2[3]]: 'money = "50"\nleft = money - 20\nprint(left)\n',
        [L2[4]]: '# 在这里写下你的零花钱计算器\n',
      },
      passedSteps: { ...lesson1Done.passedSteps, [L2[0]]: true },
      everValidated: { ...lesson1Done.everValidated, [L2[0]]: true },
      revealedHints: {},
    });
    await reload(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 5');
    await setCode(page, 'price = 6\ncount = 5\ntotal = price * count\nprint(total)');
    await runAndWait(page);
    await expectFeedback(page, '30');
    await page.getByRole('button', { name: /进入下一步/ }).click();
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 5');
    await reload(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 5');
    await expect(page.locator('.step-pill').nth(1)).toContainText('✓');
    // 代码保留
    await page.locator('.step-pill').nth(1).click();
    await expect(page.locator('.cm-content')).toContainText('count = 5');
  });

  test('17. 回到第一课复习再返回，第二课进度不丢失', async ({ page }) => {
    await page.goto('/');
    await page.evaluate((s) => {
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    }, {
      currentLessonId: 'lesson-2',
      currentStepIndex: 2,
      codeByStep: {
        [L2[0]]: 'money = 20\nprint(money)\n',
        [L2[1]]: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
        [L2[2]]: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
        [L2[3]]: 'money = "50"\nleft = money - 20\nprint(left)\n',
        [L2[4]]: '# 在这里写下你的零花钱计算器\n',
      },
      passedSteps: { ...lesson1Done.passedSteps, [L2[0]]: true, [L2[1]]: true },
      everValidated: { ...lesson1Done.everValidated, [L2[0]]: true, [L2[1]]: true },
      revealedHints: {},
      lastStepByLesson: { 'lesson-2': 2 },
    });
    await reload(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 5');
    await setCode(page, 'money = 50\nprice = 8\ncount = 4\n\nspent = price * count\nleft = money - spent\n\nprint(left)');
    await runAndWait(page);
    await expectFeedback(page, '18');
    // 回第一课
    await page.locator('.lesson-row', { hasText: '让 Python 向你问好' }).click();
    await expect(page.locator('.lesson-title')).toContainText('让 Python 向你问好');
    // 再返回第二课：保留在步骤 3
    await page.locator('.lesson-row', { hasText: '变量与数字' }).click();
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 5');
    // 步骤 2 仍通过、代码仍在
    await expect(page.locator('.step-pill').nth(1)).toContainText('✓');
  });

  test('18. 860px 下第二课任务/编辑器/结果区无截断', async ({ page }) => {
    await presetLesson2(page, 4);
    await page.setViewportSize({ width: 860, height: 900 });
    await page.goto('/');
    // 任务卡完整可见（在面板内，未被裁剪）
    const overflow = await page.evaluate(() => {
      const panel = document.querySelector('.task-panel') as HTMLElement;
      const card = document.querySelector('.task-card') as HTMLElement;
      const p = panel.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return {
        panelScroll: panel.scrollHeight - panel.clientHeight,
        cardVisible: c.bottom <= p.bottom + 1 && c.top >= p.top - 1,
        cardBottom: Math.round(c.bottom),
        panelBottom: Math.round(p.bottom),
      };
    });
    expect(overflow.panelScroll).toBeLessThanOrEqual(0); // 面板内部不滚动
    expect(overflow.cardVisible).toBe(true); // 任务卡完整显示
    // 编辑器与结果区可见
    await expect(page.locator('.editor-host')).toBeVisible();
    await expect(page.locator('.output-panel')).toBeVisible();
  });

  test('19. 联系表包含有效图像（自动验证）', () => {
    // 重新生成联系表，脚本内部验证 8 张图 complete && naturalWidth>0，失败则非零退出
    const out = execFileSync('node', ['scripts/make-contact-sheet.mjs'], {
      cwd: process.cwd(),
      encoding: 'utf-8',
    });
    expect(out).toContain('8/8');
    expect(out).toContain('成功');
  });
});

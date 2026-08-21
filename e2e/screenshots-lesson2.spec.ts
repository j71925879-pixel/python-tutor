import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, revealAllHints } from './helpers';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = 'artifacts/screenshots/lesson2';
mkdirSync(SHOT_DIR, { recursive: true });

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];

const lesson1Done = {
  passedSteps: Object.fromEntries(L1.map((id) => [id, true])),
  everValidated: Object.fromEntries(L1.map((id) => [id, true])),
};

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
    passedSteps: { ...lesson1Done.passedSteps, ...Object.fromEntries(L2.slice(0, stepIndex).map((id) => [id, true])) },
    everValidated: { ...lesson1Done.everValidated, ...Object.fromEntries(L2.slice(0, stepIndex).map((id) => [id, true])) },
    revealedHints: opts.revealedHints ?? {},
  };
  return page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

async function settleAndShot(page: Page, name: string) {
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    el?.blur?.();
  });
  await page.screenshot({ path: `${SHOT_DIR}/${name}`, fullPage: false });
}

test('第二课截图 1/7：初始状态（步骤 1）', async ({ page }) => {
  await presetLesson2(page, 0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.app')).toBeVisible();
  await settleAndShot(page, '01-initial.png');
});

test('第二课截图 2/7：数字计算成功（步骤 2 通过，讲解与任务卡不重复）', async ({ page }) => {
  await presetLesson2(page, 1);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  // 讲解不含重复操作指令（讲解解释概念，任务卡只留行动）
  const explain = await page.locator('.explain-content').innerText();
  expect(explain).toContain('单价');
  expect(explain).not.toContain('把 `count` 从 4 改成 5');
  await setCode(page, 'price = 6\ncount = 5\ntotal = price * count\nprint(total)');
  await runAndWait(page);
  await expectFeedback(page, '让 Python 用单价和数量计算出了总价');
  await settleAndShot(page, '02-calculation-success.png');
});

test('第二课截图 3/7：步骤 4 预期类型错误（学生友好第一层）', async ({ page }) => {
  await presetLesson2(page, 3);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await runAndWait(page);
  await expectFeedback(page, '去掉 50 两边的引号');
  await settleAndShot(page, '03-typeerror-expected.png');
});

test('第二课截图 4/7：独立项目错误答案（学生语言反馈 + 判定详情折叠）', async ({ page }) => {
  await presetLesson2(page, 4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await setCode(page, 'print(52)');
  await runAndWait(page);
  // 第一层是学生语言，不含"至少 4 个变量"这类机器判定语言
  await expectFeedback(page, '请先分别用变量保存这些信息');
  const panel = await page.locator('.output-panel').innerText();
  expect(panel).not.toContain('至少 4 个变量');
  // 展开判定详情（技术行折叠）
  await page.getByRole('button', { name: '查看判定详情' }).click();
  await expect(page.locator('.details-list')).toContainText('数字变量');
  await settleAndShot(page, '04-project-wrong.png');
});

test('第二课截图 5/7：变式题提示（变式数据 + 原题答案折叠）', async ({ page }) => {
  await presetLesson2(page, 4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await revealAllHints(page);
  await expect(page.locator('.variant-badge')).toBeVisible();
  await expect(page.locator('.task-card')).toContainText('37');
  // 变式提示条 + 变式结构提示（不含原题数字 10/7/18）
  await expect(page.locator('.variant-notice')).toContainText('数字不同的题');
  // revealAllHints 已展开提示面板，直接读取变式提示内容
  await expect(page.locator('.hints-list')).toBeVisible();
  const hintsText = await page.locator('.hints-list').innerText();
  expect(hintsText).toContain('总金额 = 每天的钱 × 天数');
  expect(hintsText).not.toContain('每天 10 元');
  // 原题答案保留在折叠区
  await page.getByRole('button', { name: /刚才的参考答案/ }).click();
  await expect(page.locator('.original-answer')).toContainText('daily_money = 10');
  await settleAndShot(page, '05-hint3-variant.png');
});

test('第二课截图 6/7：变式完成（编辑器完整代码 + 变式总结 37 + 同屏可见）', async ({ page }) => {
  await presetLesson2(page, 4, { revealedHints: { [L2[4]]: 3 } });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const code = 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)';
  await setCode(page, code);
  // 截图前从 CodeMirror 取全文断言：包含变量/乘法/减法/print（产生 37 的完整代码）
  const cm = await page.evaluate(() => (document.querySelector('.cm-content') as HTMLElement)?.innerText ?? '');
  for (const token of ['12', '5', '23', '*', '-', 'print']) expect(cm).toContain(token);
  await runAndWait(page);
  await expectFeedback(page, '37');
  await expectFeedback(page, '🎉 本课完成！');
  // 变式完成总结（12 × 5 − 23 = 37）+ 补充句
  await expect(page.locator('.lesson-summary-pre')).toContainText('每天 12 元 × 5 天 = 60 元');
  await expect(page.locator('.lesson-summary-pre')).toContainText('37 元');
  await expect(page.locator('.lesson-summary-note')).toContainText('计算步骤没有变');
  // 截图前不再修改代码：编辑器内容与输出对应；
  // 若编辑器内部可滚动则滚动到底，保证截图能证明计算与输出一致（print 行可见）
  const after = await page.evaluate(() => (document.querySelector('.cm-content') as HTMLElement)?.innerText ?? '');
  expect(after).toContain('print(left)');
  await page.evaluate(() => {
    const host = document.querySelector('.editor-host') as HTMLElement;
    if (host.scrollHeight > host.clientHeight + 1) {
      host.scrollTop = host.scrollHeight;
    }
  });
  await settleAndShot(page, '06-lesson2-complete.png');
});

test('第二课截图 7/7：860px 页面（单一纵向滚动、无截断）', async ({ page }) => {
  await presetLesson2(page, 2);
  await page.setViewportSize({ width: 860, height: 900 });
  await page.goto('/');
  await expect(page.locator('.task-card')).toBeVisible();
  await expect(page.locator('.explain-content')).toHaveCount(0); // 讲解折叠
  const measure = await page.evaluate(() => {
    const panel = document.querySelector('.task-panel') as HTMLElement;
    const card = document.querySelector('.task-card') as HTMLElement;
    const p = panel.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    return { panelScroll: panel.scrollHeight - panel.clientHeight, cardVisible: c.bottom <= p.bottom + 1 };
  });
  expect(measure.panelScroll).toBeLessThanOrEqual(0);
  expect(measure.cardVisible).toBe(true);
  await settleAndShot(page, '07-viewport-860.png');
});

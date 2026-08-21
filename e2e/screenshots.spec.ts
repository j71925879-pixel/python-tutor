import { test, expect, type Page } from '@playwright/test';
import { freshState, setCode, runCode, expectFeedback, revealAllHints } from './helpers';
import { mkdirSync } from 'node:fs';

const SHOT_DIR = 'artifacts/screenshots';
mkdirSync(SHOT_DIR, { recursive: true });

const s1 = 'lesson-1-step-1';
const s2 = 'lesson-1-step-2';
const s3 = 'lesson-1-step-3';
const s4 = 'lesson-1-step-4';

const atStep4 = {
  currentLessonId: 'lesson-1',
  currentStepIndex: 3,
  codeByStep: {
    [s1]: 'print("Hello, World!")\n',
    [s2]: 'print("你好，小明！")\n',
    [s3]: 'name = "小红"\nprint("你好，" + name + "！")\n',
    [s4]: '# 在这里写下你的程序\n',
  },
  passedSteps: { [s1]: true, [s2]: true, [s3]: true },
  everValidated: { [s1]: true, [s2]: true, [s3]: true },
  revealedHints: {},
};

async function preset(page: Page, state: Record<string, unknown>) {
  await page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

/** 截图前让页面稳定：等待渲染、收起输入焦点（避免光标闪烁） */
async function settleAndShot(page: Page, name: string) {
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    el?.blur?.();
  });
  await page.screenshot({ path: `${SHOT_DIR}/${name}`, fullPage: false });
}

test('截图 1/8：1280×800 初始页面', async ({ page }) => {
  await freshState(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.locator('.app')).toBeVisible();
  await settleAndShot(page, '01-initial-1280.png');
});

test('截图 2/8：正确运行状态（步骤 1 通过）', async ({ page }) => {
  await freshState(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await runCode(page);
  await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
  await settleAndShot(page, '02-success-1280.png');
});

test('截图 3/8：普通答案错误状态（步骤 4 输出不符）', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await setCode(page, 'print("我正在学 Python！")');
  await runCode(page);
  await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
  await settleAndShot(page, '03-answer-wrong-1280.png');
});

test('截图 4/8：Python 语法错误状态（含行号与折叠详情）', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await setCode(page, 'print("我正在学习 Python！"\nprint("x")');
  await runCode(page);
  await expectFeedback(page, '代码有语法问题');
  // 展开详细错误，让截图包含原始信息
  const toggle = page.getByRole('button', { name: '查看详细错误' });
  if (await toggle.count()) await toggle.click();
  await settleAndShot(page, '04-syntax-error-1280.png');
});

test('截图 5/8：第三级提示展开 + 变式题状态', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: /需要一点提示/ }).click();
  await page.locator('.hint-card', { hasText: '提示 1' }).getByRole('button', { name: '查看' }).click();
  await page.locator('.hint-card', { hasText: '提示 2' }).getByRole('button', { name: '查看' }).click();
  await page.locator('.hint-card', { hasText: '完整答案' }).getByRole('button', { name: '查看' }).click();
  await expect(page.locator('.variant-badge')).toBeVisible();
  await expect(page.locator('.task-card')).toContainText('我正在认真学 Python！');
  await settleAndShot(page, '05-hint3-variant-1280.png');
});

test('截图 6/8：完成课程状态（🎉 + 下一课按钮）', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await revealAllHints(page);
  await setCode(page, 'print("我正在认真学 Python！")');
  await runCode(page);
  await expectFeedback(page, '🎉 本课完成！');
  await settleAndShot(page, '06-lesson-complete-1280.png');
});

test('截图 7/8：860px 宽度页面（单栏，讲解折叠）', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 860, height: 900 });
  await page.goto('/');
  await expect(page.locator('.task-panel')).toBeVisible();
  await expect(page.locator('.explain-content')).toHaveCount(0); // 窄屏默认折叠讲解
  await settleAndShot(page, '07-viewport-860.png');
});

test('截图 8/8：1440px 宽度页面', async ({ page }) => {
  await preset(page, atStep4);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.task-panel')).toBeVisible();
  await settleAndShot(page, '08-viewport-1440.png');
});

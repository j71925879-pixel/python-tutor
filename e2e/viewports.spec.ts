import { test, expect } from '@playwright/test';
import { freshState, setCode, runCode, goNextStep, expectFeedback } from './helpers';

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

async function preset(page, state) {
  await page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

test.describe('视口适配（860 / 1280 / 1440）', () => {
  for (const viewport of [
    { name: '860px', width: 860, height: 900 },
    { name: '1280px', width: 1280, height: 800 },
    { name: '1440px', width: 1440, height: 900 },
  ]) {
    test(`${viewport.name}：无严重溢出或遮挡，核心操作可达`, async ({ page }) => {
      await freshState(page);
      await preset(page, atStep4);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/');
      // 无水平滚动（页面主体）
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return { sw: doc.scrollWidth, cw: doc.clientWidth };
      });
      expect(overflow.sw).toBeLessThanOrEqual(overflow.cw + 2);
      // 任务面板与练习面板都可见（860 下单栏上下排列）
      await expect(page.locator('.task-panel')).toBeVisible();
      await expect(page.locator('.practice-panel')).toBeVisible();
      // 编辑器可见且可操作
      await expect(page.locator('.cm-content')).toBeVisible();
      // 860 宽度下：任务面板在练习面板上方（边看任务边写代码）
      if (viewport.width <= 860) {
        const taskBox = await page.locator('.task-panel').boundingBox();
        const practiceBox = await page.locator('.practice-panel').boundingBox();
        expect(taskBox!.y).toBeLessThan(practiceBox!.y);
        // 讲解默认折叠，避免把编辑器推太远
        await expect(page.locator('.explain-content')).toHaveCount(0);
      } else {
        // 桌面双栏/三栏：任务与练习并排
        const taskBox = await page.locator('.task-panel').boundingBox();
        const practiceBox = await page.locator('.practice-panel').boundingBox();
        expect(Math.abs(taskBox!.y - practiceBox!.y)).toBeLessThan(40);
      }
      // 运行按钮可见
      await expect(page.getByRole('button', { name: '运行代码' })).toBeVisible();
    });
  }
});

import { test, expect, type Page } from '@playwright/test';
import { freshState, setCode, runCode, goNextStep, expectFeedback, reload, revealAllHints, tabToButton } from './helpers';

/** 预置学习进度（zustand persist 的 localStorage 格式），使每个场景独立可运行 */
async function preset(page: Page, state: Record<string, unknown>) {
  await page.addInitScript((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, state);
}

const s1 = 'lesson-1-step-1';
const s2 = 'lesson-1-step-2';
const s3 = 'lesson-1-step-3';
const s4 = 'lesson-1-step-4';

/** 前三步通过、当前在步骤 4 的预置状态 */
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

test.describe('第一课完整流程（真实浏览器，严格 CSP）', () => {
  test('1. 首次打开页面：标题、三栏、初始代码、空状态、唯一主操作', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    await expect(page).toHaveTitle(/Python 成长工坊/);
    await expect(page.locator('.brand-name')).toHaveText('Python 成长工坊');
    // 三栏
    await expect(page.locator('.sidebar')).toBeVisible();
    await expect(page.locator('.task-panel')).toBeVisible();
    await expect(page.locator('.practice-panel')).toBeVisible();
    // 初始代码与空状态
    await expect(page.locator('.cm-content')).toContainText('print("Hello, World!")');
    await expect(page.locator('.output-empty')).toContainText('还没有运行任何代码');
    // 唯一主操作：只有一个 btn-primary
    await expect(page.locator('button.btn-primary')).toHaveCount(1);
    // 学习路径默认只显示当前章节与相邻课程（第一章两课 + 下一课占位）
    await expect(page.locator('.lesson-list .lesson-row')).toHaveCount(3);
    await expect(page.locator('.drawer')).toHaveCount(0);
  });

  test('2. Pyodide 尚未加载完成时点击运行，最终仍正确出结果', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    // 立即点击（此时环境还在加载）
    await page.getByRole('button', { name: '运行代码' }).click();
    await expectFeedback(page, 'Hello, World!');
    await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
  });

  test('3. 步骤 1 正确运行后可进入步骤 2', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    await runCode(page);
    await expectFeedback(page, 'Hello, World!');
    await goNextStep(page);
    // 步骤胶囊切换到 2
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
    // 编辑器初始代码切换为步骤 2 的内容
    await expect(page.locator('.cm-content')).toContainText('print("Hello, World!")');
  });

  test('4. 步骤 2 未修改代码直接运行 → 不能通过', async ({ page }) => {
    await preset(page, {
      currentLessonId: 'lesson-1',
      currentStepIndex: 1,
      codeByStep: { [s1]: 'print("Hello, World!")\n', [s2]: 'print("Hello, World!")\n' },
      passedSteps: { [s1]: true },
      everValidated: { [s1]: true },
      revealedHints: {},
    });
    await page.goto('/');
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
    await runCode(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
    // 不出现"进入下一步"
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('5. 步骤 2 修改为中文名字 → 通过并进入步骤 3', async ({ page }) => {
    await preset(page, {
      currentLessonId: 'lesson-1',
      currentStepIndex: 1,
      codeByStep: { [s1]: 'print("Hello, World!")\n', [s2]: 'print("Hello, World!")\n' },
      passedSteps: { [s1]: true },
      everValidated: { [s1]: true },
      revealedHints: {},
    });
    await page.goto('/');
    await setCode(page, 'print("你好，小美！")');
    await runCode(page);
    await expectFeedback(page, '你好，小美！');
    await expectFeedback(page, '太棒了！你修改了程序');
    await goNextStep(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 3 / 4');
  });

  test('6. 步骤 3 只改输出、不保留变量结构 → 不能通过', async ({ page }) => {
    await preset(page, {
      currentLessonId: 'lesson-1',
      currentStepIndex: 2,
      codeByStep: {
        [s1]: 'print("Hello, World!")\n',
        [s2]: 'print("你好，小明！")\n',
        [s3]: 'name = "小明"\nprint("你好，" + name + "！")\n',
      },
      passedSteps: { [s1]: true, [s2]: true },
      everValidated: { [s1]: true, [s2]: true },
      revealedHints: {},
    });
    await page.goto('/');
    // 硬编码输出，无变量结构
    await setCode(page, 'print("你好，小美！")');
    await runCode(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('7. 步骤 3 正确修改变量 → 通过并进入步骤 4', async ({ page }) => {
    await preset(page, {
      currentLessonId: 'lesson-1',
      currentStepIndex: 2,
      codeByStep: {
        [s1]: 'print("Hello, World!")\n',
        [s2]: 'print("你好，小明！")\n',
        [s3]: 'name = "小明"\nprint("你好，" + name + "！")\n',
      },
      passedSteps: { [s1]: true, [s2]: true },
      everValidated: { [s1]: true, [s2]: true },
      revealedHints: {},
    });
    await page.goto('/');
    await setCode(page, 'name = "小刚"\nprint("你好，" + name + "！")');
    await runCode(page);
    await expectFeedback(page, '你好，小刚！');
    await expectFeedback(page, '变量就像一个带标签的盒子');
    await goNextStep(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 4 / 4');
  });

  test('8. 步骤 4 错误答案 → 学生语言反馈 + 判定详情含期望/实际', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("我正在学 Python！")');
    await runCode(page);
    // 第一层：通俗说明（不含机器判定语言）
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
    await expectFeedback(page, '输出和要求的文字不完全一致');
    // 判定详情折叠：期望/实际
    await page.getByRole('button', { name: '查看判定详情' }).click();
    await expect(page.locator('.details-list')).toContainText('我正在学习 Python！');
    await expect(page.locator('.details-list')).toContainText('我正在学 Python！');
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('9. 步骤 4 语法错误 → 友好提示 + 错误行号 + 可展开原始错误', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("我正在学习 Python！"\nprint("x")');
    await runCode(page);
    await expectFeedback(page, '代码有语法问题');
    await expect(page.locator('.output-panel')).toContainText('第 1 行附近');
    // 原始错误折叠，默认不显示
    await expect(page.locator('.raw-error-pre')).toHaveCount(0);
    await page.getByRole('button', { name: '查看详细错误' }).click();
    await expect(page.locator('.raw-error-pre')).toBeVisible();
  });

  test('10. 提示逐级解锁', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await page.getByRole('button', { name: /需要一点提示/ }).click();
    // 提示 1 可查看；提示 2 需先看 1；提示 3 需先看 2
    const hint2unlock = page.locator('.hint-card', { hasText: '提示 2' }).getByRole('button');
    const hint3unlock = page.locator('.hint-card', { hasText: '提示 3' }).getByRole('button');
    await expect(hint2unlock).toBeDisabled();
    await expect(hint3unlock).toBeDisabled();
    await page.locator('.hint-card', { hasText: '提示 1' }).getByRole('button', { name: '查看' }).click();
    await expect(page.locator('.hint-card', { hasText: '提示 1' })).toContainText('print(...)');
    await expect(hint2unlock).toBeEnabled();
    await expect(hint3unlock).toBeDisabled();
    await hint2unlock.click();
    await expect(page.locator('.hint-card', { hasText: '提示 2' })).toContainText('一行代码');
    await expect(hint3unlock).toBeEnabled();
  });

  test('11. 查看完整答案 → 任务自动切换为变式题', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await page.getByRole('button', { name: /需要一点提示/ }).click();
    // 直接逐级点开
    await page.locator('.hint-card', { hasText: '提示 1' }).getByRole('button', { name: '查看' }).click();
    await page.locator('.hint-card', { hasText: '提示 2' }).getByRole('button', { name: '查看' }).click();
    // 查看完整答案
    await page.locator('.hint-card', { hasText: '完整答案' }).getByRole('button', { name: '查看' }).click();
    await expect(page.locator('.hint-card', { hasText: '完整答案' })).toContainText('print("我正在学习 Python！")');
    // 任务切换为变式
    await expect(page.locator('.task-card')).toContainText('我正在认真学 Python！');
    await expect(page.locator('.variant-badge')).toBeVisible();
    // 原题答案不再通过
    await setCode(page, 'print("我正在学习 Python！")');
    await runCode(page);
    await expectFeedback(page, '运行成功了，但输出还不符合任务要求');
  });

  test('12. 变式题通过 → 完成课程并出现「下一课」', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 先逐级查看提示（变式题由此激活）
    await revealAllHints(page);
    await expect(page.locator('.variant-badge')).toBeVisible();
    await setCode(page, 'print("我正在认真学 Python！")');
    await runCode(page);
    await expectFeedback(page, '🎉 运行成功！你已经写出了自己的第一段 Python 程序。');
    await expectFeedback(page, '🎉 本课完成！');
    await expect(page.getByRole('button', { name: /下一课：变量与数字/ })).toBeVisible();
    // 侧栏第一课变已完成
    await expect(page.locator('.lesson-row', { hasText: '让 Python 向你问好' })).toContainText('已完成');
  });

  test('13. 刷新页面后：进度与各步代码仍然保留', async ({ page }) => {
    // 手动清空一次（不用 freshState，因为它的 init script 会在每次刷新时清空 localStorage）
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { welcomeDismissed: true }, version: 0 }));
    });
    await reload(page);
    // 完成步骤 1-2，改过代码
    await runCode(page);
    await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
    await goNextStep(page);
    await setCode(page, 'print("你好，小美！")');
    await runCode(page);
    await expectFeedback(page, '太棒了！你修改了程序');
    // 刷新
    await reload(page);
    // 进度保留：仍在步骤 2，且步骤 1 已通过
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
    await expect(page.locator('.step-pill').first()).toContainText('✓');
    // 代码保留
    await expect(page.locator('.cm-content')).toContainText('你好，小美！');
  });

  test('14. 重置只影响当前步骤', async ({ page }) => {
    await preset(page, {
      currentLessonId: 'lesson-1',
      currentStepIndex: 1,
      codeByStep: { [s1]: 'print("改了步骤1")\n', [s2]: 'print("步骤2草稿")\n' },
      passedSteps: {},
      everValidated: { [s1]: true },
      revealedHints: {},
    });
    await page.goto('/');
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
    await page.getByRole('button', { name: '重置' }).click();
    // 当前步骤恢复到初始代码
    await expect(page.locator('.cm-content')).toContainText('print("Hello, World!")');
    // 回步骤 1：代码仍是修改过的（未受影响）
    await page.locator('.step-pill').first().click();
    await expect(page.locator('.cm-content')).toContainText('print("改了步骤1")');
  });

  test('15. 无限循环超时后，再次运行正常代码能够恢复', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    await runCode(page); // 先让环境就绪
    await setCode(page, 'while True:\n    pass');
    await page.getByRole('button', { name: '运行代码' }).click();
    await expectFeedback(page, '程序运行时间过长');
    await expectFeedback(page, '无限循环');
    // 恢复：运行正常代码
    await setCode(page, 'print("Hello, World!")');
    await page.getByRole('button', { name: '运行代码' }).click();
    await expectFeedback(page, 'Hello, World!');
    await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
  });

  test('16. 快速连续点击运行：无竞态、无重复推进', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const btn = page.getByRole('button', { name: '运行代码' });
    // 快速双击
    await btn.click({ clickCount: 2 });
    await expectFeedback(page, 'Hello, World!');
    // 只出现一个成功反馈卡片
    await expect(page.locator('.feedback-success')).toHaveCount(1);
    // 进入下一步只推进一次
    await goNextStep(page);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
    await page.waitForTimeout(300);
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
  });

  test('17. 键盘操作可以完成主要流程', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    // 用 Tab 导航到「运行代码」并回车
    expect(await tabToButton(page, '运行代码')).toBe(true);
    await page.keyboard.press('Enter');
    await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
    // 用 Tab 导航到「进入下一步」并回车
    expect(await tabToButton(page, '进入下一步')).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page.locator('.step-tabs-label')).toContainText('步骤 2 / 4');
  });
});

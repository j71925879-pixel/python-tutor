import { expect, type Page } from '@playwright/test';

/** 每个测试开始前：清空 localStorage，保证场景独立。
 *  用 sessionStorage 标记保证只在首次加载时清空（刷新不清），
 *  并预置 welcomeDismissed，避免欢迎层挡住课程流程测试（欢迎层有专门用例覆盖）。 */
export async function freshState(page: Page) {
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem('pyw-test-booted')) return; // 刷新时不再清空
      sessionStorage.setItem('pyw-test-booted', '1');
      localStorage.clear();
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { welcomeDismissed: true }, version: 0 }));
    } catch {
      /* 忽略 */
    }
  });
}

/** 用键盘把代码写入 CodeMirror 编辑器（真实用户路径） */
export async function setCode(page: Page, code: string) {
  const editor = page.locator('.cm-content').first();
  await editor.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(code);
}

/** 点击「运行代码」并等待运行真正结束（按钮先进入禁用态，再恢复可用，反馈出现） */
export async function runCode(page: Page) {
  await runAndWait(page);
}

/** 点击「运行代码」并等待运行真正结束。
 *  连续运行场景下旧反馈卡片仍存在，不能只等 .feedback；
 *  以「按钮先禁用再恢复可用」+「面板文本变化」双重判定本次运行结束。 */
export async function runAndWait(page: Page) {
  // 限定运行区内的主按钮（项目完成页也会出现 btn-primary，避免歧义）
  const btn = page.locator('.run-actions button.btn-primary');
  const panel = page.locator('.output-panel');
  const before = (await panel.innerText().catch(() => '')).slice(0, 200);
  await page.getByRole('button', { name: '运行代码' }).click();
  // 捕捉运行中状态（若运行太快一闪而过则忽略）
  await expect(btn).toBeDisabled({ timeout: 5000 }).catch(() => {});
  // 等待本次运行结束：按钮恢复可用
  await expect(btn).toBeEnabled({ timeout: 30000 });
  // 面板内容必须确实发生变化（新结果，而非旧反馈残留）
  await expect
    .poll(async () => (await panel.innerText().catch(() => '')).slice(0, 200), {
      timeout: 30000,
      message: '等待新的运行结果出现',
    })
    .not.toBe(before);
  await expect(page.locator('.output-panel .feedback')).toBeVisible({ timeout: 30000 });
}

/** 逐级打开全部三级提示（含完整答案） */
export async function revealAllHints(page: Page) {
  await page.getByRole('button', { name: /需要一点提示/ }).click();
  await page.locator('.hint-card', { hasText: '提示 1' }).getByRole('button', { name: '查看' }).click();
  await page.locator('.hint-card', { hasText: '提示 2' }).getByRole('button', { name: '查看' }).click();
  await page.locator('.hint-card', { hasText: '完整答案' }).getByRole('button', { name: '查看' }).click();
}

/** 用 Tab 键循环导航直到某个按钮获得焦点（真实键盘路径）。
 *  注意：CodeMirror 的 contenteditable 会拦截 Tab（缩进），
 *  若焦点困在编辑器内先 blur 移出再继续 Tab。 */
export async function tabToButton(page: Page, name: string): Promise<boolean> {
  for (let i = 0; i < 60; i++) {
    await page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      if (a && a.isContentEditable) a.blur();
    });
    await page.keyboard.press('Tab');
    const text = await page.evaluate(() => (document.activeElement as HTMLElement | null)?.textContent?.trim() ?? '');
    if (text.includes(name)) return true;
  }
  return false;
}

/** 获取当前反馈文案（成功/错误卡片主文字） */
export async function feedbackText(page: Page): Promise<string> {
  const panel = page.locator('.output-panel');
  return (await panel.innerText()).trim();
}

/** 等待某段文字出现在输出/反馈区 */
export async function expectFeedback(page: Page, text: string) {
  await expect(page.locator('.output-panel')).toContainText(text, { timeout: 30000 });
}

/** 点击「进入下一步」按钮（出现在成功卡片里） */
export async function goNextStep(page: Page) {
  await page.getByRole('button', { name: /进入下一步/ }).click();
}

/** 当前步骤标题（步骤胶囊旁） */
export async function stepTitle(page: Page): Promise<string> {
  return (await page.locator('.explain-toggle').innerText()).trim();
}

/** 重新加载页面 */
export async function reload(page: Page) {
  await page.reload();
  await expect(page.locator('.app')).toBeVisible();
}

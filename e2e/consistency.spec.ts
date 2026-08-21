import { test, expect, type Page } from '@playwright/test';
import { setCode, runAndWait, expectFeedback, reload } from './helpers';

/**
 * 代码—结果一致性回归：
 * 运行结果必须与提交的代码快照绑定；修改代码后旧结果不得冒充"当前代码已通过"。
 */

const L1 = ['lesson-1-step-1', 'lesson-1-step-2', 'lesson-1-step-3', 'lesson-1-step-4'];
const L2 = ['lesson-2-step-1', 'lesson-2-step-2', 'lesson-2-step-3', 'lesson-2-step-4', 'lesson-2-step-5'];

const lesson1Done = {
  passedSteps: Object.fromEntries(L1.map((id) => [id, true])),
  everValidated: Object.fromEntries(L1.map((id) => [id, true])),
};

/** 第二课步骤 5、变式已激活的初始状态（一次性写入，避免 reload 时被预置脚本覆盖） */
async function presetStep5Variant(page: Page) {
  await page.goto('/');
  await page.evaluate((s) => {
    localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
  }, {
    currentLessonId: 'lesson-2',
    currentStepIndex: 4,
    codeByStep: {
      [L2[0]]: 'money = 20\nprint(money)\n',
      [L2[1]]: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
      [L2[2]]: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
      [L2[3]]: 'money = "50"\nleft = money - 20\nprint(left)\n',
      [L2[4]]: '# 在这里写下你的零花钱计算器\n',
    },
    passedSteps: { ...lesson1Done.passedSteps, ...Object.fromEntries(L2.slice(0, 4).map((id) => [id, true])) },
    everValidated: { ...lesson1Done.everValidated, ...Object.fromEntries(L2.slice(0, 4).map((id) => [id, true])) },
    revealedHints: { [L2[4]]: 3 }, // 已看完整答案 → 变式题
  });
  await reload(page);
}

const CORRECT = 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n\nprint(left)';

test.describe('代码—结果一致性', () => {
  test('1-2. 运行正确代码通过后删除 print → 3. 立即显示"代码已修改，请重新运行"', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, CORRECT);
    await runAndWait(page);
    await expectFeedback(page, '37');
    await expectFeedback(page, '你完成了第一个计算器');
    // 通过后删除 print
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n\ntotal = daily * days\nleft = total - book\n');
    await expect(page.locator('.output-panel')).toContainText('请重新运行');
  });

  test('4. 修改后不再显示绿色成功反馈，也不显示旧输出', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, CORRECT);
    await runAndWait(page);
    await expectFeedback(page, '37');
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n');
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    // 旧输出 37 不得继续显示
    const text = await page.locator('.output-panel').innerText();
    expect(text).not.toContain('37');
    expect(text).toContain('请重新运行');
  });

  test('5. 刷新后不会把删除 print 的代码与旧成功结果重新组合', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, CORRECT);
    await runAndWait(page);
    await expectFeedback(page, '37');
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n'); // 删除 print
    await expect(page.locator('.output-panel')).toContainText('请重新运行');
    await reload(page);
    // 刷新后：代码仍是删掉 print 的版本，且不显示旧的 37 成功结果
    await expect(page.locator('.cm-content')).toContainText('daily = 12');
    await expect(page.locator('.cm-content')).not.toContainText('print');
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    const text = await page.locator('.output-panel').innerText();
    expect(text).not.toContain('37');
  });

  test('6. 再运行修改后的错误代码，正确显示失败', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, CORRECT);
    await runAndWait(page);
    await expectFeedback(page, '37');
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n');
    await runAndWait(page);
    // 无 print → 无输出 → 不符合任务（而非沿用旧成功）
    await expect(page.locator('.output-panel')).toContainText('运行成功了，但输出还不符合任务要求');
    await expect(page.locator('.feedback-success')).toHaveCount(0);
  });

  test('7. 恢复正确代码并重新运行，再次显示成功', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, 'daily = 12\ndays = 5\nbook = 23\n');
    await runAndWait(page);
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    await setCode(page, CORRECT);
    await runAndWait(page);
    await expectFeedback(page, '37');
    await expectFeedback(page, '你完成了第一个计算器');
  });

  test('8. 快速修改并运行时，旧 runId 结果不能覆盖新代码状态', async ({ page }) => {
    await presetStep5Variant(page);
    // 运行正确代码（A）
    await setCode(page, CORRECT);
    await page.getByRole('button', { name: '运行代码' }).click();
    // 运行尚未结束时立即改成错误代码（B）
    await setCode(page, 'print(37)');
    await expect(page.locator('button.btn-primary')).toBeEnabled({ timeout: 30000 });
    await expect(page.locator('.output-panel .feedback')).toBeVisible({ timeout: 30000 });
    // 结果不能表现为"当前代码已通过"：当前代码是 print(37)，应显示未验证/失败
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    const text = await page.locator('.output-panel').innerText();
    expect(text).toContain('请重新运行'); // dirty（A 的结果不属于 B）
    // 运行 B → 按 B 判定（硬编码 37 不通过）
    await runAndWait(page);
    await expect(page.locator('.output-panel')).toContainText('运行成功了，但输出还不符合任务要求');
  });

  test('9. 已完成课程中修改代码：历史完成保留，当前代码"尚未验证"', async ({ page }) => {
    // 第一课全部完成（含运行快照）
    await page.goto('/');
    await page.evaluate(() => {
      const s = {
        currentLessonId: 'lesson-1',
        currentStepIndex: 0,
        codeByStep: { 'lesson-1-step-1': 'print("Hello, World!")\n' },
        passedSteps: { 'lesson-1-step-1': true, 'lesson-1-step-2': true, 'lesson-1-step-3': true, 'lesson-1-step-4': true },
        everValidated: { 'lesson-1-step-1': true, 'lesson-1-step-2': true, 'lesson-1-step-3': true, 'lesson-1-step-4': true },
        revealedHints: {},
        runsByStep: {
          'lesson-1-step-1': {
            submittedCode: 'print("Hello, World!")\n',
            submittedCodeHash: 'hash-x',
            runId: 1,
            validatedAt: Date.now(),
            passed: true,
            result: { status: 'success', stdout: 'Hello, World!', stderr: '' },
            outcome: { passed: true },
          },
        },
      };
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { ...s, welcomeDismissed: true }, version: 0 }));
    });
    await reload(page);
    // 侧栏第一课已完成
    await expect(page.locator('.lesson-row', { hasText: '让 Python 向你问好' })).toContainText('已完成');
    // 修改步骤 1 代码
    await setCode(page, 'print("改了")');
    // 历史完成保留：侧栏仍"已完成"、头部进度不变
    await expect(page.locator('.lesson-row', { hasText: '让 Python 向你问好' })).toContainText('已完成');
    // 当前代码"尚未验证"：无绿色成功反馈
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    await expect(page.locator('.output-panel')).toContainText('请重新运行');
  });

  test('10. 完成状态：编辑器完整代码与输出对应（从 CodeMirror 取全文断言）', async ({ page }) => {
    await presetStep5Variant(page);
    await setCode(page, CORRECT);
    // 从 CodeMirror 获取当前完整文本，断言包含产生 37 所需的全部要素
    const text = await page.evaluate(() => {
      const view = (document.querySelector('.cm-content') as HTMLElement)?.innerText ?? '';
      return view;
    });
    for (const token of ['12', '5', '23', '*', '-', 'print']) {
      expect(text, `编辑器应包含「${token}」`).toContain(token);
    }
    const varCount = (text.match(/[a-zA-Z_]+\s*=/g) ?? []).length;
    expect(varCount).toBeGreaterThanOrEqual(4); // 多个数字变量
    // 运行并确认输出 37
    await runAndWait(page);
    await expectFeedback(page, '37');
    await expectFeedback(page, '你完成了第一个计算器');
    // 截图前不再修改代码：编辑器内容与刚才运行的一致（含 print）
    const after = await page.evaluate(() => (document.querySelector('.cm-content') as HTMLElement)?.innerText ?? '');
    expect(after).toContain('print(left)');
    expect(after).toContain('daily = 12');
  });
});

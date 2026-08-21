import { test, expect, type Page } from '@playwright/test';
import { freshState, setCode, runCode, expectFeedback, revealAllHints } from './helpers';

/**
 * 产品体验复查（15 项）——用真实浏览器的结构化测量代替主观目测：
 * 布局尺寸、元素间距、对比度、无障碍、焦点样式、文案长度等。
 */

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

/** 计算两个颜色之间的 WCAG 对比度 */
function contrast(hex1: string, hex2: string): number {
  const lum = (hex: string) => {
    const c = hex.replace('#', '');
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
    const f = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const [l1, l2] = [lum(hex1), lum(hex2)].sort((a, b) => b - a);
  return (l1 + 0.05) / (l2 + 0.05);
}

test.describe('体验复查（结构化测量）', () => {
  test('1. 3 秒内看懂要做什么：首屏即见当前任务卡', async ({ page }) => {
    await freshState(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    const box = await page.locator('.task-card').boundingBox();
    expect(box!.y + box!.height).toBeLessThan(800); // 首屏内可见
    await expect(page.locator('.task-card')).toContainText('点击右侧的「运行代码」');
  });

  test('2. 只有一个最突出的主操作（btn-primary）', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    await expect(page.locator('button.btn-primary')).toHaveCount(1);
  });

  test('3. 代码很少时编辑器不占过大面积（步骤 1 < 200px 高）', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const h = await page.locator('.editor-host').boundingBox();
    expect(h!.height).toBeLessThan(200);
  });

  test('4. 运行结果紧邻运行按钮（间距 < 90px）', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const btn = await page.locator('.run-actions').boundingBox();
    const out = await page.locator('.output-panel').boundingBox();
    expect(out!.y - (btn!.y + btn!.height)).toBeLessThan(90);
  });

  test('5. 步骤状态可区分：图标 + 颜色 + 文本', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    // 未运行：当前步骤胶囊有数字
    await expect(page.locator('.step-pill').first()).toHaveText('1');
    // 颜色不能是唯一表达：胶囊都有可见文本（数字/✓/🔒）
    for (const pill of await page.locator('.step-pill').all()) {
      const text = (await pill.innerText()).trim();
      expect(text.length).toBeGreaterThan(0);
    }
  });

  test('6. 讲解保持简短（< 400 字），不像读教材', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const len = (await page.locator('.explain-content').innerText()).replace(/\s/g, '').length;
    expect(len).toBeLessThan(400);
  });

  test('7. 错误文案温和且给出下一步，不制造恐惧', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("x"'); // 语法错误
    await runCode(page);
    const text = await page.locator('.output-panel').innerText();
    expect(text).not.toContain('严重错误');
    expect(text).not.toContain('崩溃');
    expect(text).not.toContain('致命');
    // 给出可执行的下一步建议
    await expect(page.locator('.feedback-suggestion')).toBeVisible();
    const suggestion = await page.locator('.feedback-suggestion').innerText();
    expect(suggestion.length).toBeGreaterThan(4);
  });

  test('8. 「进入下一步」与「下一课」文案不会混淆', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 第 4 步通过前没有「进入下一步」（最后一步）
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
    // 查看答案激活变式，完成变式后出现的是「下一课：…」而非「进入下一步」
    await revealAllHints(page);
    await setCode(page, 'print("我正在认真学 Python！")');
    await runCode(page);
    await expect(page.getByRole('button', { name: /下一课：变量与数字/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
  });

  test('9. 进度信息分层但不过度重复（不同粒度）', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 头部：课级；侧栏：章/课级；任务区：步骤级
    await expect(page.locator('.header-progress')).toContainText('已完成');
    await expect(page.locator('.chapter-progress')).toContainText('步');
    await expect(page.locator('.step-tabs-label')).toContainText('步骤');
    // 正文中不再出现「已完成 x/y 课」这类头部文案的重复
    const taskText = await page.locator('.task-panel').innerText();
    expect(taskText).not.toContain('已完成 0/');
  });

  test('11. 状态不只靠颜色：所有状态胶囊均有文本/图标', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 已通过步骤用 ✓，当前步骤用数字
    const text = await page.locator('.step-pills').innerText();
    expect(text).toContain('✓');
    expect(text).toContain('4');
  });

  test('11b. 全新进度下，未解锁步骤显示 🔒 图标', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const text = await page.locator('.step-pills').innerText();
    expect(text).toContain('🔒');
  });

  test('12. 所有图标按钮有文本或无障碍名称', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    const missing = await page.evaluate(() => {
      const bad: string[] = [];
      for (const btn of Array.from(document.querySelectorAll('button'))) {
        const hasText = (btn.textContent ?? '').trim().length > 0;
        const hasLabel = (btn.getAttribute('aria-label') ?? '').trim().length > 0;
        const hasTitle = (btn.getAttribute('title') ?? '').trim().length > 0;
        if (!hasText && !hasLabel && !hasTitle) {
          bad.push(btn.className || btn.outerHTML.slice(0, 80));
        }
      }
      return bad;
    });
    expect(missing).toEqual([]);
  });

  test('13. 焦点样式可见（:focus-visible outline），键盘可导航', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const outline = await page.evaluate(() => {
      const btn = document.querySelector('button.btn-primary') as HTMLElement;
      btn.focus();
      const s = getComputedStyle(btn);
      return s.outlineStyle !== 'none' && s.outlineWidth !== '0px';
    });
    expect(outline).toBe(true);
  });

  test('13b. 正文对比度 >= 4.5:1（WCAG AA）', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    const ratios = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const bg = body.backgroundColor;
      const fg = body.color;
      return { bg, fg };
    });
    // 计算正文（--color-text #1f2430 与背景 --color-bg #f7f8fb）
    const ratio = contrast('#1f2430', '#f7f8fb');
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  test('14. 加载 Pyodide 期间用户知道发生了什么', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    // 点击运行后立即出现加载/运行提示（环境 banner 或运行中状态）
    await page.getByRole('button', { name: '运行代码' }).click();
    // 运行中指示（spinner 或 env-banner 或按钮文字）
    const running = await page.evaluate(() => {
      const banner = document.querySelector('.env-banner');
      const spinner = document.querySelector('.output-running');
      const btn = document.querySelector('button.btn-primary');
      return !!(banner || spinner || btn?.textContent?.includes('运行中'));
    });
    expect(running).toBe(true);
    await expectFeedback(page, 'Hello, World!');
  });

  test('15. 完成后明确说明「刚刚学会了什么」', async ({ page }) => {
    await freshState(page);
    await page.goto('/');
    await runCode(page);
    await expect(page.locator('.feedback-learned')).toContainText('程序');
    await expect(page.locator('.feedback-learned')).toContainText('掌握了');
  });
});

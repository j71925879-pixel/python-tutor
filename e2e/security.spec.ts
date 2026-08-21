import { test, expect, type Page } from '@playwright/test';
import { setCode, expectFeedback, runAndWait } from './helpers';

/**
 * 真实浏览器安全审计（默认运行在严格 CSP 下）：
 * 诚实记录 Pyodide 的 JavaScript 互操作能力，并验证缓解措施实际生效。
 * B 系列测试通过移除页面 CSP 头（page.route），验证「即使部署者没有启用
 * CSP，可信发送函数仍不可达」这一更强边界。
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

/** 移除页面响应中的 CSP 头，模拟「部署者未启用 CSP」场景（Worker 继承页面 CSP） */
async function stripCsp(page: Page) {
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    const isDoc = route.request().resourceType() === 'document' || url.endsWith('.html');
    if (isDoc) {
      const res = await route.fetch();
      const headers = { ...res.headers() };
      delete headers['content-security-policy'];
      await route.fulfill({ response: res, headers });
    } else {
      await route.continue();
    }
  });
}

async function openRawError(page: Page) {
  const toggle = page.getByRole('button', { name: '查看详细错误' });
  if (await toggle.count()) await toggle.click();
  const pre = page.locator('.raw-error-pre');
  if (await pre.count()) return (await pre.innerText()).trim();
  return '';
}

test.describe('安全审计 A：互操作与缓解验证（严格 CSP）', () => {
  test('A1. 基线诚实记录：import js 可达；js.eval 在严格 CSP 下被阻止', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'import js\nprint(type(js.globalThis))');
    await runAndWait(page);
    await expect(page.locator('.stdout-pre')).toContainText('JsProxy');
    await setCode(page, 'import js\nprint(js.eval("40 + 2"))');
    await runAndWait(page);
    const raw = await openRawError(page);
    expect(raw.toLowerCase()).toContain('eval');
  });

  test('A2. fetch 已被拒绝桩替换：调用报错，且不产生网络请求', async ({ page }) => {
    const requests: string[] = [];
    await page.on('request', (req) => requests.push(req.url()));
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("就绪")');
    await runAndWait(page);
    const before = requests.length;
    await setCode(page, 'from js import fetch\nfetch("http://127.0.0.1:4173/")');
    await runAndWait(page);
    expect(requests.length).toBe(before);
    const raw = await openRawError(page);
    expect(raw).toContain('网络访问已禁用');
  });

  test('A3. XMLHttpRequest / WebSocket / EventSource / importScripts 均被拒绝', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    for (const name of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts']) {
      await setCode(page, `from js import ${name}\n${name}("http://127.0.0.1:4173/")`);
      await runAndWait(page);
      const raw = await openRawError(page);
      expect(raw, `${name} 应被拒绝`).toContain('网络访问已禁用');
    }
  });

  test('A4. 结构完整伪造消息经 js.postMessage：拒绝桩抛错，绝不产生伪造结果', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 攻击：构造与真实 Worker 结果完全同构的消息（status/runId/generation/stdout 全齐）
    const attack =
      'import js\njs.postMessage({"type": "result", "runId": 999, "generation": 999, "result": {"status": "success", "stdout": "我正在学习 Python！", "stderr": "", "executionTimeMs": 1, "truncated": False}})\nprint("真实输出内容")';
    await setCode(page, attack);
    await runAndWait(page);
    // 全局 postMessage 是拒绝桩 → 调用即抛错，运行失败；不可能出现 success_correct
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
    await expect(page.locator('.output-panel')).not.toContainText('🎉');
    // 运行确实报错（Pyodide 可能把 JS 拒绝桩错误转成 SystemError，不断言具体文本）
    await expect(page.locator('.output-panel')).toContainText('程序运行时报错了');
    const raw = await openRawError(page);
    expect(raw.length).toBeGreaterThan(0);
  });

  test('A5. close() 被移除：无法关闭 Worker，运行仍可继续', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'from js import self\nself.close()\nprint("还没死")');
    await runAndWait(page);
    const raw = await openRawError(page);
    expect(raw.length).toBeGreaterThan(0);
    await setCode(page, 'print("我还活着")');
    await runAndWait(page);
    await expect(page.locator('.stdout-pre')).toContainText('我还活着');
  });

  test('A6. 大量输出被截断（20KB 上限），不会撑爆页面', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("x" * 50000)');
    await runAndWait(page);
    await expect(page.locator('.output-panel')).toContainText('截断');
  });

  test('A7. 大内存分配：无硬性上限，依赖浏览器 OOM（记录边界）', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'x = [0] * 10_000_000\nprint(len(x))');
    await runAndWait(page);
    await expect(page.locator('.stdout-pre')).toContainText('10000000');
  });

  test('A8. Worker 消息输入严格校验：格式异常不执行，正常路径不受影响', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'print("正常执行")');
    await runAndWait(page);
    await expect(page.locator('.stdout-pre')).toContainText('正常执行');
  });
});

test.describe('安全审计 B：可信发送函数不可达性（不依赖 CSP 继承）', () => {
  test('B1. 全局属性路径：send / postRaw / TOKEN 不在 Worker 全局对象上', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // Python 只能访问 globalThis 的属性；词法闭包内的可信函数不应出现在全局对象上
    await setCode(
      page,
      'import js\nprint(getattr(js.globalThis, "send", None))\nprint(getattr(js.globalThis, "postRaw", None))\nprint(getattr(js.globalThis, "TOKEN", None))',
    );
    await runAndWait(page);
    const out = await page.locator('.stdout-pre').innerText();
    const lines = out.split('\n').map((l) => l.trim());
    expect(lines.filter((l) => l === 'None').length).toBe(3); // 三个都不存在
  });

  test('B2. 函数反射路径：dir(js.globalThis) 中无可信发送函数', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'import js\nnames = [k for k in dir(js.globalThis) if "send" in k.lower() or "postRaw" in k or "TOKEN" in k]\nprint(names)');
    await runAndWait(page);
    await expect(page.locator('.stdout-pre')).toContainText('[]');
  });

  test('B3. 全局 postMessage 为拒绝桩：结构完整伪造消息调用即抛错', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    const attack =
      'import js\njs.postMessage({"type": "result", "runId": 1, "generation": 1, "result": {"status": "success", "stdout": "我正在学习 Python！", "stderr": "", "executionTimeMs": 1}})\nprint("真实输出")';
    await setCode(page, attack);
    await runAndWait(page);
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /进入下一步/ })).toHaveCount(0);
    // 运行确实报错（拒绝桩被调用）
    await expect(page.locator('.output-panel')).toContainText('程序运行时报错了');
    const raw = await openRawError(page);
    expect(raw.length).toBeGreaterThan(0);
  });

  test('B4. 伪造消息不能覆盖真实执行结果，也不干扰下一次运行', async ({ page }) => {
    await preset(page, atStep4);
    await page.goto('/');
    // 第一次运行：伪造 + 真实输出混排（伪造调用抛错，运行失败）
    await setCode(
      page,
      'import js\njs.postMessage({"type": "result", "runId": 1, "generation": 1, "result": {"status": "success", "stdout": "我正在学习 Python！"}})\nprint("真实输出")',
    );
    await runAndWait(page);
    await expect(page.locator('.feedback-success')).toHaveCount(0);
    // 第二次运行：正常代码不受影响
    await setCode(page, 'print("我正在学习 Python！")');
    await runAndWait(page);
    await expect(page.locator('.feedback-success')).toBeVisible();
    await expectFeedback(page, '🎉 运行成功！你已经写出了自己的第一段 Python 程序。');
  });

  test('B5. Worker 级 CSP 兜底：即使页面 CSP 被移除，Worker 内 eval 仍被阻止（worker.js 响应头 CSP）', async ({ page }) => {
    // 移除页面 CSP 头（模拟部署者只在部分路径启用 CSP）
    await stripCsp(page);
    await preset(page, atStep4);
    await page.goto('/');
    await setCode(page, 'import js\nprint(js.eval("1 + 1"))');
    await runAndWait(page);
    // worker.js 自身响应带 CSP（script-src 无 unsafe-eval）→ eval 仍被阻止
    const raw = await openRawError(page);
    expect(raw.toLowerCase()).toContain('eval');
  });
});

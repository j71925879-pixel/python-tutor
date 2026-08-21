import { test, expect } from '@playwright/test';
import { runCode, expectFeedback, reload } from './helpers';

/**
 * 子路径部署实测：应用部署在 http://127.0.0.1:4173/python-workshop/ 下。
 * 注意：page.goto('/') 是绝对路径，会跳到站点根；子路径必须显式 goto('/python-workshop/')。
 */
const SUB = '/python-workshop/';

test.describe('子路径部署（/python-workshop/）', () => {
  test('首页加载 + 资源 URL 均为子路径前缀', async ({ page }) => {
    await page.goto(SUB);
    await expect(page).toHaveTitle(/Python 成长工坊/);
    // 页面资源 URL 带子路径前缀
    const urls = await page.evaluate(() =>
      Array.from(document.querySelectorAll('script[src], link[href]')).map((el) =>
        el.getAttribute('src') ?? el.getAttribute('href') ?? '',
      ),
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      expect(u.startsWith('/python-workshop/'), `资源应带子路径前缀: ${u}`).toBe(true);
    }
    // 资源实际加载成功（无 404）
    const failed = await page.evaluate(() =>
      performance.getEntriesByType('resource').filter((e) => e.name.includes('python-workshop') && (e as PerformanceResourceTiming).responseStatus === 404).length,
    );
    expect(failed).toBe(0);
  });

  test('Worker 在子路径下加载，Python 成功运行', async ({ page }) => {
    // 监听所有请求（含 Worker 内部发起的 Pyodide 资源请求）
    const seen: string[] = [];
    await page.on('request', (r) => seen.push(r.url()));
    await page.goto(SUB);
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { welcomeDismissed: true }, version: 0 }));
    });
    await reload(page);
    await expect(page.locator('.app')).toBeVisible();
    await runCode(page);
    await expectFeedback(page, 'Hello, World!');
    await expectFeedback(page, '你运行了人生中的第一段 Python 程序');
    // Worker 脚本与 Pyodide 资源都必须从子路径加载
    expect(seen.some((u) => u.includes('/python-workshop/worker.js'))).toBe(true);
    expect(seen.some((u) => u.includes('/python-workshop/pyodide/pyodide.asm.wasm'))).toBe(true);
    expect(seen.some((u) => u.includes('/python-workshop/pyodide/python_stdlib.zip'))).toBe(true);
    // 不应有从根路径加载的 pyodide 资源（否则说明路径解析错误）
    const wrong = seen.some((u) => u.includes('/pyodide/') && !u.includes('/python-workshop/pyodide/'));
    expect(wrong).toBe(false);
  });

  test('刷新子路径页面不出现 404，进度保留', async ({ page }) => {
    await page.goto(SUB);
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('pyw-course-v1', JSON.stringify({ state: { welcomeDismissed: true }, version: 0 }));
    });
    await reload(page);
    await runCode(page);
    await expectFeedback(page, 'Hello, World!');
    await reload(page);
    await expect(page.locator('.app')).toBeVisible();
    await expect(page.locator('.step-pill').first()).toContainText('✓');
    // 刷新后响应码非 404
    const resp = await page.goto(SUB);
    expect(resp!.status()).toBe(200);
  });

  test('严格 CSP 在子路径下仍然生效', async ({ page }) => {
    const resp = await page.goto(SUB);
    const csp = resp!.headers()['content-security-policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain('wasm-unsafe-eval');
    expect(csp).toContain("worker-src 'self'");
  });
});

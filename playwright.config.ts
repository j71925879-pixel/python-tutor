import { defineConfig } from '@playwright/test';

/**
 * E2E 配置：
 * - 被测对象是「最终构建产物」（npm run build 后由 scripts/serve.mjs 提供），
 *   并在严格 CSP 下运行（CSP=1），验证 CSP 开启后 Pyodide 仍可正常启动与执行。
 * - 每个测试使用独立 context + 清空 localStorage，互不共享状态。
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    // 使用系统 Edge（Chromium 内核）：playwright 官方 channel，免下载浏览器
    channel: 'msedge',
    viewport: { width: 1280, height: 800 },
    locale: 'zh-CN',
    actionTimeout: 15000,
  },
  webServer: {
    // 构建根路径产物 + 子路径产物（base=/python-workshop/），
    // 以双模式 + 严格 CSP 提供：根路径 / 与子路径 /python-workshop/ 均可访问
    command:
      'npm run build && npm run build:subpath && set DUAL=1&& set SUBDIR=/python-workshop&& set SUBDIST=dist-subpath&& set CSP=1&& node scripts/serve.mjs 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 180000,
  },
});

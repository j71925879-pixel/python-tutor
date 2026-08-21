// 临时调试 3：带 CSP 页面下，Worker 内的 js.eval 是否被 CSP 阻止？
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const atStep4 = {
  currentLessonId: 'lesson-1',
  currentStepIndex: 3,
  codeByStep: {
    'lesson-1-step-1': 'print("Hello, World!")\n',
    'lesson-1-step-2': 'print("你好，小明！")\n',
    'lesson-1-step-3': 'name = "小红"\nprint("你好，" + name + "！")\n',
    'lesson-1-step-4': '# 在这里写下你的程序\n',
  },
  passedSteps: { 'lesson-1-step-1': true, 'lesson-1-step-2': true, 'lesson-1-step-3': true },
  everValidated: { 'lesson-1-step-1': true, 'lesson-1-step-2': true, 'lesson-1-step-3': true },
  revealedHints: {},
};
await page.addInitScript((s) => {
  localStorage.setItem('pyw-course-v1', JSON.stringify({ state: s, version: 0 }));
}, atStep4);

const resp = await page.goto('http://127.0.0.1:4198/');
console.log('页面 CSP 头:', resp.headers()['content-security-policy'] ?? '(无)');

// 在 Worker 内检查其 CSP：通过 eval 试探 + 读取 worker 的 CSP 相关行为
async function setCode(code) {
  await page.locator('.cm-content').first().click();
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(code);
}
async function runAndWait() {
  await page.getByRole('button', { name: '运行代码' }).click();
  await page.waitForSelector('.output-panel .feedback', { timeout: 30000 });
}
async function probe(label, code) {
  await setCode(code);
  await runAndWait();
  const stdout = await page.locator('.stdout-pre').innerText().catch(() => '');
  console.log(`\n===== ${label} =====`);
  console.log('stdout:', JSON.stringify(stdout.slice(0, 100)));
  const toggle = page.getByRole('button', { name: '查看详细错误' });
  if (await toggle.count()) {
    await toggle.click();
    const raw = (await page.locator('.raw-error-pre').innerText()).replace(/\n/g, ' | ').slice(0, 400);
    console.log('rawError:', raw);
  }
}

await probe('eval 1+1 (CSP 页面)', 'import js\nprint(js.eval("1 + 1"))');
await probe('eval import 本地端口9', 'import js\njs.eval("import(\'http://127.0.0.1:9/nonexistent.js\')")');

// 直接读 worker 的 CSP：通过 self 的属性或创建测试 worker
const workerCsp = await page.evaluate(async () => {
  return new Promise((resolve) => {
    try {
      const w = new Worker('/worker.js');
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      w.onmessage = (e) => {
        if (e.data?.type === 'ready') {
          // worker 就绪说明加载成功；CSP 若阻止 worker 会触发 onerror
          finish('worker-loaded');
        }
      };
      w.onerror = (e) => finish('worker-error: ' + e.message);
      setTimeout(() => finish('timeout'), 3000);
    } catch (e) {
      resolve('exception: ' + e.message);
    }
  });
});
console.log('\n额外 worker 探测:', workerCsp);

await browser.close();
console.log('\n调试完成');

/**
 * 生成验收联系表：把指定截图目录下的图片按 2 列排列，
 * 每张保留完整页面并在下方标注文件名。
 *
 * 用法：
 *   node scripts/make-contact-sheet.mjs                     → 第一课（artifacts/screenshots → deliverables/screenshots-contact-sheet.png）
 *   node scripts/make-contact-sheet.mjs lesson2             → 第二课（artifacts/screenshots/lesson2 → deliverables/screenshots-contact-sheet-lesson2.png）
 *
 * 修复要点（避免"形式成功、内容失败"）：
 * - 图片以 base64 data URL 内嵌（setContent 页面为 about:blank 源，file:// 会被浏览器阻止加载）；
 * - 截图前等待每张图片 complete && naturalWidth > 0，任一失败即非零退出；
 * - 截图后再次校验输出文件非空（自动验证）。
 * 不修改、不压缩原始截图。
 */
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const sub = process.argv[2] ?? '';
const shotsDir = sub ? join(root, 'artifacts', 'screenshots', sub) : join(root, 'artifacts', 'screenshots');
const outFile = sub
  ? join(root, 'deliverables', `screenshots-contact-sheet-${sub}.png`)
  : join(root, 'deliverables', 'screenshots-contact-sheet.png');

const files = readdirSync(shotsDir)
  .filter((f) => /\.png$/i.test(f))
  .sort();

if (files.length === 0) {
  console.error(`[contact-sheet] 目录中没有截图: ${shotsDir}`);
  process.exit(1);
}

const COLS = 2;
const CELL_W = 640;
const CELL_H = Math.round((CELL_W * 800) / 1280); // 保持 1280x800 比例（object-fit: contain 兼容 860 宽截图）
const LABEL_H = 34;
const GAP = 18;
const PAD = 24;
const ROWS = Math.ceil(files.length / COLS);
const PAGE_W = PAD * 2 + COLS * CELL_W + (COLS - 1) * GAP;
const PAGE_H = PAD * 2 + ROWS * (CELL_H + LABEL_H) + (ROWS - 1) * GAP;

/** 读取图片并转为 base64 data URL */
function toDataUrl(file) {
  const b64 = readFileSync(join(shotsDir, file)).toString('base64');
  return `data:image/png;base64,${b64}`;
}

const cells = files.map((f) => ({ file: f, src: toDataUrl(f) }));

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: ${PAGE_W}px; height: ${PAGE_H}px; background: #fff; font-family: "Microsoft YaHei", sans-serif; }
  .grid { display: grid; grid-template-columns: repeat(${COLS}, ${CELL_W}px); gap: ${GAP}px; padding: ${PAD}px; }
  .cell { text-align: center; }
  img { width: ${CELL_W}px; height: ${CELL_H}px; object-fit: contain; border: 1px solid #e3e7f0; background: #f7f8fb; display: block; }
  .label { font-size: 14px; color: #1f2430; margin-top: 8px; font-family: Consolas, monospace; }
</style></head><body>
  <div class="grid">
    ${cells.map((c) => `<div class="cell"><img src="${c.src}" alt="${c.file}"/><div class="label">${c.file}</div></div>`).join('')}
  </div>
</body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
let exitCode = 0;
try {
  const page = await browser.newPage({ viewport: { width: PAGE_W, height: PAGE_H } });
  await page.setContent(html, { waitUntil: 'load' });
  // 等待所有图片真正解码成功（complete && naturalWidth > 0），失败即退出非零
  const result = await page
    .waitForFunction(
      () => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return {
          total: imgs.length,
          ok: imgs.filter((img) => img.complete && img.naturalWidth > 0).length,
          broken: imgs.filter((img) => img.complete && img.naturalWidth === 0).length,
          pending: imgs.filter((img) => !img.complete).length,
        };
      },
      { timeout: 20000 },
    )
    .then((h) => h.jsonValue())
    .catch((e) => ({ error: String(e) }));

  if (result.error) {
    console.error(`[contact-sheet] 等待图片加载失败: ${result.error}`);
    exitCode = 1;
  } else if (result.total !== files.length || result.ok !== files.length || result.broken > 0 || result.pending > 0) {
    console.error(
      `[contact-sheet] 图片加载验证失败: total=${result.total} ok=${result.ok} broken=${result.broken} pending=${result.pending}`,
    );
    exitCode = 1;
  } else {
    await page.waitForTimeout(300);
    mkdirSync(join(root, 'deliverables'), { recursive: true });
    await page.screenshot({ path: outFile });
    const size = statSync(outFile).size;
    if (size < 10000) {
      console.error(`[contact-sheet] 输出文件异常偏小: ${size} 字节`);
      exitCode = 1;
    } else {
      console.log(
        `[contact-sheet] 成功：${result.ok}/${result.total} 张图全部解码成功，已生成 ${outFile}（${Math.round(size / 1024)} KB）`,
      );
    }
  }
} finally {
  await browser.close();
}
process.exit(exitCode);

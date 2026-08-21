# 🐍 Python 成长工坊

面向中文零基础用户的交互式 Python 学习环境：**边学、边写、边运行、边纠错、边完成作品**。

> 🎮 **在线试玩**：https://j71925879-pixel.github.io/python-tutor/ （GitHub Pages 自动部署，无需安装 Python；首次加载需下载约 13MB 的 Python 运行时，请稍等）

当前包含八课完整学习闭环（Demo 终点，可连续学习）：

- **第 1 课「让 Python 向你问好」**：观察 → 修改 → 变量 → 独立挑战
- **第 2 课「变量与数字：制作零花钱计算器」**：数字变量 → 计算 → 分步求解 → 独立项目
- **第 3 课「输入与转换：制作年龄预测器」**：input() → f-string → int() → 独立项目
- **第 4 课「条件判断：制作购票小助手」**：比较 → if/else → 缩进 → elif → 三用例验证
- **第 5 课「列表：制作购物清单」**：列表 → 索引 → len() → append() → 独立项目
- **第 6 课「循环：自动处理购物清单」**：for → range() → 累加 → 独立项目
- **第 7 课「函数：制作结账计算器」**：def → 参数 → return → 独立项目（双测试 + 满减变式）
- **第 8 课「综合项目：制作购物预算助手」**：5 个里程碑，综合前七课能力，三场景验证 + 变式

**完成状态单一事实来源**：只有 `isLessonCompleted`（所有步骤曾通过）为真时才显示"本课完成"；总进度、侧栏"已完成"、下一课解锁全部使用同一选择器；最后一步通过但课程未完成时只显示"本步骤完成"。

**学习总结页**（顶栏"学习总结"按钮或项目完成页入口）：三项指标 **已完成课程 / 基础课程（排除综合项目）/ 综合项目**（均从课程数据推导，不硬编码）、各章节完成、能力地图（8 项能力）、"回到课程复习"、本地保存说明。课程进度按 **8 门可完成课程**计算。

**欢迎层与试玩记录**：首次进入显示欢迎介绍（新用户突出「开始第一课」，可弱化选择「我已经学过，继续上次进度」；已有进度则显示「继续学习：<上次课程>」），关闭后不再自动弹出，可在学习总结中「重新查看欢迎介绍」。学习总结底部提供：

- **导出试玩记录**：手动导出 JSON（`python-workshop-trial.json`），仅含课程完成状态、尝试次数、最高提示等级、是否经历错误、每课耗时、项目场景通过情况等**非敏感统计**；**不含**姓名、代码文本、程序输入值、错误堆栈与设备标识，不上传任何服务器；
- **重新开始学习**：二次确认（明确提示不可撤销）后，**只清除本产品自己的 localStorage 数据**（不使用 `localStorage.clear()`），不影响同源其他数据，随后回到全新欢迎状态。

全程标注「Demo 版 · 学习记录仅保存在当前浏览器」，无注册/登录/积分体系。

## 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 构建 | Vite 6 + TypeScript 5 | 纯静态产物，可托管到任意静态站点（含子路径，见下文） |
| UI | React 18 + 手写 CSS（设计令牌） | 三栏布局，无 UI 框架依赖 |
| 编辑器 | CodeMirror 6（Python 语言支持） | 行号、初学者字号、按步初始代码 |
| 状态 | Zustand（localStorage 持久化） | 步骤门控、每步代码保存、完成判定 |
| Python 执行 | **Pyodide（CPython → WebAssembly）** | 在浏览器 Web Worker 内运行，无服务器执行 |
| 测试 | Vitest（单元/运行时）+ Playwright（真实浏览器 E2E + 截图） | 见「测试」 |

## 快速开始

```bash
npm install                 # 安装依赖
npm run dev                 # 开发服务器（自动拷贝 Pyodide 资源到 public/pyodide/）
npm run build               # 类型检查 + 生产构建（产物在 dist/）
npm run serve               # 用纯 Node 静态服务器预览 dist/（默认 4173 端口）
npm run serve:csp           # 同上，但启用严格 CSP（见 scripts/serve.mjs 与下文）
```

> `npm run dev` / `npm run build` 前会自动执行 `copy:pyodide`，把 `node_modules/pyodide` 的运行时文件复制到 `public/pyodide/`，使应用可完全离线运行。

### 子路径部署

应用默认部署在站点根路径。若部署到子路径（如 `https://example.com/python-up/`）：

1. 构建时指定 base：`npx vite build --base=/python-up/`（或改 `vite.config.ts` 的 `base`）；
2. Worker 路径（`import.meta.env.BASE_URL + 'worker.js'`）与 Worker 内的 `pyodide/` 资源均使用相对 Worker 自身 URL 的路径，会自动跟随 base；
3. 纯静态站点无需服务端路由（单页应用无路由跳转，深层路径不存在 404 问题）。

## 安全边界（真实情况，不夸大）

**威胁模型**：本产品是「教学沙箱」，不是强安全边界。用户代码运行在浏览器的 Web Worker 中，**不经过任何服务器进程**；Worker 与页面共享同一源，页面本身不含密钥/身份/敏感数据。教学环境内的恶意代码可能造成：Worker 内任意 JS 计算、大内存分配（受浏览器 OOM 保护）、长达数秒的同步计算（有超时终止）。**不得**将本应用托管在含敏感数据的同源路径下。

**实际审计结论（有真实浏览器攻击测试支持，见 `e2e/security.spec.ts`、`e2e/security-network.spec.ts`）**：

| 能力 | 状态 |
| --- | --- |
| `import js` / `import pyodide_js` | ✅ 可达（Pyodide 设计如此，E2E 诚实记录） |
| `js.eval(...)` 执行任意 JS | ⚠️ 可触达，但在 CSP 下被浏览器阻止（`script-src` 未含 `'unsafe-eval'` → EvalError）。**实测（Chrome/Edge）：dedicated worker 不继承页面 CSP，其 CSP 取决于 worker 脚本自身响应头**——因此 `serve.mjs` 对 HTML 与 `worker.js` 都附加 CSP，保证 Worker 内 eval 始终被阻止（E2E B5 验证：即使页面 CSP 被移除，Worker 内 eval 仍报 EvalError） |
| `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `importScripts` | ❌ 已替换为拒绝桩（抛「网络访问已禁用」），E2E 验证调用报错且**无网络请求发出** |
| 伪造 `postMessage` 结果 | ❌ 已拦截（三层防御）：① 用户可达的全局 `postMessage` 是**拒绝桩**（调用即抛错，绝不附加认证信息）；② 可信发送函数 `postRaw`/`send` 保存在 **IIFE 词法闭包**内，不在全局对象上、不在全局词法环境记录中——Python（仅能访问 `globalThis` 属性）与全局 `eval` 均不可达（E2E B1/B2 验证 `send`/`postRaw`/`TOKEN` 均为 None/undefined）；③ 主线程校验**消息结构 + runId + Worker 世代**，结构完全合法但 runId/世代不匹配的伪造消息一律丢弃（单测覆盖） |
| `self.close()` 关闭 Worker | ❌ 已移除（undefined），E2E 验证 Worker 存活 |
| 大量输出 | 部分受限：stdout/stderr 按 20KB 截断并标记 |
| 大内存分配 | 无硬性上限，依赖浏览器 OOM（已记录边界） |
| 长时间同步计算 / 无限循环 | 主线程 4 秒超时直接 terminate Worker，下次运行自动重建 |
| 动态 `import()` 远程脚本 | ⚠️ 只能经 `js.eval` 触发；CSP 下 eval 被阻止 → 不可达（E2E N5/N7 验证外部请求为零）。若部署者移除 CSP 且不限制 `script-src`，该路径可能发起请求（CORS 阻止读取响应）——CSP 是强制的 |

**部署要求**：

- 推荐启用严格 CSP，且**必须同时加在 HTML 与 `worker.js` 响应上**（实测 Chrome/Edge 中 dedicated worker 不继承页面 CSP，其 CSP 取决于 worker 脚本自身响应头）：
  `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'`
  （`'wasm-unsafe-eval'` 是 WebAssembly 必需；`style-src 'unsafe-inline'` 是 CodeMirror 必需；`connect-src 'self'` 限制任何网络请求只能同源。E2E 全套跑在 CSP=1 下已验证，B5 验证 worker 级 CSP 兜底。）
- 不要把本应用托管在包含敏感数据/密钥的同源路径下。
- 用户代码不得接触任何密钥、身份信息或敏感数据——本产品不含此类数据。

## 测试

```bash
npm test                 # Vitest：单元测试 + Node 环境真实 Pyodide 运行时测试
npm run test:e2e         # Playwright：真实浏览器 E2E（自动构建 + 严格 CSP 下运行）
```

### 测试分层（命名准确，不夸大）

| 层 | 环境 | 内容 |
| --- | --- | --- |
| `tests/*.test.ts`（Vitest） | Node 进程（jsdom 用于 DOM 相关） | 验证引擎、解释器、store 门控、runner 超时、课程数据、**对抗性判定** |
| `tests/pyodide.node-runtime.test.ts` | **Node 进程内的真实 Pyodide**（非浏览器、非 jsdom、非模拟 Worker） | Python 运行时语义 + 判定引擎（第一课端到端 + 对抗用例） |
| `e2e/*.spec.ts`（Playwright） | **真实浏览器（Chromium）**，加载**最终构建产物** | 课程流程 / 一致性 / 安全 / 视口 / UX / 试玩准备 + 28 张截图 |

注意：`pyodide.node-runtime.test.ts` 运行在 Node，**不是**浏览器端到端测试；浏览器端完整流程由 `e2e/` 覆盖。

### E2E 覆盖（157 项）

真实浏览器（Chromium 内核）+ 严格 CSP + 最终构建产物：

- **课程流程**：第一课 17 项、第二课 19 项、第 3/4 课、第 5–7 课、第 8 课综合项目（含三场景 + 变式 + 完成页），以及全局解锁链与进度
- **代码—结果一致性 8 项**（通过后改代码→dirty→刷新不组合→重跑失败→恢复成功→竞态→历史完成保留→截图代码完整性）
- **安全审计 13 项**（A1–A8 + B1–B5）与**网络绕过 8 项**（N1–N8）
- **子路径部署 4 项**（`/python-workshop/`）
- **视口 3 项**（860 / 1280 / 1440）
- **UX 审计 16 项**（结构测量 + WCAG 对比度 + 键盘可达）
- **试玩准备 6 项**：新用户欢迎层、继续学习、第 8 课完成卡首屏可见 + 输出折叠、学习总结三项指标、重置只清本产品数据、导出记录不含敏感字段
- **截图 28 项**（第一课 8 + 第二课 7 + demo 3 轮 11 + 试玩准备 4）

### 验收交付物

- 第一课截图：`artifacts/screenshots/`（8 张）+ 副本 `deliverables/screenshots/`
- 第二课截图：`artifacts/screenshots/lesson2/`（7 张）+ 副本 `deliverables/screenshots-lesson2/`
- 联系表（两张，名称明确不互相覆盖，base64 内嵌 + naturalWidth 验证 + 失败非零退出）：
  - `deliverables/screenshots-contact-sheet.png`（第一课 8 张，2×4）
  - `deliverables/screenshots-contact-sheet-lesson2.png`（第二课 7 张，2×4）

## 目录结构

```
src/
  course/            # 课程数据（内容与界面分离，结构化 Step/ValidationRule）
  engine/            # runner.ts（Worker 生命周期/超时/校验）+ interpreter.ts（结果标准化/中文错误）
  validation/        # 声明式规则求值（AST 结构化规则 + 学生语言反馈 + 技术详情折叠）
  store/             # zustand store（运行快照绑定/脏标记/完成判定/持久化版本迁移）
  components/        # 三栏布局组件、编辑器、提示、运行结果/反馈
  styles/global.css  # 设计令牌与组件样式
public/
  worker.js          # Python 执行 Worker（安全缓解 + Python ast 代码结构分析）
  pyodide/           # Pyodide 运行时资源（npm run copy:pyodide 生成）
scripts/
  copy-pyodide.mjs   # 拷贝 Pyodide 资源
  serve.mjs          # 纯 Node 静态预览服务器（支持 CSP/子路径）
  make-contact-sheet.mjs  # 生成验收联系表（base64 内嵌 + naturalWidth 验证）
tests/               # Vitest 单元/运行时/迁移测试
e2e/                 # Playwright 真实浏览器 E2E（流程/安全/一致性/子路径/截图）
artifacts/screenshots/            # 各轮截图（lesson1/lesson2/demo/demo2/demo3/demo4）
deliverables/                     # 验收交付物（截图副本 + 两张联系表）
```

## 程序输入机制

第 3/4 课使用 `input()`：编程区显示"程序输入"区域（每项有标签，如"名字""年龄"）。

- Worker 运行协议携带 `inputs` 输入值快照；Python 的 `input()` 被替换为从队列读取（**不阻塞**），不足时抛 `InputEOF` 并显示友好提示；
- 输入不足时界面直接提醒并禁用运行按钮；
- 输入值与代码一样参与 dirty 判定（修改输入后旧结果失效，显示"代码或输入已修改，请重新运行"）；
- 每次运行使用输入值快照，运行期间修改输入不影响本次结果（竞态防护）；
- 不实现交互式终端/流式 stdin。

## 代码—结果一致性

每次运行记录完整快照（`runsByStep`：`submittedCode`/`submittedCodeHash`/`runId`/`result`/`validatedAt`/`passed`/`outcome`，持久化）。当前代码哈希与提交哈希不一致时进入 `dirty` 状态：

- 结果区立即显示"代码已修改，请重新运行"，绿色成功反馈消失；
- 改回与上次提交一致的代码 → 结果重新有效；
- 刷新/切换课程/切换步骤不会组合"代码 A + 结果 B"；
- 运行期间修改代码 → 结果绑定提交快照，反馈为 dirty（竞态防护）；
- 历史完成（`everValidated`）与当前验证（`passedSteps`）分离：修改已通过步骤不撤销课程完成，步骤标记"已完成，但当前修改尚未验证"。

## 持久化版本迁移

schema 版本 `PERSIST_VERSION = 5`：

- 旧版本（0–4）→ 当前：字段级迁移，缺失补默认，课程步骤按稳定 stepId 合并；
- 未知未来版本（> 5）：拒绝迁移并回退默认（不把不兼容数据当当前版本）；
- 损坏 JSON：安全回退默认状态，不崩溃；
- 已删除/改名字段在 merge 时被清理（显式挑选已知字段）；
- 迁移单元测试见 `tests/migration.test.ts`。

## 答案判定原则（对抗性设计）

每步明确验证目标，不靠脆弱正则假装语义分析：

- **步骤 1**：验证「观察与运行」——成功执行且输出包含 `Hello, World!`
- **步骤 2**：验证「确实修改内容并产生相应输出」——成功 + 代码已改 + 输出非空且 ≠ 原文
- **步骤 3**：验证「变量被赋值且实际参与输出」——`name = "…"` 赋值 + `print` 引用 `name` + 变量值出现在输出（`variable_value_used` 规则）
- **步骤 4**：验证「独立产出精确目标结果」——stdout 精确等于目标（允许首尾空白，课程数据明确配置）
- 多余输出是否允许由课程数据决定：步骤 4 为精确匹配（不允许额外输出）；stderr 不参与任何步骤判定，但会在反馈区展示。

### 第二课：AST 结构化判定

第二课的核心是"计算过程"，因此引入**通用 AST 判定机制**：Worker 内用可信的 Python `ast` 模块（纯解析，不执行用户代码）提取代码结构（变量赋值、数字/字符串常量、二元运算、print 参数来源），随执行结果返回，由验证层规则消费：

- `assignment_count` / `numeric_variable_count`：变量与数字变量的数量
- `variable_is_numeric`：指定变量保存数字而非字符串
- `variable_literal_differs`：变量值已从初始值修改
- `uses_operator`：实际出现的二元运算符（`*`、`-` 等）
- `assigned_expression_uses_variables`：计算结果引用指定变量（如 `total = price * count`）
- `has_calculation_chain`：分步计算链（乘法结果继续参与减法）
- `printed_value_depends_on_expression`：print 参数依赖计算链（拦截 `print(52)`、`answer = 52; print(answer)`）
- `must_experience_error`：过程验证——必须先运行出错的原代码（步骤 4 的 TypeError 体验，持久化）

AST 判定是**教学目标检查**，不是安全边界；复杂/动态写法允许结果正确但按目标方式提示重试。对抗用例（26 项）覆盖：硬编码输出、注释/字符串中的运算符、无关变量、未参与计算的变量、`print("52")` vs `print(52)`、未经历错误直接修复、变式硬编码等。

## 已知限制与下一步

- Demo 包含 8 门可完成课程（第 1–8 课，共 5 章）；第 8 课综合项目完成后直接进入「学习总结」，不再提示"下一课"。正式版可在此继续扩充课程。
- 无限循环保护采用 Worker 终止方案，超时后需重新加载环境（体验可优化：超时后立即预热新 Worker）。
- 大内存分配无硬上限（浏览器 OOM 兜底）；`js.eval` 在无 CSP 时仍可执行 JS（教学沙箱边界，已文档化，默认部署 CSP 阻止）。
- AST 判定是教学目标检查而非静态分析器：`total = price * count; print(total - 18)` 这类"减法在 print 里"的写法会被 `has_calculation_chain` 拦截（要求分步赋值），属于有意为之的教学约束。
- 建议下一步：扩充更多课程章节、超时后预热新 Worker、输出 diff 高亮、课程内容导入工具、正式版账号与云端进度。

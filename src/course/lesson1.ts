import type { Lesson } from './types';

/**
 * 第一课：「让 Python 向你问好」
 * 完整学习闭环：观察 → 修改 → 变量 → 独立挑战（含三级渐进提示与变式验证）。
 */
export const lesson1: Lesson = {
  id: 'lesson-1',
  title: '让 Python 向你问好',
  summary: '运行你的第一段 Python 程序，修改输出，认识变量，最后独立写出自己的程序。',
  objectives: [
    '运行一段 Python 程序，并看懂输出结果',
    '修改 print 里的文字，让程序说出你的名字',
    '用一个变量来存放名字',
    '独立写出输出指定文字的程序',
  ],
  chapterId: 'chapter-1',
  steps: [
    {
      id: 'lesson-1-step-1',
      title: '先运行，看看会发生什么',
      explanation:
        'Python 是一门编程语言。我们写好代码后，点击「运行代码」，电脑就会执行它。\n\n`print(...)` 是 Python 里的一个“打招呼”工具：它会把括号里的内容显示在屏幕上。你现在只需要做一件事——运行下面的代码，看看会发生什么。',
      task: '点击右侧的「运行代码」按钮，观察「运行结果」区域出现的内容。这一步不用修改代码。',
      starterCode: 'print("Hello, World!")\n',
      expectedBehavior: '屏幕上（运行结果区）出现：Hello, World!',
      hints: [
        {
          level: 1,
          title: '只要做一件事',
          content: '你不需要修改任何代码。只需要点击右侧蓝色的「运行代码」按钮，然后看下方「运行结果」区域出现什么。',
        },
      ],
      successMessage: '你运行了人生中的第一段 Python 程序！屏幕上出现的文字，就是程序的“输出”。',
      learned: '程序 = 代码 + 运行：代码告诉电脑做什么，运行后我们就能看到结果。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: 'Hello, World!' },
        ],
      },
    },
    {
      id: 'lesson-1-step-2',
      title: '把问候语改成你的名字',
      explanation:
        '括号里的文字是可以改的。我们把 `Hello, World!` 换成自己的名字，让程序专门向你问好。\n\n注意：文字要放在英文引号 `"` 里面，Python 才能认出那是一段文字。',
      task: '把 `Hello, World!` 修改成自己的名字，例如 `print("你好，小明！")`，然后点击「运行代码」。改成什么名字都可以，程序会把你说的话原样输出。',
      starterCode: 'print("Hello, World!")\n',
      expectedBehavior: '输出变成你写的新内容，例如：你好，小明！',
      hints: [
        {
          level: 1,
          title: '改哪一行？',
          content:
            '找到 `print("Hello, World!")`，把引号里面的 `Hello, World!` 替换成你的名字，例如：\n\n`print("你好，小明！")`\n\n名字要写在引号里面，改完后记得点「运行代码」。',
        },
      ],
      successMessage: '太棒了！你修改了程序，程序就按你的想法说出了新内容。',
      learned: '修改代码 → 运行 → 观察结果，这就是编程最基本的循环。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_nonempty' },
          { type: 'stdout_differs_from', text: 'Hello, World!' },
        ],
      },
    },
    {
      id: 'lesson-1-step-3',
      title: '用一个名字变量',
      explanation:
        '每次都把名字写进 `print` 里有点麻烦。我们可以先把名字放进一个“盒子”——变量里。\n\n`name = "小明"` 就是在做这件事：把 `"小明"` 放进名叫 `name` 的变量里。之后 `print("你好，" + name + "！")` 会从盒子里取出内容，拼成一句完整的话。',
      task: '把变量 `name` 的值改成你的名字（只改引号里的文字），然后运行，看看输出有什么变化。',
      starterCode: 'name = "小明"\nprint("你好，" + name + "！")\n',
      expectedBehavior: '输出变成：你好，<你的名字>！',
      hints: [
        {
          level: 1,
          title: '改哪一个「小明」？',
          content:
            '只需要改第一行 `name = "小明"` 里引号中的「小明」，比如 `name = "小红"`。第二行不用动——它只是把变量里的内容拼进问候语。改完点「运行代码」。',
        },
      ],
      successMessage: '变量就像一个带标签的盒子：先放东西进去，之后随时可以取用。你学会了用变量保存名字！',
      learned: '变量：先用 `名字 = 值` 把数据存起来，再通过变量名反复使用它。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'code_matches', pattern: 'name\\s*=\\s*["\']', description: '代码里要保留 name = "…" 这样的变量赋值' },
          { type: 'code_matches', pattern: 'print\\s*\\([^)]*\\bname\\b', description: 'print 里要使用变量 name（例如 print("你好，" + name + "！")）' },
          { type: 'variable_value_used', pattern: 'name\\s*=\\s*["\']([^"\']+)["\']', description: '变量 name 的值应该出现在输出里' },
          { type: 'stdout_nonempty' },
          { type: 'stdout_differs_from', text: '你好，小明！' },
        ],
      },
    },
    {
      id: 'lesson-1-step-4',
      title: '独立挑战：写你的第一段程序',
      explanation:
        '现在轮到你自己来！这次不给你完整的代码，你要独立写出一个程序，让它输出指定的文字。\n\n如果卡住了，可以点击「需要一点提示？」——提示会一步一步帮你，但建议先自己试一试。',
      task: '写一个程序，运行后输出（屏幕上只显示这一行）：\n\n`我正在学习 Python！`',
      starterCode: '# 在这里写下你的程序\n',
      expectedBehavior: '运行结果区只显示：我正在学习 Python！',
      hints: [
        {
          level: 1,
          title: '该用哪个工具？',
          content: '要让 Python 在屏幕上显示文字，要用到 `print(...)` 这个函数；文字本身要用英文引号 `"` 包起来。回想一下前三步的代码。',
        },
        {
          level: 2,
          title: '代码长什么样？',
          content: '只需要一行代码：\n\n`print("要输出的文字")`\n\n把「要输出的文字」换成任务要求的句子，然后运行。',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '答案就是这一行：\n\n`print("我正在学习 Python！")`\n\n照抄运行成功后，请再完成一道变化题（任务会更新）：把输出改成「我正在认真学 Python！」，再次运行验证。',
          code: 'print("我正在学习 Python！")',
        },
      ],
      successMessage: '🎉 运行成功！你已经写出了自己的第一段 Python 程序。',
      learned: '综合运用：print 输出文字，程序由你自己从零写出。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '我正在学习 Python！' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '我正在认真学 Python！' },
        ],
      },
      variantTask: '变化题：把输出改成「我正在认真学 Python！」，然后运行验证。',
      runtimeLimitMs: 4000,
    },
  ],
};

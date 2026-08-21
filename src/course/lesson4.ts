import type { Lesson } from './types';

/**
 * 第四课：「条件判断：制作购票小助手」
 * 学习比较表达式、if/else、elif、缩进语法，制作按年龄判断票种的程序。
 */
export const lesson4: Lesson = {
  id: 'lesson-4',
  title: '条件判断：制作购票小助手',
  summary: '让程序根据条件做出不同选择：比较、if/else、elif，做一个购票判断程序。',
  objectives: [
    '理解比较表达式（>=、< 等）会得到 True 或 False',
    '用 if 和 else 让程序二选一',
    '理解缩进是 Python 的语法',
    '用 elif 处理多个情况',
    '制作一个购票判断程序',
  ],
  chapterId: 'chapter-2',
  steps: [
    {
      id: 'lesson-4-step-1',
      title: '比较会得到真或假',
      explanation:
        '`age >= 18` 是一个**比较**：它不是在算数，而是在问"年龄大于等于 18 吗？"。比较的结果只有两个：`True`（真）或 `False`（假）。\n\n先运行看看 18 岁的比较结果，再把年龄改成 16，看看结果变化。',
      task: '先运行观察输出（应该是 True），然后把 `age` 改成 16，运行后让程序输出 False。',
      starterCode: 'age = 18\nprint(age >= 18)\n',
      expectedBehavior: 'age=16 时输出：False',
      hints: [
        {
          level: 1,
          title: '改哪里？',
          content: '把 `age = 18` 改成 `age = 16`，然后运行。`age >= 18` 会自己算出结果是 False。',
        },
      ],
      successMessage: '比较会得到真或假——这正是让程序"做决定"的基础。',
      learned: '>=、< 等比较运算符的结果是 True 或 False。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: 'False' },
        ],
      },
    },
    {
      id: 'lesson-4-step-2',
      title: '让程序根据条件选择',
      explanation:
        '`if 条件:` 后面缩进的代码，只在条件为 True 时执行；`else:` 后面缩进的代码，在条件为 False 时执行。\n\n注意：`if` 和 `else` 下面的代码要**向右缩进**，这是 Python 的语法要求。',
      task: '把 `age` 改成 20，运行后让程序输出「可以买成人票」。',
      starterCode: 'age = 16\n\nif age >= 18:\n    print("可以买成人票")\nelse:\n    print("可以买学生票")\n',
      expectedBehavior: 'age=20 时输出：可以买成人票',
      hints: [
        {
          level: 1,
          title: '改哪里？',
          content: '把 `age = 16` 改成 `age = 20`，然后运行。`if age >= 18` 会为真，输出「可以买成人票」。',
        },
      ],
      successMessage: '程序会根据条件选择执行哪一段代码——这就是判断。',
      learned: 'if/else：条件为真走 if 分支，为假走 else 分支。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: '可以买成人票' },
        ],
      },
    },
    {
      id: 'lesson-4-step-3',
      title: '认识缩进错误',
      explanation:
        '下面的代码故意**缺少缩进**——先运行，看看会发生什么。\n\n`if` 下面要执行的代码需要向右缩进。缩进告诉 Python：这一行属于这个条件。这个错误正是本步骤要观察的现象。',
      task: '先运行观察报错（IndentationError），然后修复缩进，让程序输出「未成年」。',
      starterCode: 'age = 16\n\nif age < 18:\nprint("未成年")\n',
      expectedBehavior: '先看到缩进报错，修复后输出：未成年',
      hints: [
        {
          level: 1,
          title: '怎么修？',
          content: '让 `print("未成年")` 这一行向右缩进（行首加 4 个空格），让它"属于" `if age < 18:`。',
        },
      ],
      successMessage: '缩进不是装饰——它告诉 Python 哪些代码属于哪个条件。',
      learned: 'if 下面的代码必须缩进；IndentationError 表示缩进有问题。',
      errorGuidance: {
        IndentationError: {
          friendlyMessage: 'if 下面要执行的代码需要向右缩进。缩进告诉 Python：这一行属于这个条件。',
          suggestion: '在 print("未成年") 这一行的行首加上 4 个空格，让它缩进到 if 的下面。',
        },
      },
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'must_experience_error', errorTypes: ['IndentationError'], description: '请先运行一次缺少缩进的代码，观察 IndentationError 报错。' },
          { type: 'stdout_equals', text: '未成年' },
        ],
      },
    },
    {
      id: 'lesson-4-step-4',
      title: '使用 elif 处理三种情况',
      explanation:
        '当情况不止两种时，用 `elif`（"否则如果"）在 `if` 和 `else` 之间加更多分支。\n\n程序从上往下检查：`if` 不成立就试 `elif`，都不成立就走 `else`。',
      task: '依次把 `age` 改成 5、12、25 并运行，观察三种输出：免票、学生票、成人票。三种输出都看到后本步完成。',
      starterCode: 'age = 6\n\nif age < 6:\n    print("免票")\nelif age < 18:\n    print("学生票")\nelse:\n    print("成人票")\n',
      expectedBehavior: '依次观察到：免票、学生票、成人票',
      hints: [
        {
          level: 1,
          title: '怎么观察三种？',
          content: '把 `age = 6` 依次改成 5、12、25，每次改完都运行一次，观察输出分别是免票、学生票、成人票。',
        },
      ],
      successMessage: '你分别看到了三条分支的执行结果——程序会按顺序检查条件。',
      learned: 'elif 让程序可以处理三种及以上情况，从上往下依次判断。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'observed_all_outputs', texts: ['免票', '学生票', '成人票'], description: '需要分别运行并观察到三种输出：免票、学生票、成人票。' },
        ],
      },
    },
    {
      id: 'lesson-4-step-5',
      title: '独立项目：购票小助手',
      explanation:
        '最后做一个完整的购票小助手：让用户输入年龄，程序判断应该买哪种票。\n\n规则：小于 6 岁免票；6 到 17 岁学生票；18 岁及以上成人票。\n\n提示：先把输入转换为数字；先判断是否小于 6，再判断是否小于 18；最后用 else 处理其他年龄。',
      task: '编写程序：用「程序输入」接收年龄，输出对应票种。\n\n需要分别验证三个输入：5 → 免票、12 → 学生票、25 → 成人票。三种都通过后本步完成。',
      starterCode: '# 在这里写下你的购票小助手\n',
      expectedBehavior: '输入 5→免票，12→学生票，25→成人票',
      inputs: [{ label: '年龄', placeholder: '例如：12', default: '12' }],
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先把输入转换为数字；先判断是否小于 6，再判断是否小于 18；最后使用 else 处理其他年龄。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: '用中文占位符表示结构（换成英文变量名才是可以运行的代码）：\n\n年龄文字 = input("请输入年龄：")\n年龄 = int(年龄文字)\n\nif 年龄 < 6:\n    输出 免票\nelif 年龄 < 18:\n    输出 学生票\nelse:\n    输出 成人票',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，请在「程序输入」里依次输入 5、12、25 验证三种票种。',
          code: 'age_text = input("请输入年龄：")\nage = int(age_text)\n\nif age < 6:\n    print("免票")\nelif age < 18:\n    print("学生票")\nelse:\n    print("成人票")',
        },
      ],
      successMessage: '🎉 你的程序已经能根据不同情况作出决定。',
      learned: 'if / elif / else 让程序按规则对不同输入做出不同选择。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          {
            type: 'all_cases_pass',
            inputIndex: 0,
            cases: [
              { input: '5', output: '免票' },
              { input: '12', output: '学生票' },
              { input: '25', output: '成人票' },
            ],
            description: '请分别用输入 5、12、25 运行程序，检查输出是否正确对应票种。',
          },
        ],
      },
    },
  ],
};

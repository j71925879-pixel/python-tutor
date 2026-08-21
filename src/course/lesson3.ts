import type { Lesson } from './types';

/**
 * 第三课：「输入与转换：制作年龄预测器」
 * 学习 input() 接收输入、input() 返回字符串、int() 转换、f-string 组合文字与变量。
 */
export const lesson3: Lesson = {
  id: 'lesson-3',
  title: '输入与转换：制作年龄预测器',
  summary: '让程序真正接收你的输入，再用 f-string 组合出一句个性化的话。',
  objectives: [
    '用 input() 接收用户输入',
    '知道 input() 得到的是字符串',
    '用 int() 把数字文字转换成整数',
    '用 f-string 把文字和变量组合起来',
    '制作一个年龄预测器',
  ],
  chapterId: 'chapter-2',
  steps: [
    {
      id: 'lesson-3-step-1',
      title: '让程序询问名字',
      explanation:
        '之前的程序都是我们写好什么，它输出什么。`input()` 让程序**反过来问你**：运行到这一行时，它会等待你输入内容。\n\n`name = input("你叫什么名字？")` 会把你的回答放进变量 `name`。注意：输入时**不要加引号**，直接输入内容。',
      task: '在「程序输入」里填上你的名字（例如：小雨），点击「运行代码」，观察程序把你的名字输出出来。',
      starterCode: 'name = input("你叫什么名字？")\nprint(name)\n',
      expectedBehavior: '输出你输入的名字（如：小雨）',
      inputs: [{ label: '名字', placeholder: '例如：小雨', default: '小雨' }],
      hints: [
        {
          level: 1,
          title: '只要做一件事',
          content: '在右侧「程序输入」的框里填一个名字（不需要引号），然后点「运行代码」。',
        },
      ],
      successMessage: '程序开始会"听"你说话了！你输入什么，它就把什么放进变量。',
      learned: 'input("提示") 会暂停程序，等你输入内容，并把输入放进变量。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains_input', index: 0, description: '程序应该把你输入的名字原样输出出来。' },
        ],
      },
    },
    {
      id: 'lesson-3-step-2',
      title: '用 f-string 打招呼',
      explanation:
        '把文字和变量拼在一起，除了用 `+`，还有更省事的方式：**f-string**。\n\n在字符串前面加一个 `f`，就可以用 `{变量名}` 把变量的值"填"进字符串里。例如 `f"你好，{name}！"` 会变成 `你好，小雨！`。',
      task: '在「程序输入」里填上你的名字，运行后让程序输出一句带问候的个性化句子（包含"你好"和你输入的名字）。',
      starterCode: 'name = input("你叫什么名字？")\nprint(f"你好，{name}！")\n',
      expectedBehavior: '输出：你好，<你的名字>！',
      inputs: [{ label: '名字', placeholder: '例如：小雨', default: '小雨' }],
      hints: [
        {
          level: 1,
          title: '怎么拼？',
          content: '用 f-string：`f"你好，{name}！"`——`{name}` 会被替换成你输入的名字。',
        },
      ],
      successMessage: 'f-string 像一块带空格的模板，把变量的值填进 `{}` 的位置。',
      learned: 'f"…{变量}…" 可以把变量的值插进字符串里。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains_input', index: 0, description: '输出里要包含你输入的名字。' },
          { type: 'stdout_contains', text: '你好' },
        ],
      },
    },
    {
      id: 'lesson-3-step-3',
      title: '发现 input 得到的是文字',
      explanation:
        '先别急着写计算——运行下面的代码，看看会发生什么。\n\n`age = input("你今年几岁？")` 得到的输入，`age + 1` 想把它和数字 1 相加……Python 会报错。这个错误正是本步骤要观察的现象。',
      task: '先运行代码观察报错（在「程序输入」里填 18），然后把代码改成能正常运行的版本（可以提示你：先想想怎么处理 input 得到的文字）。',
      starterCode: 'age = input("你今年几岁？")\nnext_age = age + 1\nprint(next_age)\n',
      expectedBehavior: '先看到报错，修改后能正常输出',
      inputs: [{ label: '年龄', placeholder: '例如：18', default: '18' }],
      hints: [
        {
          level: 1,
          title: '报错在说什么？',
          content: '`input()` 收到的内容默认是文字。即使你输入 18，Python 得到的也是 "18"，文字不能直接和数字 1 相加。先运行观察报错，下一步我们会学习怎么转换。',
        },
      ],
      successMessage: '你亲眼看到了：input() 返回的是文字，文字不能直接参与数字计算。',
      learned: 'input() 得到的是字符串；字符串与数字不能直接相加。',
      errorGuidance: {
        TypeError: {
          friendlyMessage: 'input() 收到的内容默认是文字。即使你输入 18，Python 得到的也是 "18"，文字不能直接和数字 1 相加。',
          suggestion: '先运行观察这个错误（这正是本步骤的目的），下一步会学习用 int() 转换。',
        },
      },
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'must_experience_error', errorTypes: ['TypeError'], description: '请先运行一次会报错的原代码，观察「文字不能和数字相加」这个错误。' },
          { type: 'code_changed' },
        ],
      },
    },
    {
      id: 'lesson-3-step-4',
      title: '使用 int() 转换',
      explanation:
        '把"数字文字"变成真正的数字，要用 `int()`：\n\n- `age_text = input(...)` 得到的是文字；\n- `age = int(age_text)` 把文字转换成整数；\n- 转换之后，`age + 1` 才能正常计算。\n\n如果输入"十八"这样的内容，`int()` 会报错——因为"十八"不是一串数字。',
      task: '运行代码（「程序输入」填 18），程序应该输出 19。',
      starterCode: 'age_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\nprint(next_age)\n',
      expectedBehavior: '输入 18，输出：19',
      inputs: [{ label: '年龄', placeholder: '例如：18', default: '18' }],
      hints: [
        {
          level: 1,
          title: '转换的步骤',
          content: '`int(age_text)` 把文字变成整数，存进 `age`，然后 `age + 1` 就能算了。',
        },
      ],
      successMessage: 'int() 像一台"文字变数字"的转换机：把 "18" 变成 18，才能参与计算。',
      learned: 'int(文字) 把数字文字转换成整数；转换后才可以做算术。',
      errorGuidance: {
        ValueError: {
          friendlyMessage: 'Python 需要一串数字，例如 18，才能把它转换成整数。你输入的内容不是数字文字。',
          suggestion: '把「程序输入」里的内容改成数字，例如 18。',
        },
      },
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '19' },
        ],
      },
    },
    {
      id: 'lesson-3-step-5',
      title: '独立项目：年龄预测器',
      explanation:
        '现在把前面的知识串起来，做一个"年龄预测器"：\n\n询问用户的名字和年龄，预测他明年几岁。\n\n提示：先分别获取名字和年龄；用 `int()` 转换年龄再加 1；最后用 f-string 把名字和新年龄放进一句话。',
      task: '编写程序：先询问名字，再询问年龄，然后输出「<名字>，你明年 <年龄+1> 岁！」。\n\n「程序输入」填：小雨 / 18，程序应输出「小雨，你明年 19 岁！」。',
      starterCode: '# 在这里写下你的年龄预测器\n',
      expectedBehavior: '输入 小雨 / 18，输出：小雨，你明年 19 岁！',
      inputs: [
        { label: '名字', placeholder: '例如：小雨', default: '小雨' },
        { label: '年龄', placeholder: '例如：18', default: '18' },
      ],
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先分别获取名字和年龄；用 `int()` 转换年龄，再加 1；用 f-string 把姓名和新年龄放进一句话。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: '用中文占位符表示结构（换成英文变量名才是可以运行的代码）：\n\n名字 = input("你叫什么名字？")\n年龄文字 = input("你今年几岁？")\n年龄 = int(年龄文字)\n明年年龄 = 年龄 + 1\n\nprint(f"{名字}，你明年 {明年年龄} 岁！")',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，任务会变成一道数字和名字不同的变化题（阿杰 / 25）。',
          code: 'name = input("你叫什么名字？")\nage_text = input("你今年几岁？")\nage = int(age_text)\nnext_age = age + 1\n\nprint(f"{name}，你明年 {next_age} 岁！")',
        },
      ],
      successMessage: '你完成了第一个真正接收用户信息的程序。',
      learned: 'input() + int() + f-string 组合：接收、转换、输出个性化结果。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains_input', index: 0, description: '输出里要包含你输入的名字（程序要用 input() 读取名字，不能写死）。' },
          { type: 'stdout_contains', text: '明年' },
          { type: 'stdout_contains_input_plus_one', index: 1, description: '输出里要包含「输入年龄 + 1」的结果（用 int() 转换后计算）。' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains_input', index: 0, description: '输出里要包含输入的名字。' },
          { type: 'stdout_contains', text: '明年' },
          { type: 'stdout_contains_input_plus_one', index: 1, description: '输出里要包含「输入年龄 + 1」的结果。' },
        ],
      },
      variantTask: '变化题：程序输入改为「阿杰 / 25」，程序应输出「阿杰，你明年 26 岁！」。',
    },
  ],
};

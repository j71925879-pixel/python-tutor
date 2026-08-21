import type { Lesson } from './types';

/**
 * 第六课：「循环：自动处理购物清单」
 * for 遍历、循环体缩进、range()、累加变量计算总价。
 */
export const lesson6: Lesson = {
  id: 'lesson-6',
  title: '循环：自动处理购物清单',
  summary: '让程序自动把清单里的每一项都处理一遍，再累加出总价。',
  objectives: [
    '理解重复写代码的麻烦',
    '用 for 遍历列表的每一项',
    '理解循环体需要缩进',
    '用 range() 重复指定次数',
    '用累加变量计算总价',
  ],
  chapterId: 'chapter-3',
  steps: [
    {
      id: 'lesson-6-step-1',
      title: '自动输出列表中的每一项',
      explanation:
        '如果清单有 100 样东西，总不能写 100 行 print。**循环**可以自动处理：\n\n`for item in shopping:` 会让循环里的代码对列表的每一项执行一次：\n- `item` 每次代表列表中的一项；\n- 缩进的代码属于循环体，会重复执行。',
      task: '点击「运行代码」，观察程序把清单里的三样东西一行一行输出。',
      starterCode: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
      expectedBehavior: '分别输出：牛奶、面包、苹果',
      hints: [
        { level: 1, title: '只要做一件事', content: '直接点「运行代码」，看是不是输出了三行。' },
      ],
      successMessage: '一行循环代码，自动处理了清单里的每一项。',
      learned: 'for 变量 in 列表：会依次取列表每一项执行循环体。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: '牛奶' },
          { type: 'stdout_contains', text: '面包' },
          { type: 'stdout_contains', text: '苹果' },
        ],
      },
    },
    {
      id: 'lesson-6-step-2',
      title: '修改循环输出格式',
      explanation:
        '循环体里可以用 `item`（当前的这一项）做更多事，比如把每一项套进一句固定格式的话里。\n\n`f"要买：{item}"` 会把当前商品名填进句子里。',
      task: '把循环里的输出改成「要买：商品名」的格式，运行后依次输出：要买：牛奶、要买：面包、要买：苹果。',
      starterCode: 'shopping = ["牛奶", "面包", "苹果"]\n\nfor item in shopping:\n    print(item)\n',
      expectedBehavior: '输出：要买：牛奶 / 要买：面包 / 要买：苹果',
      hints: [
        { level: 1, title: '怎么改？', content: '把 `print(item)` 改成 `print(f"要买：{item}")`，然后运行。' },
      ],
      successMessage: '循环体里能做任何事，item 就是"当前这一项"。',
      learned: '循环体用 f-string 格式化每一项。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: '要买：牛奶' },
          { type: 'stdout_contains', text: '要买：面包' },
          { type: 'stdout_contains', text: '要买：苹果' },
        ],
      },
    },
    {
      id: 'lesson-6-step-3',
      title: '使用 range 重复指定次数',
      explanation:
        '`range(3)` 会生成 0、1、2 三个数，配合 `for` 就能让循环**重复指定次数**：\n\n`for number in range(3):` 循环体执行 3 次。\n\n`range(5)` 就会执行 5 次。',
      task: '先运行观察输出三次「检查购物清单」，然后把 `range(3)` 改成 `range(5)`，运行后让这句话输出五次。',
      starterCode: 'for number in range(3):\n    print("检查购物清单")\n',
      expectedBehavior: 'range(5) 时输出五次「检查购物清单」',
      hints: [
        { level: 1, title: '改哪里？', content: '把 `range(3)` 改成 `range(5)`，然后运行。' },
      ],
      successMessage: 'range(N) 让循环精确重复 N 次。',
      learned: 'for 变量 in range(N)：循环体执行 N 次。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'range\\(\\s*5\\s*\\)', description: '要把 range 的参数改成 5。' },
          { type: 'stdout_contains', text: '检查购物清单' },
        ],
      },
    },
    {
      id: 'lesson-6-step-4',
      title: '使用循环累加价格',
      explanation:
        '用循环可以把列表里的价格**一个一个加起来**：\n\n`total = 0` 先把总和设为 0；\n每次循环 `total = total + price`，把当前价格加进去；\n循环结束后 `total` 就是所有价格的总和。\n\n（这一步请自己用循环累加，不要用 sum()——我们要体会累加的过程。）',
      task: '先运行观察输出 19，然后在 `prices` 列表里增加价格 4，运行后让程序输出 23。',
      starterCode: 'prices = [6, 8, 5]\ntotal = 0\n\nfor price in prices:\n    total = total + price\n\nprint(total)\n',
      expectedBehavior: '增加价格 4 后输出：23',
      hints: [
        { level: 1, title: '改哪里？', content: '把 `prices = [6, 8, 5]` 改成 `prices = [6, 8, 5, 4]`，循环会自动把 4 也加进去。' },
      ],
      successMessage: '累加变量：从 0 开始，循环里一次次加上去。',
      learned: 'total = total + price 是累加的核心写法。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: '23' },
        ],
      },
    },
    {
      id: 'lesson-6-step-5',
      title: '独立项目：购物金额统计',
      explanation:
        '现在把遍历和累加组合起来，做一个购物金额统计：\n\n用第一个循环输出每一件商品，用第二个循环累加价格，最后输出总价。',
      task: '给出商品和价格：\n\n`items = ["牛奶", "面包", "苹果"]`\n`prices = [6, 8, 5]`\n\n输出：\n牛奶\n面包\n苹果\n总价：19 元\n\n（用循环输出商品、用循环累加价格，不能直接写死 19。）',
      starterCode: 'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\n# 在这里写你的循环\n',
      expectedBehavior: '输出三件商品 + 总价：19 元',
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '第一个循环输出商品（for item in items），第二个循环累加价格（total = total + price）。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: 'for 商品 in items:\n    输出 商品\n\ntotal = 0\nfor 价格 in prices:\n    total = total + 价格\n\nprint(f"总价：{total} 元")',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，任务会变成商品和价格不同的变化题（铅笔/橡皮/尺子，[2, 3, 5]）。',
          code: 'items = ["牛奶", "面包", "苹果"]\nprices = [6, 8, 5]\n\nfor item in items:\n    print(item)\n\ntotal = 0\nfor price in prices:\n    total = total + price\n\nprint(f"总价：{total} 元")',
        },
      ],
      successMessage: '循环让你用两段小代码，自动处理了一整份清单。',
      learned: 'for 遍历 + 累加变量 = 自动统计。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环。' },
          { type: 'stdout_contains', text: '牛奶' },
          { type: 'stdout_contains', text: '面包' },
          { type: 'stdout_contains', text: '苹果' },
          { type: 'stdout_contains', text: '总价：19 元' },
          { type: 'code_not_matches', pattern: '总价：19 元', description: '总价要让 Python 用循环累加出来，不要直接写死。' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环。' },
          { type: 'stdout_contains', text: '铅笔' },
          { type: 'stdout_contains', text: '橡皮' },
          { type: 'stdout_contains', text: '尺子' },
          { type: 'stdout_contains', text: '总价：10 元' },
          { type: 'code_not_matches', pattern: '总价：10 元', description: '总价要让 Python 用循环累加出来，不要直接写死。' },
        ],
      },
      variantTask: '变化题：商品改为「铅笔」「橡皮」「尺子」，价格为 [2, 3, 5]，输出总价 10 元。',
    },
  ],
};

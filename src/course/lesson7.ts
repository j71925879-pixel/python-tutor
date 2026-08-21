import type { Lesson } from './types';

/**
 * 第七课：「函数：制作结账计算器」
 * def 定义、调用、参数、return、列表+循环+条件组合。
 */
export const lesson7: Lesson = {
  id: 'lesson-7',
  title: '函数：制作结账计算器',
  summary: '把一段代码装进函数，给它参数，让它返回结果，做一个可以重复使用的结账计算器。',
  objectives: [
    '用 def 定义函数',
    '调用函数',
    '用参数接收不同数据',
    '用 return 返回结果',
    '理解函数可以重复使用',
    '制作结账计算器',
  ],
  chapterId: 'chapter-4',
  steps: [
    {
      id: 'lesson-7-step-1',
      title: '把一段代码装进函数',
      explanation:
        '**函数**是把一段代码"打包"起来、给它起个名字的工具：\n\n`def say_hello():` 表示"定义"一个叫 say_hello 的函数；\n缩进的代码是函数体；\n**定义后不会自动执行**——`say_hello()` 这一行才是在调用函数。',
      task: '点击「运行代码」，观察「欢迎使用购物助手！」是怎么被输出的。',
      starterCode: 'def say_hello():\n    print("欢迎使用购物助手！")\n\nsay_hello()\n',
      expectedBehavior: '输出：欢迎使用购物助手！',
      hints: [
        { level: 1, title: '只要做一件事', content: '直接点「运行代码」，看输出。' },
      ],
      successMessage: 'def 定义函数，调用函数那一行才会真正执行函数体。',
      learned: 'def 函数名(): 定义；函数名() 调用。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: '欢迎使用购物助手！' },
        ],
      },
    },
    {
      id: 'lesson-7-step-2',
      title: '给函数传入参数',
      explanation:
        '函数可以接收**参数**——调用时放进括号里的数据：\n\n`def show_item(item):` 里的 `item` 是参数；\n`show_item("牛奶")` 调用时，会把 "牛奶" 传给参数 `item`；\n同一个函数传不同的值，就能处理不同的数据。',
      task: '再调用一次 `show_item`，传入「面包」，运行后让程序输出两行：商品：牛奶、商品：面包。',
      starterCode: 'def show_item(item):\n    print(f"商品：{item}")\n\nshow_item("牛奶")\n',
      expectedBehavior: '输出两行：商品：牛奶 / 商品：面包',
      hints: [
        { level: 1, title: '怎么加？', content: '在 `show_item("牛奶")` 后面再加一行 `show_item("面包")`，然后运行。' },
      ],
      successMessage: '同一个函数，传不同的参数，就能处理不同的数据。',
      learned: '参数让函数能接收调用者传来的数据。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: '商品：牛奶' },
          { type: 'stdout_contains', text: '商品：面包' },
        ],
      },
    },
    {
      id: 'lesson-7-step-3',
      title: '使用 return 返回结果',
      explanation:
        '`print()` 是把结果显示到屏幕上；`return` 是把结果**交回函数外部**继续使用：\n\n`return total` 会把 total 的值交回去，`result = add_price(6, 8)` 就能接住这个值。',
      task: '先运行观察输出 14，然后把第二个价格从 8 改成 10，运行后让程序输出 16。',
      starterCode: 'def add_price(price1, price2):\n    total = price1 + price2\n    return total\n\nresult = add_price(6, 8)\nprint(result)\n',
      expectedBehavior: '第二个价格改成 10 后输出：16',
      hints: [
        { level: 1, title: '改哪里？', content: '把 `add_price(6, 8)` 里的 8 改成 10，然后运行。' },
      ],
      successMessage: 'return 把结果交回函数外面，用变量接住它继续使用。',
      learned: 'return 返回结果；print 只是显示。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: '16' },
        ],
      },
    },
    {
      id: 'lesson-7-step-4',
      title: '让函数处理价格列表',
      explanation:
        '函数里也可以使用循环：\n\n`calculate_total(prices)` 接收一个价格列表，用循环把所有价格累加，再 `return total` 交回结果。',
      task: '在 `prices` 列表里增加价格 4，运行后让程序输出 23。',
      starterCode: 'def calculate_total(prices):\n    total = 0\n\n    for price in prices:\n        total = total + price\n\n    return total\n\nprices = [6, 8, 5]\nresult = calculate_total(prices)\nprint(result)\n',
      expectedBehavior: '增加价格 4 后输出：23',
      hints: [
        { level: 1, title: '改哪里？', content: '把 `prices = [6, 8, 5]` 改成 `prices = [6, 8, 5, 4]`。' },
      ],
      successMessage: '函数 + 循环 + 累加：一段代码处理一整份价格列表。',
      learned: '函数可以接收列表参数，内部用循环处理。',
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
      id: 'lesson-7-step-5',
      title: '独立项目：结账计算器',
      explanation:
        '最后把函数、循环、条件和 return 组合起来，做一个**结账计算器**：\n\n`checkout(prices)` 接收价格列表，算出总价；如果总价达到或超过 20 元，减 2 元；返回实际要付的金额。',
      task: '编写函数 `checkout(prices)`：\n1. 用循环计算总价；\n2. 总价 >= 20 时减 2 元；\n3. 返回实际金额。\n\n运行后输出两行：\n`19`（checkout([6, 8, 5])）\n`21`（checkout([6, 8, 5, 4])，原价 23 优惠 2）\n\n（不能直接写死 19 和 21。）',
      starterCode: 'def checkout(prices):\n    # 在这里写你的结账计算器\n    pass\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))\n',
      expectedBehavior: '输出两行：19 和 21',
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先循环计算所有价格；如果 total >= 20，让 total = total - 2；最后 return total。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: 'def checkout(prices):\n    total = 0\n    for 价格 in prices:\n        total = total + 价格\n    if total >= 20:\n        total = total - 2\n    return total',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，任务会变成优惠规则不同的变化题（满 30 减 5）。',
          code: 'def checkout(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    if total >= 20:\n        total = total - 2\n    return total\n\nprint(checkout([6, 8, 5]))\nprint(checkout([6, 8, 5, 4]))',
        },
      ],
      successMessage: '🎉 你已经能把列表、循环、条件和函数组合起来解决问题。',
      learned: 'def + 参数 + 循环 + 条件 + return = 可重复使用的计算器。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+checkout', description: '要定义 checkout 函数。' },
          { type: 'code_matches', pattern: '\\breturn\\b', description: '要用 return 返回结果。' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环计算总价。' },
          { type: 'code_matches', pattern: '20', description: '要按"满 20 减 2"判断。' },
          { type: 'stdout_contains', text: '19' },
          { type: 'stdout_contains', text: '21' },
          { type: 'code_not_matches', pattern: 'print\\(\\s*19\\s*\\)', description: '19 要让 checkout 计算出来，不能直接写死。' },
          { type: 'code_not_matches', pattern: 'print\\(\\s*21\\s*\\)', description: '21 要让 checkout 计算出来，不能直接写死。' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+checkout', description: '要定义 checkout 函数。' },
          { type: 'code_matches', pattern: '\\breturn\\b', description: '要用 return 返回结果。' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环计算总价。' },
          { type: 'stdout_contains', text: '22' },
          { type: 'stdout_contains', text: '26' },
          { type: 'code_not_matches', pattern: 'print\\(\\s*22\\s*\\)', description: '22 要让 checkout 计算出来，不能直接写死。' },
          { type: 'code_not_matches', pattern: 'print\\(\\s*26\\s*\\)', description: '26 要让 checkout 计算出来，不能直接写死。' },
        ],
      },
      variantTask: '变化题：优惠规则改为「满 30 减 5」，验证：checkout([10, 12]) → 22；checkout([10, 12, 9]) → 26。',
    },
  ],
};

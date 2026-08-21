import type { Lesson } from './types';

/**
 * 第八课：「综合项目：制作购物预算助手」
 * 综合运用前七课：print / 变量 / input / int / f-string / if-else / 列表 / for / 函数 / 参数与 return。
 * 项目里程碑制（isProject），完成页 + 学习总结。
 */
export const lesson8: Lesson = {
  id: 'lesson-8',
  title: '综合项目：制作购物预算助手',
  summary: '把前七课学到的能力组合起来，做一个完整的购物预算助手。',
  objectives: [
    '综合运用输入、列表、循环、条件、函数',
    '把大问题拆成可管理的小函数',
    '完成多个场景测试验证程序正确性',
  ],
  chapterId: 'chapter-5',
  isProject: true,
  completionPage: {
    title: '🎉 购物预算助手完成！',
    points: [
      '接收用户输入',
      '保存和遍历一组数据',
      '根据条件作出判断',
      '用函数组织代码',
      '完成多个场景测试',
    ],
  },
  steps: [
    {
      id: 'lesson-8-milestone-1',
      title: '里程碑 1：准备购物数据',
      explanation:
        '综合项目从这里开始——先复习列表和循环：\n\n用循环逐行输出四件商品，用另一个循环累加价格，输出原价。\n\n这是整个项目的地基。',
      task: '补全代码：\n1. 用循环逐行输出四件商品；\n2. 用循环计算价格总和；\n3. 输出原价 23 元。',
      starterCode: 'items = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\n# 1. 用循环逐行输出四件商品\n\n# 2. 用循环计算价格总和\n\n# 3. 输出原价（23 元）\n',
      expectedBehavior: '输出四件商品 + 原价 23',
      hints: [
        { level: 1, title: '复习循环', content: 'for item in items 输出商品；total = 0 后用 for price in prices 累加。' },
      ],
      successMessage: '地基建好了：数据、遍历和累加都正常。',
      learned: '复习：列表 + for 遍历 + 累加变量。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环输出商品并累加价格。' },
          { type: 'stdout_contains', text: '牛奶' },
          { type: 'stdout_contains', text: '23' },
        ],
      },
    },
    {
      id: 'lesson-8-milestone-2',
      title: '里程碑 2：封装计算函数',
      explanation:
        '把"计算总价"装进一个函数，之后可以重复使用：\n\n`calculate_total(prices)` 接收价格列表，用循环累加，用 `return` 返回总价。',
      task: '实现 `calculate_total(prices)`：\n1. 接收价格列表；\n2. 循环累加；\n3. 返回总价。\n调用函数后输出 23。',
      starterCode: 'def calculate_total(prices):\n    # 循环累加并返回原价\n    pass\n\nitems = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\ntotal = calculate_total(prices)\nprint(total)\n',
      expectedBehavior: '调用函数后输出：23',
      hints: [
        { level: 1, title: '函数怎么写？', content: 'def calculate_total(prices): 里用 for 循环累加，最后 return total。' },
      ],
      successMessage: '总价计算被封装成了可重复使用的函数。',
      learned: '复习：def + 参数 + 循环 + return。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+calculate_total', description: '要定义 calculate_total 函数。' },
          { type: 'code_matches', pattern: '\\breturn\\b', description: '要用 return 返回总价。' },
          { type: 'stdout_equals', text: '23' },
        ],
      },
    },
    {
      id: 'lesson-8-milestone-3',
      title: '里程碑 3：加入满减规则',
      explanation:
        '结账时通常有优惠。`checkout(prices)` 调用 `calculate_total` 算出原价，再判断：\n\n原价达到或超过 20 元 → 减 2 元；否则原价支付。',
      task: '实现 `checkout(prices)`：\n1. 调用 `calculate_total` 得到原价；\n2. 原价 >= 20 时减 2 元；\n3. 返回应付金额。\n输出原价 23 和优惠后 21。',
      starterCode: 'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\n\ndef checkout(prices):\n    # 调用 calculate_total，满 20 减 2，返回应付金额\n    pass\n\nitems = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\nprint(f"原价：{calculate_total(prices)} 元")\nprint(f"优惠后：{checkout(prices)} 元")\n',
      expectedBehavior: '输出：原价：23 元 / 优惠后：21 元',
      hints: [
        { level: 1, title: '满减怎么写？', content: 'total = calculate_total(prices)；if total >= 20: total = total - 2；return total。' },
      ],
      successMessage: '条件判断让结账程序会"算优惠"了。',
      learned: '复习：函数调用函数 + 条件判断。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+checkout', description: '要定义 checkout 函数。' },
          { type: 'code_matches', pattern: '20', description: '要按"满 20 减 2"判断。' },
          { type: 'stdout_contains', text: '原价：23' },
          { type: 'stdout_contains', text: '优惠后：21' },
        ],
      },
    },
    {
      id: 'lesson-8-milestone-4',
      title: '里程碑 4：接收用户姓名和预算',
      explanation:
        '让程序真正"认识"用户：用 `input()` 接收姓名和预算，用 `int()` 转换预算，用 f-string 输出姓名，再判断预算是否足够。',
      task: '补全主程序：\n1. 用 input() 接收姓名和预算（程序输入填：小雨 / 30）；\n2. 用 int() 转换预算；\n3. 输出「小雨的购物清单」；\n4. 判断预算是否足够（预算 30 >= 应付 21 → 还剩 9 元）。',
      starterCode: 'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\n\ndef checkout(prices):\n    total = calculate_total(prices)\n    if total >= 20:\n        total = total - 2\n    return total\n\n\nname = input("你叫什么名字？")\nbudget_text = input("你的购物预算是多少？")\nbudget = int(budget_text)\n\nitems = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\n# 输出购物清单、原价、优惠后，并判断预算是否足够\n',
      expectedBehavior: '输入 小雨/30 → 含「小雨的购物清单」「优惠后：21 元」「预算足够，还剩 9 元」',
      inputs: [
        { label: '姓名', placeholder: '例如：小雨', default: '小雨' },
        { label: '预算', placeholder: '例如：30', default: '30' },
      ],
      hints: [
        { level: 1, title: '判断预算', content: 'if budget >= payment: 输出还剩多少；else: 输出还差多少。' },
      ],
      successMessage: '程序会读取用户信息并给出个性化结果了。',
      learned: '复习：input + int + f-string + if-else。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains_input', index: 0, description: '输出里要包含输入的姓名。' },
          { type: 'stdout_contains', text: '优惠后：21' },
          { type: 'stdout_contains', text: '还剩 9' },
        ],
      },
    },
    {
      id: 'lesson-8-milestone-5',
      title: '里程碑 5：完成完整购物预算助手',
      explanation:
        '最后一步：把整个项目补完整。你已经有了函数骨架和主程序骨架，把它们全部实现，然后用**三个场景**验证程序。',
      task: '补全 `calculate_total`、`checkout` 和主程序（输出清单、原价、优惠后、预算判断）。\n\n然后依次用三组「程序输入」运行：\n1. 小雨 / 30 → 预算足够，还剩 9 元\n2. 阿杰 / 20 → 预算不够，还差 1 元\n3. 小林 / 21 → 预算足够，还剩 0 元\n\n三组都通过后项目完成。',
      starterCode: 'def calculate_total(prices):\n    # 循环累加并返回原价\n    pass\n\n\ndef checkout(prices):\n    # 调用 calculate_total，满 20 减 2，返回应付金额\n    pass\n\n\nname = input("你叫什么名字？")\nbudget_text = input("你的购物预算是多少？")\nbudget = int(budget_text)\n\nitems = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\n# 输出购物清单、原价、优惠后，并判断预算是否足够\n',
      expectedBehavior: '三组输入分别得到：还剩 9 / 还差 1 / 还剩 0',
      inputs: [
        { label: '姓名', placeholder: '例如：小雨', default: '小雨' },
        { label: '预算', placeholder: '例如：30', default: '30' },
      ],
      hints: [
        {
          level: 1,
          title: '拆分问题',
          content: '先处理购物数据和总价，再处理优惠，最后处理用户预算。',
        },
        {
          level: 2,
          title: '程序结构',
          content: 'calculate_total(prices)\n    → 循环累加并返回原价\n\ncheckout(prices)\n    → 调用 calculate_total\n    → 判断是否满 20\n    → 返回应付金额\n\n主程序\n    → 获取姓名和预算\n    → 输出清单\n    → 判断预算是否足够',
        },
        {
          level: 3,
          title: '完整参考实现',
          content:
            '查看完整参考实现后，需要完成一道数据不同的项目变式（铅笔/橡皮/尺子，满 30 减 5）。',
          code: 'def calculate_total(prices):\n    total = 0\n    for price in prices:\n        total = total + price\n    return total\n\n\ndef checkout(prices):\n    total = calculate_total(prices)\n    if total >= 20:\n        total = total - 2\n    return total\n\n\nname = input("你叫什么名字？")\nbudget_text = input("你的购物预算是多少？")\nbudget = int(budget_text)\n\nitems = ["牛奶", "面包", "苹果", "鸡蛋"]\nprices = [6, 8, 5, 4]\n\nprint(f"{name}的购物清单：")\n\nfor item in items:\n    print(f"- {item}")\n\noriginal_total = calculate_total(prices)\npayment = checkout(prices)\n\nprint(f"原价：{original_total} 元")\nprint(f"优惠后：{payment} 元")\n\nif budget >= payment:\n    left = budget - payment\n    print(f"预算足够，还剩 {left} 元")\nelse:\n    need = payment - budget\n    print(f"预算不够，还差 {need} 元")',
        },
      ],
      successMessage: '🎉 购物预算助手完成！',
      learned: '综合运用：函数、循环、条件、输入、列表一起解决一个真实问题。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+calculate_total', description: '要实现 calculate_total 函数。' },
          { type: 'code_matches', pattern: 'def\\s+checkout', description: '要实现 checkout 函数。' },
          { type: 'code_matches', pattern: 'calculate_total\\(', description: '要调用 calculate_total。' },
          { type: 'code_matches', pattern: 'checkout\\(', description: '要调用 checkout。' },
          { type: 'code_matches', pattern: '\\bfor\\b', description: '要用循环遍历清单。' },
          { type: 'code_matches', pattern: '\\bif\\b', description: '要用条件判断预算。' },
          { type: 'code_matches', pattern: 'input\\(', description: '要用 input() 接收姓名和预算。' },
          { type: 'code_matches', pattern: 'int\\(', description: '要用 int() 转换预算。' },
          {
            type: 'all_scenarios_pass',
            cases: [
              { inputs: ['小雨', '30'], mustContain: ['小雨', '原价', '23', '优惠后', '21', '还剩', '9'] },
              { inputs: ['阿杰', '20'], mustContain: ['阿杰', '优惠后', '21', '还差', '1'] },
              { inputs: ['小林', '21'], mustContain: ['小林', '优惠后', '21', '还剩', '0'] },
            ],
            description: '请依次用三组输入（小雨/30、阿杰/20、小林/21）运行，验证预算判断是否正确。',
          },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: 'def\\s+checkout', description: '要实现 checkout 函数。' },
          { type: 'code_matches', pattern: '\\bif\\b', description: '要用条件判断。' },
          {
            type: 'all_scenarios_pass',
            cases: [
              { inputs: ['小雨', '30'], mustContain: ['小雨', '31', '26', '还剩', '4'] },
              { inputs: ['阿杰', '25'], mustContain: ['阿杰', '26', '还差', '1'] },
            ],
            description: '变式场景：小雨/30 应还剩 4 元；阿杰/25 应还差 1 元。',
          },
        ],
      },
      variantTask:
        '变化题：数据改为 `items = ["铅笔", "橡皮", "尺子"]`、`prices = [10, 12, 9]`，优惠规则改为「满 30 减 5」\n（原价 31，应付 26）。验证：小雨/30 → 还剩 4 元；阿杰/25 → 还差 1 元。',
    },
  ],
};

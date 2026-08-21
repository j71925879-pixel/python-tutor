import type { Lesson } from './types';

/**
 * 第二课：「变量与数字：制作零花钱计算器」
 * 从第一课的字符串变量自然过渡到数字变量，完成第一个有实际用途的小程序。
 * 不引入 input/float/类型转换/条件/循环/f-string/函数。
 * 注意：第二课与第一课同属第一章（chapter-1），保持学习顺序。
 */
export const lesson2: Lesson = {
  id: 'lesson-2',
  title: '变量与数字：制作零花钱计算器',
  summary: '变量不只能保存文字，也能保存数字。用乘法和减法做一个零花钱计算器。',
  objectives: [
    '用变量保存整数（数字不需要引号）',
    '区分数字 10 和字符串 "10"',
    '用 +、-、* 完成基本计算',
    '修改变量后观察结果变化',
    '用多个变量表达一个现实问题',
    '独立制作零花钱计算器',
  ],
  chapterId: 'chapter-1',
  steps: [
    {
      id: 'lesson-2-step-1',
      title: '变量也能保存数字',
      explanation:
        '第一课里，变量保存过文字（比如 `name = "小明"`）。其实变量不只能保存文字，也能保存数字。\n\n`money = 20` 就是在做这件事：把数字 20 放进名叫 `money` 的变量里。注意，**数字不需要加引号**——加了引号就是文字了。\n\n`print(money)` 会把变量里保存的内容显示出来。',
      task: '点击「运行代码」，观察输出结果。这一步不用修改代码。',
      starterCode: 'money = 20\nprint(money)\n',
      expectedBehavior: '输出：20',
      hints: [
        {
          level: 1,
          title: '只要做一件事',
          content: '直接点击「运行代码」，看下方输出是不是数字 20。',
        },
      ],
      successMessage: '变量就像一个有名字的小盒子，这个盒子现在保存着数字 20。',
      learned: '数字不需要引号；print(变量名) 会输出变量里保存的内容。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '20' },
        ],
      },
    },
    {
      id: 'lesson-2-step-2',
      title: '让数字参与计算',
      explanation:
        '数字保存进变量后，就可以参与计算了。\n\n- `price = 6` 是单价；\n- `count = 4` 是数量；\n- `total = price * count` 用 `*`（乘号）算出总价，存进 `total`；\n- `print(total)` 输出结果。\n\n先运行看看输出多少（应该是 24）。',
      task: '把 `count` 从 4 改成 5，运行后让程序输出 30。',
      starterCode: 'price = 6\ncount = 4\ntotal = price * count\nprint(total)\n',
      expectedBehavior: '修改 count 后输出：30',
      hints: [
        {
          level: 1,
          title: '改哪一行？',
          content: '找到 `count = 4` 这一行，把 4 改成 5，然后运行。其他行不用动——`total = price * count` 会自动用新的数量重新计算。',
        },
      ],
      successMessage: '你没有直接写出 30，而是让 Python 用单价和数量计算出了总价。',
      learned: '变量保存数字；* 是乘号；计算结果可以再存进变量。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '30' },
          { type: 'code_changed' },
          { type: 'numeric_variable_count', min: 3, description: '这次要让 Python 用单价、数量和总价三个数字来计算，请用变量把它们都存起来。' },
          { type: 'variable_is_numeric', names: ['price', 'count', 'total'], description: '单价、数量和总价都应该是数字，不要加引号。' },
          { type: 'variable_literal_differs', name: 'count', value: 4, description: '数量要从 4 改成新的数字（5）。' },
          { type: 'assigned_expression_uses_variables', names: ['price', 'count'], description: '总价要由单价和数量相乘得到，不要直接把结果写出来。' },
          { type: 'printed_value_depends_on_expression', description: 'print 输出的应该是计算得到的总价，而不是直接写出的数字。' },
        ],
      },
    },
    {
      id: 'lesson-2-step-3',
      title: '算出还剩多少钱',
      explanation:
        '编程里常常把一个大问题拆成几步：先算出花了多少钱，再算出还剩多少钱。\n\n`spent = price * count` 先算出总花费；`left = money - spent` 再用这个结果算出剩余。**一个计算结果可以继续参与下一次计算**——这正是本步想让你体会的。',
      task: '把 `count` 从 3 改成 4，运行后让程序输出 18。',
      starterCode: 'money = 50\nprice = 8\ncount = 3\n\nspent = price * count\nleft = money - spent\n\nprint(left)\n',
      expectedBehavior: '修改 count 后输出：18',
      hints: [
        {
          level: 1,
          title: '改哪一行？',
          content: '找到 `count = 3` 这一行，把 3 改成 4。后面两行不用动：先算花费，再算剩余。',
        },
      ],
      successMessage: '一个计算结果还能继续参与下一次计算——这就是把大问题拆成小步骤的力量。',
      learned: '分步计算：先算 spent = price * count，再算 left = money - spent。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '18' },
          { type: 'code_changed' },
          { type: 'variable_literal_differs', name: 'count', value: 3, description: '数量要从 3 改成新的数字（4）。' },
          { type: 'variable_is_numeric', names: ['money', 'price', 'count', 'spent', 'left'], description: '参与计算的变量都要保存数字。' },
          { type: 'assigned_expression_uses_variables', names: ['price', 'count'], description: '花费要由单价和数量相乘得到，不要直接把结果写出来。' },
          { type: 'uses_operator', ops: ['*', '-'], description: '这次要用到乘法和减法：先算花费（乘），再算剩余（减）。' },
          { type: 'printed_value_depends_on_expression', description: 'print 输出的应该是计算得到的剩余金额，而不是直接写出的数字。' },
        ],
      },
    },
    {
      id: 'lesson-2-step-4',
      title: '数字和文字不一样',
      explanation:
        '这次给一段会**报错**的代码——别怕，报错正是本步骤要观察的现象。\n\n`money = "50"` 里，`"50"` 是带引号的**文字**。`left = money - 20` 想让文字减去数字，Python 不知道该怎么办，就会报错。',
      task: '先运行代码观察报错，然后去掉 `"50"` 两边的引号，让程序输出 30。',
      starterCode: 'money = "50"\nleft = money - 20\nprint(left)\n',
      expectedBehavior: '先看到报错，修复后输出：30',
      hints: [
        {
          level: 1,
          title: '怎么修？',
          content: '找到 `money = "50"`，把 `"50"` 改成 `50`（去掉引号），然后运行。',
        },
      ],
      successMessage: '报错不是坏事——它告诉 Python 在哪儿没看懂。去掉引号后，money 就是数字 50 了。',
      learned: '文字（"50"）和数字（50）是不同的；报错信息是帮我们定位问题的线索。',
      errorGuidance: {
        TypeError: {
          friendlyMessage: 'money 保存的是文字 "50"，文字不能直接减去数字 20。试着去掉 50 两边的引号。',
          suggestion: '把 money = "50" 改成 money = 50（去掉引号），再运行。',
        },
      },
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '30' },
          { type: 'must_experience_error', errorTypes: ['TypeError'], description: '请先运行一次会报错的原代码，观察错误后再修复——这个错误正是本步骤要观察的现象。' },
          { type: 'variable_is_numeric', names: ['money'], description: 'money 要保存数字 50，去掉引号后 50 才是数字。' },
          { type: 'printed_value_depends_on_expression', description: 'print 输出的应该是计算得到的剩余金额，而不是直接写出的数字。' },
        ],
      },
    },
    {
      id: 'lesson-2-step-5',
      title: '独立项目：零花钱计算器',
      explanation:
        '现在轮到你独立完成一个小项目了！把现实里的数量关系写成代码：\n\n你每天有 10 元零花钱，连续 7 天；这一周买文具花了 18 元。\n\n想一想：先算什么，再算什么？建议用变量把每一步存起来，这样代码读起来就像在描述问题本身。',
      task: '编写一个程序：每天 10 元零花钱，连续 7 天，买文具花了 18 元。输出最后还剩多少钱（52）。\n\n要求：用多个变量保存「每天金额、天数、花费、剩余金额」，并用乘法和减法计算，不能直接 print(52)。',
      starterCode: '# 在这里写下你的零花钱计算器\n',
      expectedBehavior: '输出：52',
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先计算 7 天一共有多少钱（每天金额 × 天数），再减去买文具花掉的钱。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: '用中文占位符表示结构（换成英文变量名才是可以运行的代码）：\n\n每天的钱 = 10\n天数 = 7\n花费 = 18\n\n总金额 = 每天的钱 * 天数\n剩余金额 = 总金额 - 花费\n\nprint(剩余金额)',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，任务会变成一道数字不同的变化题（每天 12 元、5 天、买书 23 元）。',
          code: 'daily_money = 10\ndays = 7\nstationery = 18\n\ntotal_money = daily_money * days\nleft = total_money - stationery\n\nprint(left)',
        },
      ],
      // 变式题提示：只用变式数据或通用结构，不出现原题数字；不提供完整答案
      variantHints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先用每天的钱乘以天数，再减去买书花掉的钱。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: '总金额 = 每天的钱 × 天数\n剩余金额 = 总金额 − 买书花费\n输出剩余金额\n\n（用英文变量名把这四步写出来，数字填变式题里的）',
        },
      ],
      successSummary: {
        original: '每天 10 元 × 7 天 = 70 元\n70 元 - 18 元 = 52 元',
        variant: '每天 12 元 × 5 天 = 60 元\n60 元 - 23 元 = 37 元',
        variantNote: '数字变了，但计算步骤没有变。这说明你已经能把同一种思路用到新问题中。',
      },
      successMessage: '🎉 你完成了第一个计算器！你已经能用变量把现实中的数量关系交给 Python 计算。',
      learned: '用变量建模现实问题：每天金额 × 天数 − 花费 = 剩余金额。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '52' },
          {
            type: 'numeric_variable_count',
            min: 4,
            description:
              '结果虽然是 52，但这次练习的目标是让 Python 根据每天的钱、天数和花费计算答案。请先分别用变量保存这些信息。可以先准备「每天的钱」「天数」「花费」和「剩余金额」这几个变量。',
          },
          { type: 'uses_operator', ops: ['*', '-'], description: '这次要用到乘法和减法：先算总金额（乘），再算剩余金额（减）。' },
          { type: 'has_calculation_chain', op1: '*', op2: '-', description: '请分两步：先算出一共多少钱，再用减法算出还剩多少。' },
          { type: 'printed_value_depends_on_expression', description: 'print 输出的应该是计算得到的变量，不要直接把 52 写出来。' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_equals', text: '37' },
          {
            type: 'numeric_variable_count',
            min: 4,
            description: '请继续用变量保存每天的钱、天数、买书花费和剩余金额，让 Python 计算而不是直接写结果。',
          },
          { type: 'uses_operator', ops: ['*', '-'], description: '继续用乘法和减法分两步计算。' },
          { type: 'has_calculation_chain', op1: '*', op2: '-', description: '先算出一共多少钱，再减去买书的花费。' },
          { type: 'printed_value_depends_on_expression', description: 'print 输出的应该是计算得到的变量，不要直接把 37 写出来。' },
        ],
      },
      variantTask: '变化题：每天 12 元，连续 5 天，买书花了 23 元。输出剩余金额（37）。\n\n同样要求用多个变量和乘、减两步计算。',
    },
  ],
};

import type { Lesson } from './types';

/**
 * 第五课：「列表：制作购物清单」
 * 列表保存多个数据、方括号语法、索引、len()、append()。
 */
export const lesson5: Lesson = {
  id: 'lesson-5',
  title: '列表：制作购物清单',
  summary: '用一个变量保存多个内容，取其中一项、数一数数量、再往里添加。',
  objectives: [
    '用列表保存多个数据（方括号 [ ]）',
    '用索引取出其中一项（从 0 开始编号）',
    '用 len() 得到列表里有多少项',
    '用 append() 向列表添加元素',
    '制作一份简单购物清单',
  ],
  chapterId: 'chapter-3',
  steps: [
    {
      id: 'lesson-5-step-1',
      title: '一个变量保存多个内容',
      explanation:
        '之前一个变量只能保存一个值。**列表**用一个变量保存多个内容：\n\n`shopping = ["牛奶", "面包", "苹果"]`\n\n- 列表使用方括号 `[]`；\n- 每一项之间用逗号分隔；\n- 列表适合保存同一类的多个内容（比如购物清单）。',
      task: '点击「运行代码」，观察列表在屏幕上是怎么显示的。',
      starterCode: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping)\n',
      expectedBehavior: '输出：["牛奶", "面包", "苹果"]',
      hints: [
        { level: 1, title: '只要做一件事', content: '直接点「运行代码」，看输出区显示的列表。' },
      ],
      successMessage: '一个变量里装下了三样东西——列表就是把多个数据放在一起的盒子。',
      learned: '列表用 [ ] 保存多个内容，每项用逗号隔开。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'stdout_contains', text: '牛奶' },
        ],
      },
    },
    {
      id: 'lesson-5-step-2',
      title: '取出其中一项',
      explanation:
        '用**索引**可以从列表里取出指定的一项：`shopping[0]` 取第 1 项。\n\nPython 从 **0** 开始编号：第 1 项的索引是 0，第 2 项的索引是 1，第 3 项的索引是 2。',
      task: '先运行观察输出（牛奶），然后把索引从 0 改成 1，运行后让程序输出「面包」。',
      starterCode: 'shopping = ["牛奶", "面包", "苹果"]\nprint(shopping[0])\n',
      expectedBehavior: '索引 1 时输出：面包',
      hints: [
        { level: 1, title: '改哪里？', content: '把 `shopping[0]` 里的 0 改成 1，然后运行。' },
      ],
      successMessage: '索引从 0 开始编号，所以第 2 项是 shopping[1]。',
      learned: 'shopping[索引] 取出对应项；编号从 0 开始。',
      errorGuidance: {
        IndexError: {
          friendlyMessage: '列表中没有这个位置。当前列表只有 3 项，可以使用的索引是 0、1、2。',
          suggestion: '把索引改成 0、1 或 2，再运行。',
        },
      },
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: '面包' },
        ],
      },
    },
    {
      id: 'lesson-5-step-3',
      title: '计算清单长度',
      explanation:
        '`len(shopping)` 会告诉我们列表里有几项。\n\n`len` 是 length（长度）的缩写，任何列表都能用它数一数。',
      task: '给列表增加一个初始项目「鸡蛋」（直接写进方括号里），运行后让程序输出 4。',
      starterCode: 'shopping = ["牛奶", "面包", "苹果"]\nprint(len(shopping))\n',
      expectedBehavior: '增加「鸡蛋」后输出：4',
      hints: [
        { level: 1, title: '怎么加？', content: '在方括号里再加一项，例如 `["牛奶", "面包", "苹果", "鸡蛋"]`，然后运行。' },
      ],
      successMessage: 'len() 帮你数清了清单里有几样东西。',
      learned: 'len(列表) 返回列表的长度（项数）。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_changed' },
          { type: 'stdout_equals', text: '4' },
        ],
      },
    },
    {
      id: 'lesson-5-step-4',
      title: '使用 append 添加商品',
      explanation:
        '除了在方括号里直接写，还可以**随时**向列表添加内容：\n\n`shopping.append("苹果")` 会把 "苹果" 加到列表末尾。\n\nappend 的意思是"追加"。',
      task: '再使用一次 `append()` 向列表添加「鸡蛋」，运行后让列表包含四项（输出里能看到鸡蛋）。',
      starterCode: 'shopping = ["牛奶", "面包"]\nshopping.append("苹果")\nprint(shopping)\n',
      expectedBehavior: '列表包含：牛奶、面包、苹果、鸡蛋',
      hints: [
        { level: 1, title: '加在哪？', content: '在 `shopping.append("苹果")` 后面再加一行 `shopping.append("鸡蛋")`，然后运行。' },
      ],
      successMessage: 'append() 让列表可以"边用边加"。',
      learned: '列表.append(内容) 会把内容追加到列表末尾。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\.append\\(', description: '要用 append() 添加商品。' },
          { type: 'stdout_contains', text: '鸡蛋' },
        ],
      },
    },
    {
      id: 'lesson-5-step-5',
      title: '独立项目：制作购物清单',
      explanation:
        '现在把列表、append() 和 len() 组合起来，做一份完整的购物清单：\n\n创建一个列表，初始包含「牛奶、面包、苹果」，再用 `append()` 加入「鸡蛋」，最后输出清单和数量。',
      task: '创建列表：牛奶、面包、苹果；用 `append()` 加入「鸡蛋」；输出两行：\n\n`购物清单：["牛奶", "面包", "苹果", "鸡蛋"]`\n`一共有 4 件商品`\n\n（可以用 f-string 把列表和数量放进句子。）',
      starterCode: '# 在这里写下你的购物清单\n',
      expectedBehavior: '输出清单（含四件商品）和数量 4',
      hints: [
        {
          level: 1,
          title: '该从哪里想？',
          content: '先创建列表，用 append() 加鸡蛋，再用 f-string 输出清单和 len() 数量。',
        },
        {
          level: 2,
          title: '代码结构长什么样？',
          content: '清单 = ["牛奶", "面包", "苹果"]\n清单.append("鸡蛋")\n\nprint(f"购物清单：{清单}")\nprint(f"一共有 {len(清单)} 件商品")',
        },
        {
          level: 3,
          title: '完整参考答案',
          content: '照抄运行成功后，任务会变成一道商品不同的变化题（铅笔、橡皮、尺子）。',
          code: 'shopping = ["牛奶", "面包", "苹果"]\nshopping.append("鸡蛋")\n\nprint(f"购物清单：{shopping}")\nprint(f"一共有 {len(shopping)} 件商品")',
        },
      ],
      successMessage: '你已经能管理一份"会变化"的购物清单了！',
      learned: '列表 + append() + len() + f-string：保存、添加、统计、展示。',
      validation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\\[["\'][^"\\]]+["\']', description: '要创建一个列表。' },
          { type: 'code_matches', pattern: '\.append\\(', description: '要用 append() 添加商品。' },
          { type: 'stdout_contains', text: '牛奶' },
          { type: 'stdout_contains', text: '面包' },
          { type: 'stdout_contains', text: '苹果' },
          { type: 'stdout_contains', text: '鸡蛋' },
          { type: 'stdout_contains', text: '4' },
        ],
      },
      variantValidation: {
        type: 'all',
        rules: [
          { type: 'executed_successfully' },
          { type: 'code_matches', pattern: '\.append\\(', description: '要用 append() 添加商品。' },
          { type: 'stdout_contains', text: '铅笔' },
          { type: 'stdout_contains', text: '橡皮' },
          { type: 'stdout_contains', text: '尺子' },
          { type: 'stdout_contains', text: '3' },
        ],
      },
      variantTask: '变化题：初始商品改为「铅笔」「橡皮」，用 `append()` 加入「尺子」，输出清单和数量（3 件）。',
    },
  ],
};

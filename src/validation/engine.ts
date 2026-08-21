import type { CodeAnalysis, ExecutionResult, Step, ValidationRule } from '../course/types';

/** 验证上下文 */
export interface CheckContext {
  code: string;
  starterCode: string;
  result: ExecutionResult;
  /** Worker 内 Python ast 生成的结构分析（依赖 analysis 的规则需要它） */
  analysis?: CodeAnalysis;
  /** 本步骤此前经历过的运行错误类型（由 store 持久化，供 must_experience_error） */
  experiencedErrorTypes?: string[];
  /** 本次运行提交的输入值 */
  inputs?: string[];
  /** 该步骤历史运行观察到的输出集合（去重，供 observed_all_outputs） */
  observedOutputs?: string[];
  /** 该步骤历史运行的 (输入 → 输出) 用例（供 all_cases_pass） */
  observedCases?: { inputs: string[]; output: string }[];
}

/** 单条规则 / 整体求值的结果 */
export interface CheckOutcome {
  passed: boolean;
  /** 未通过时给学生看的第一层通俗解释（课程数据配置，避免机器判定语言） */
  message?: string;
  /** 期望值（人读） */
  expected?: string;
  /** 实际值（人读） */
  actual?: string;
  /** 未通过时的下一步建议（学生语言） */
  suggestion?: string;
  /** 可折叠展示的技术判定详情行（如"检测到 0 个数字变量"） */
  details?: string[];
}

/** 把 stdout 标准化用于比较：去掉首尾空白 */
export function normalizeOutput(stdout: string): string {
  return stdout.replace(/\r\n/g, '\n').trim();
}

/** 求值一条叶子规则，返回是否通过 */
function evalLeaf(rule: ValidationRule, ctx: CheckContext): CheckOutcome {
  switch (rule.type) {
    case 'executed_successfully':
      return {
        passed: ctx.result.status === 'success',
        message: '程序需要成功运行，没有报错。',
      };
    case 'stdout_contains':
      return {
        passed: ctx.result.stdout.includes(rule.text),
        expected: `输出中应包含「${rule.text}」`,
        actual: ctx.result.stdout ? `你的输出：${truncate(ctx.result.stdout, 120)}` : '还没有任何输出',
        message: `输出里没有找到「${rule.text}」。`,
      };
    case 'stdout_equals': {
      const actual = normalizeOutput(ctx.result.stdout);
      return {
        passed: actual === rule.text,
        expected: `期望输出：「${rule.text}」`,
        actual: actual ? `你的输出：「${truncate(actual, 120)}」` : '还没有任何输出',
        message: '输出和要求的文字不完全一致，再对照一下（注意标点、空格、引号都不需要输出）。',
      };
    }
    case 'stdout_differs_from':
      return {
        passed: normalizeOutput(ctx.result.stdout) !== rule.text,
        expected: `输出应该和你修改后的新内容一致（不再是「${rule.text}」）`,
        actual: `你的输出：${truncate(ctx.result.stdout, 120)}`,
        message: `输出还是原来的「${rule.text}」，看起来还没有真正修改内容。`,
      };
    case 'stdout_nonempty':
      return {
        passed: ctx.result.stdout.trim().length > 0,
        message: '程序没有输出任何文字。',
      };
    case 'code_changed':
      return {
        passed: ctx.code.trim() !== ctx.starterCode.trim(),
        message: '代码还没有修改过，先试着改一改再运行。',
      };
    case 'code_matches': {
      let ok = false;
      try {
        ok = new RegExp(rule.pattern).test(ctx.code);
      } catch {
        ok = false;
      }
      return {
        passed: ok,
        message: rule.description,
      };
    }
    case 'code_not_matches': {
      let found = false;
      try {
        found = new RegExp(rule.pattern).test(ctx.code);
      } catch {
        found = false;
      }
      return {
        passed: !found,
        message: rule.description,
        details: found ? [`检测到代码中包含不该出现的写法：${rule.pattern}`] : undefined,
      };
    }
    case 'variable_value_used': {
      let value = '';
      try {
        const m = new RegExp(rule.pattern).exec(ctx.code);
        value = m ? (m[1] ?? '') : '';
      } catch {
        value = '';
      }
      const stdout = normalizeOutput(ctx.result.stdout);
      return {
        passed: value.trim().length > 0 && stdout.includes(value.trim()),
        expected: `变量（如 name）的值「${value.trim() || '？'}」应出现在输出里`,
        actual: stdout ? `你的输出：「${truncate(stdout, 120)}」` : '还没有任何输出',
        message: '变量已经赋值，但它的值没有出现在输出里——试着在 print 里使用这个变量。',
      };
    }
    // ---- AST 结构化规则（基于 Worker 返回的 CodeAnalysis）----
    // message 一律使用课程数据配置的学生语言（rule.description），
    // 技术判定细节（检测到几个变量等）折叠进 details，不在第一层出现。
    case 'assignment_count': {
      const n = ctx.analysis?.assignments.length ?? 0;
      return {
        passed: n >= rule.min,
        expected: `至少 ${rule.min} 个变量`,
        actual: `当前有 ${n} 个变量赋值`,
        message: rule.description,
        details: [`当前检测到 ${n} 个变量赋值`, `需要至少 ${rule.min} 个变量`],
      };
    }
    case 'numeric_variable_count': {
      // 教学语义：数字字面量或计算结果（binop）都算"数字变量"
      const n = (ctx.analysis?.assignments ?? []).filter((a) => isNumericValueKind(a.valueKind)).length;
      return {
        passed: n >= rule.min,
        expected: `至少 ${rule.min} 个数字变量参与计算`,
        actual: `当前有 ${n} 个数字变量`,
        message: rule.description,
        details: [`当前检测到 ${n} 个数字变量`, `需要多个数字变量参与计算`],
      };
    }
    case 'variable_is_numeric': {
      // 找到 names 中任一变量最后一次赋值
      const hit = rule.names
        .map((name) => lastAssignment(ctx.analysis, name))
        .find((a) => a !== undefined);
      const passed = !!hit && isNumericValueKind(hit.valueKind);
      return {
        passed,
        expected: `「${rule.names.join(' / ')}」应保存数字`,
        actual: hit
          ? isNumericValueKind(hit.valueKind)
            ? `「${hit.names.join(', ')}」是数字`
            : hit.valueKind === 'str'
              ? `「${hit.names.join(', ')}」是文字 "${hit.value}"`
              : `「${hit.names.join(', ')}」不是数字`
          : `未找到「${rule.names.join(' / ')}」`,
        message: rule.description,
        details: hit
          ? [
              `变量「${hit.names.join(', ')}」当前保存的是${
                hit.valueKind === 'str' ? `文字 "${hit.value}"（带了引号）` : isNumericValueKind(hit.valueKind) ? '数字' : '其他类型的值'
              }`,
              '数字不加引号，加引号就变成文字了',
            ]
          : [`未找到变量 ${rule.names.join(' / ')} 的赋值`],
      };
    }
    case 'variable_literal_differs': {
      const asg = ctx.analysis?.assignments ?? [];
      const hit = [...asg].reverse().find((a) => a.names.includes(rule.name));
      const passed = !!hit && hit.valueKind === 'num' && hit.value !== rule.value;
      return {
        passed,
        expected: `「${rule.name}」应从 ${rule.value} 改成新数字`,
        actual: hit
          ? hit.valueKind === 'num'
            ? `当前 ${rule.name} = ${hit.value}`
            : `当前 ${rule.name} 不是数字`
          : `未找到「${rule.name}」`,
        message: rule.description,
        details: hit ? [`变量「${rule.name}」当前的值是 ${hit.value}`, `初始值是 ${rule.value}，需要修改`] : [`未找到变量 ${rule.name} 的赋值`],
      };
    }
    case 'uses_operator': {
      const ops = new Set(ctx.analysis?.binopOps ?? []);
      const missing = rule.ops.filter((op) => !ops.has(op));
      return {
        passed: missing.length === 0,
        expected: `计算中用到 ${rule.ops.join('、')}`,
        actual: missing.length ? `缺少：${missing.join('、')}` : `已使用：${rule.ops.join('、')}`,
        message: rule.description,
        details: missing.length ? [`没有检测到运算符：${missing.join('、')}`] : [`已检测到运算符：${rule.ops.join('、')}`],
      };
    }
    case 'has_calculation_chain': {
      const asg = ctx.analysis?.assignments ?? [];
      const first = asg.find(
        (a) => a.valueKind === 'binop' && a.op === rule.op1 && (a.refs ?? []).length > 0,
      );
      const second = first
        ? asg.find(
            (b) =>
              b.valueKind === 'binop' &&
              b.op === rule.op2 &&
              (b.refs ?? []).some((r) => first.names.includes(r)),
          )
        : undefined;
      return {
        passed: !!first && !!second,
        expected: `先算出一个中间结果，再让它参与下一步计算`,
        actual: first
          ? second
            ? `已找到计算链`
            : `有 ${rule.op1} 计算，但没有用 ${rule.op2} 引用它的结果`
          : `没有找到引用变量的 ${rule.op1} 运算赋值`,
        message: rule.description,
        details: [
          first
            ? second
              ? `检测到计算链：${first.names.join(', ')}（${rule.op1}）→ ${second.names.join(', ')}（${rule.op2}）`
              : `检测到 ${rule.op1} 计算（${first.names.join(', ')}），但其结果没有参与 ${rule.op2} 计算`
            : `未检测到引用变量的 ${rule.op1} 运算赋值`,
          '推荐分两步：先算总金额，再算剩余金额',
        ],
      };
    }
    case 'assigned_expression_uses_variables': {
      const asg = ctx.analysis?.assignments ?? [];
      // 存在一个 binop 赋值，其 refs 包含全部指定变量
      const hit = asg.find(
        (a) => a.valueKind === 'binop' && rule.names.every((n) => (a.refs ?? []).includes(n)),
      );
      return {
        passed: !!hit,
        expected: `应有一个计算结果来自 ${rule.names.join(' 和 ')} 的运算`,
        actual: hit
          ? `找到：${hit.names.join(', ')} = ${(hit.refs ?? []).join(` ${hit.op} `)}`
          : '没有找到同时引用这些变量的运算赋值',
        message: rule.description,
        details: hit
          ? [`检测到：${hit.names.join(', ')} = ${(hit.refs ?? []).join(` ${hit.op} `)}`]
          : [`没有检测到同时引用 ${rule.names.join(' 和 ')} 的运算赋值`, '计算结果要由这些变量参与运算得到，不能直接写结果'],
      };
    }
    case 'printed_value_depends_on_expression': {
      const analysis = ctx.analysis;
      const passed = !!analysis && printedDependsOnExpression(analysis);
      return {
        passed,
        expected: 'print 输出的应该是计算得到的变量',
        actual: analysis ? describePrinted(analysis) : '无法分析代码结构',
        message: rule.description,
        details: analysis
          ? [describePrinted(analysis), '输出不能直接写死，要让 Python 计算出来']
          : ['无法分析代码结构'],
      };
    }
    case 'must_experience_error': {
      const experienced = ctx.experiencedErrorTypes ?? [];
      const hit = rule.errorTypes.some((t) => experienced.includes(t));
      return {
        passed: hit,
        expected: `先运行一次会报错的原代码`,
        actual: experienced.length
          ? `已体验过的错误：${experienced.join('、')}`
          : '还没有运行过出错的原代码',
        message: rule.description,
        details: experienced.length
          ? [`已记录的错误体验：${experienced.join('、')}`]
          : ['尚未记录到本步骤的错误体验', '请先运行一次会报错的原代码，观察错误后再修复'],
      };
    }
    case 'stdout_contains_input': {
      const input = ctx.inputs?.[rule.index] ?? '';
      const stdout = normalizeOutput(ctx.result.stdout);
      const passed = input.trim().length > 0 && stdout.includes(input.trim());
      return {
        passed,
        expected: `输出里应包含你输入的第 ${rule.index + 1} 项内容「${input.trim() || '？'}」`,
        actual: stdout ? `你的输出：「${truncate(stdout, 120)}」` : '还没有任何输出',
        message: rule.description,
        details: [`第 ${rule.index + 1} 项输入是「${input.trim() || '（空）'}」`, '程序需要用 input() 读取并输出你输入的内容'],
      };
    }
    case 'stdout_contains_input_plus_one': {
      const raw = ctx.inputs?.[rule.index] ?? '';
      const n = Number(raw.trim());
      const expectedNum = Number.isFinite(n) ? String(n + 1) : '';
      const stdout = normalizeOutput(ctx.result.stdout);
      const passed = expectedNum.length > 0 && stdout.includes(expectedNum);
      return {
        passed,
        expected: `输出里应包含「${expectedNum}」（你输入的年龄 + 1）`,
        actual: stdout ? `你的输出：「${truncate(stdout, 120)}」` : '还没有任何输出',
        message: rule.description,
        details: [`第 ${rule.index + 1} 项输入是「${raw.trim()}」，加 1 后应为 ${expectedNum}`],
      };
    }
    case 'observed_all_outputs': {
      const observed = new Set(ctx.observedOutputs ?? []);
      const missing = rule.texts.filter((t) => !observed.has(normalizeOutput(t)));
      return {
        passed: missing.length === 0,
        expected: `需要分别运行并观察到：${rule.texts.join('、')}`,
        actual: `已观察到：${[...observed].join('、') || '（还没有）'}`,
        message: rule.description,
        details: missing.length
          ? [`还没有观察到：${missing.join('、')}`, '按任务要求修改数据并运行，观察每一种输出']
          : [`已观察到全部：${rule.texts.join('、')}`],
      };
    }
    case 'all_cases_pass': {
      const observed = ctx.observedCases ?? [];
      const failed: string[] = [];
      for (const c of rule.cases) {
        const hit = observed.some(
          (o) => o.inputs[rule.inputIndex] === c.input && normalizeOutput(o.output) === c.output,
        );
        if (!hit) failed.push(`输入 ${c.input} 应输出「${c.output}」`);
      }
      return {
        passed: failed.length === 0,
        expected: `用输入 ${rule.cases.map((c) => c.input).join('、')} 分别验证，输出应分别是 ${rule.cases.map((c) => c.output).join('、')}`,
        actual: failed.length ? `未通过：${failed.join('；')}` : `全部通过：${rule.cases.length} 个用例`,
        message: rule.description,
        details: failed.length ? failed : [`已通过全部 ${rule.cases.length} 个输入用例`],
      };
    }
    case 'all_scenarios_pass': {
      const observed = ctx.observedCases ?? [];
      const failed: string[] = [];
      const passedNames: string[] = [];
      for (const c of rule.cases) {
        const hit = observed.some(
          (o) =>
            c.inputs.every((v, i) => o.inputs[i] === v) &&
            c.mustContain.every((m) => o.output.includes(m)),
        );
        if (hit) passedNames.push(`✓ ${c.inputs.join('/')}`);
        else failed.push(`场景 ${c.inputs.join('/')} 未通过`);
      }
      return {
        passed: failed.length === 0,
        expected: `分别用场景输入运行，输出应包含关键信息（原价、应付、预算差额）`,
        actual: failed.length ? `未通过：${failed.join('；')}` : `全部通过：${rule.cases.length} 个场景`,
        message: rule.description,
        details: failed.length
          ? [...passedNames, ...failed]
          : [...passedNames, `已通过全部 ${rule.cases.length} 个场景`],
      };
    }
    default:
      // 复合规则不应走到这里
      return { passed: false, message: '未知的检查规则' };
  }
}

/**
 * 判断 print 参数是否依赖计算：至少一个 print 参数是变量，
 * 且沿赋值链追溯，该变量的值最终来自含二元运算的表达式。
 * （拦截 print(52)、answer = 52; print(answer) 等硬编码输出）
 */
function printedDependsOnExpression(analysis: CodeAnalysis): boolean {
  const byName = new Map<string, CodeAnalysis['assignments'][number]>();
  for (const a of analysis.assignments) {
    for (const n of a.names) byName.set(n, a);
  }
  const depends = (name: string, seen: Set<string>): boolean => {
    if (seen.has(name)) return false;
    seen.add(name);
    const a = byName.get(name);
    if (!a) return false;
    if (a.valueKind === 'binop') return true;
    if (a.valueKind === 'name') {
      for (const ref of a.refs ?? []) {
        if (depends(ref, seen)) return true;
      }
    }
    return false;
  };
  return analysis.prints.some((p) => {
    if (p.argKind === 'name' && p.argName) return depends(p.argName, new Set());
    // binop 直接作为 print 参数也视为依赖计算
    if (p.argKind === 'binop') return true;
    return false;
  });
}

/** 人读的打印描述（用于反馈） */
function describePrinted(analysis: CodeAnalysis): string {
  const parts = analysis.prints.map((p) => {
    if (p.argKind === 'name') return `print 输出变量 ${p.argName}`;
    if (p.argKind === 'num') return 'print 直接输出了一个数字（硬编码，不是计算）';
    if (p.argKind === 'str') return 'print 输出了一个字符串常量';
    if (p.argKind === 'binop') return 'print 直接输出了一个算式';
    return 'print 输出了一个常量';
  });
  return parts.join('；') || '没有 print';
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

/** 教学语义的"数字变量"：数字字面量赋值，或二元运算计算结果（教学场景中即为数字） */
function isNumericValueKind(kind: string | undefined): boolean {
  return kind === 'num' || kind === 'binop';
}

/** 找某变量最后一次赋值 */
function lastAssignment(analysis: CodeAnalysis | undefined, name: string) {
  return [...(analysis?.assignments ?? [])].reverse().find((a) => a.names.includes(name));
}

/** 求值一条规则（可能是复合规则），返回第一个失败细节或整体通过 */
export function evaluateRule(rule: ValidationRule, ctx: CheckContext): CheckOutcome {
  if (rule.type === 'all') {
    for (const sub of rule.rules) {
      const out = evaluateRule(sub, ctx);
      if (!out.passed) {
        return {
          passed: false,
          message: out.message,
          expected: out.expected,
          actual: out.actual,
          suggestion: out.suggestion,
          details: out.details,
        };
      }
    }
    return { passed: true };
  }
  return evalLeaf(rule, ctx);
}

/**
 * 判断一步是否完成。
 * 若已查看完整答案（hintLevel >= 3）且步骤定义了变式验证，则按变式判定。
 */
export function checkStep(
  step: Step,
  ctx: CheckContext,
  opts: { hintLevelRevealed?: number } = {},
): CheckOutcome {
  const useVariant =
    !!step.variantValidation && (opts.hintLevelRevealed ?? 0) >= 3;
  const rule = useVariant && step.variantValidation ? step.variantValidation : step.validation;
  return evaluateRule(rule, ctx);
}

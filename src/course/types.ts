// 课程数据与验证规则的类型定义。
// 课程内容与界面组件分离：步骤、初始代码、提示、检测规则全部用结构化数据表达。

/**
 * 代码结构分析结果（由 Worker 内可信的 Python ast 分析脚本生成，随执行结果返回）。
 * 用于课程目标的结构化判定（非安全边界）。
 */
export interface CodeAnalysis {
  /** 每个赋值语句：变量名、值类型、字面量、二元运算符、引用的变量 */
  assignments: {
    names: string[];
    valueKind: 'num' | 'str' | 'name' | 'binop' | 'other';
    /** num/str 的字面量（num 为数字，str 为字符串） */
    value?: number | string;
    /** binop 的运算符（如 '*'、'-'） */
    op?: string;
    /** 右侧表达式引用的变量名（name 与 binop 分支） */
    refs?: string[];
  }[];
  /** 每个 print 参数：值类型与引用的变量名 */
  prints: {
    argKind: 'num' | 'str' | 'name' | 'binop' | 'other';
    /** argKind 为 name 时的变量名 */
    argName?: string;
    /** 参数表达式引用的变量名 */
    refs?: string[];
  }[];
  /** 出现的二元运算符（去重、保序） */
  binopOps: string[];
  hasBinop: boolean;
}

/** 运行时状态（标准化后的执行结果） */
export type ExecStatus =
  | 'success' // 程序成功执行完毕
  | 'syntax_error' // 语法错误（含缩进错误）
  | 'runtime_error' // 运行时错误
  | 'timeout' // 超时 / 疑似无限循环
  | 'env_error'; // 执行环境不可用（Pyodide 加载失败、worker 崩溃等）

/** 标准化执行结果结构（第 7 节要求的统一结构） */
export interface ExecutionResult {
  status: ExecStatus;
  /** 标准输出（已按行拼接） */
  stdout: string;
  /** 标准错误输出 */
  stderr: string;
  /** Python 异常类型，如 NameError */
  errorType?: string;
  /** 出错行号（如能解析到） */
  line?: number;
  /** 面向初学者的通俗说明 */
  friendlyMessage?: string;
  /** 下一步建议 */
  suggestion?: string;
  /** 原始技术错误详情（折叠展示用） */
  rawError?: string;
  /** 执行耗时（毫秒） */
  executionTimeMs?: number;
  /** 输出是否被截断（防止超大输出） */
  truncated?: boolean;
  /** 代码结构分析（Worker 内 Python ast 生成；分析失败时可能缺失） */
  analysis?: CodeAnalysis;
}

/**
 * 声明式验证规则。UI 组件不直接写判断逻辑，
 * 而是由 validation/engine.ts 统一求值。
 */
export type ValidationRule =
  | { type: 'executed_successfully' }
  | { type: 'stdout_contains'; text: string }
  | { type: 'stdout_equals'; text: string }
  | { type: 'stdout_differs_from'; text: string }
  | { type: 'stdout_nonempty' }
  | { type: 'code_changed' }
  /** pattern 为 JS 正则表达式字符串，用于文本级代码检查 */
  | { type: 'code_matches'; pattern: string; description: string }
  /** 代码中不得匹配该正则（防硬编码输出等） */
  | { type: 'code_not_matches'; pattern: string; description: string }
  /**
   * 变量参与输出验证：用 pattern（须含一个捕获组）从代码中提取变量值，
   * 要求提取到非空值且该值出现在标准输出里。
   * 用于验证「变量被赋值且其值实际参与了输出」。
   */
  | { type: 'variable_value_used'; pattern: string; description: string }
  // ---- 以下规则基于 Worker 返回的 AST 结构分析（CodeAnalysis）----
  /** 赋值语句数量下限 */
  | { type: 'assignment_count'; min: number; description: string }
  /** 数字字面量赋值的变量数量下限（如 money = 20） */
  | { type: 'numeric_variable_count'; min: number; description: string }
  /** 指定变量（可多个，满足其一即可）保存的是数字而非字符串 */
  | { type: 'variable_is_numeric'; names: string[]; description: string }
  /** 指定变量最后一次数字字面量不等于给定值（用于验证"已修改初始值"） */
  | { type: 'variable_literal_differs'; name: string; value: number; description: string }
  /** 代码中实际出现了这些二元运算符（如 ['*','-']，全部必须出现） */
  | { type: 'uses_operator'; ops: string[]; description: string }
  /** 存在一个赋值，其右侧为二元运算且引用了 names 中的全部变量（如 total = price * count） */
  | { type: 'assigned_expression_uses_variables'; names: string[]; description: string }
  /**
   * 计算链：存在 op1 的二元运算赋值 a（引用变量），
   * 且存在 op2 的二元运算赋值 b（其右侧引用了 a 的结果变量）。
   * 用于验证"乘法结果继续参与减法"这类分步计算结构。
   */
  | { type: 'has_calculation_chain'; op1: string; op2: string; description: string }
  /**
   * 打印值依赖计算：至少一个 print 参数是变量，且沿赋值链追溯，
   * 该变量的值来自包含二元运算的表达式（禁止 print(52) / answer=52; print(answer) 这类硬编码）。
   */
  | { type: 'printed_value_depends_on_expression'; description: string }
  /**
   * 过程验证：要求该步骤此前经历过指定类型的运行错误（如 TypeError），
   * 依据 store 持久化的 experiencedErrorTypes，而非代码分析。
   */
  | { type: 'must_experience_error'; errorTypes: string[]; description: string }
  /** 标准输出包含本次运行提供的第 index 项输入值（验证 input() 被使用） */
  | { type: 'stdout_contains_input'; index: number; description: string }
  /** 标准输出包含"第 index 项输入值转换后的数字 + 1"（如年龄预测） */
  | { type: 'stdout_contains_input_plus_one'; index: number; description: string }
  /** 该步骤曾运行并观察到全部目标输出（用于"三种分支都观察过"的步骤） */
  | { type: 'observed_all_outputs'; texts: string[]; description: string }
  /**
   * 多用例验证：每个用例 (输入 → 输出) 都曾被运行验证过。
   * inputIndex 指定用第几项输入与用例输入比较。
   */
  | { type: 'all_cases_pass'; cases: { input: string; output: string }[]; inputIndex: number; description: string }
  /**
   * 多场景验证（综合项目）：每个场景用多项输入运行，输出须包含全部关键子串
   * （容忍标点/空格差异，避免过度精确匹配）。
   */
  | { type: 'all_scenarios_pass'; cases: { inputs: string[]; mustContain: string[] }[]; description: string }
  | { type: 'all'; rules: ValidationRule[] };

/** 单条渐进提示 */
export interface Hint {
  level: 1 | 2 | 3;
  title: string;
  content: string;
  /** 可选：提示附带的示例代码片段 */
  code?: string;
}

/** 课程中的一步 */
export interface Step {
  id: string;
  title: string;
  /** 一小段讲解（要短） */
  explanation: string;
  /** 当前唯一任务 */
  task: string;
  /** 初始代码 */
  starterCode: string;
  /** 期望行为（人读的说明） */
  expectedBehavior?: string;
  /** 渐进提示，按 level 逐级解锁 */
  hints: Hint[];
  /** 成功时显示的说明 */
  successMessage: string;
  /** 成功时用户刚掌握了什么 */
  learned?: string;
  /** 完成本步的验证规则 */
  validation: ValidationRule;
  /**
   * 查看完整答案（最高级提示）后触发的变式验证。
   * 用户仍须完成一道轻微变化的题目才能算真正完成。
   */
  variantValidation?: ValidationRule;
  /** 查看完整答案后任务文字的轻微变化 */
  variantTask?: string;
  /**
   * 进入变式题后的解题提示（必须使用变式数据或通用结构，不得出现原题数字）。
   * 变式题不提供完整答案（无第 3 级）。
   */
  variantHints?: Hint[];
  /** 按通过的题目（原题 / 变式）生成的完成总结 */
  successSummary?: {
    /** 原题完成总结（如计算过程） */
    original?: string;
    /** 变式完成总结 */
    variant?: string;
    /** 变式总结后的补充说明 */
    variantNote?: string;
  };
  /** 本步运行超时（毫秒），默认 4000 */
  runtimeLimitMs?: number;
  /**
   * 特定错误类型下的自定义通俗解释（覆盖 interpreter 的通用提示）。
   * key 为 Python 异常类型（如 'TypeError'）。
   */
  errorGuidance?: Record<string, { friendlyMessage: string; suggestion?: string }>;
  /**
   * 程序输入声明：本步代码使用 input()，需要用户提供这些输入项。
   * 界面显示"程序输入"区域；输入值与代码一样参与 dirty 判定。
   */
  inputs?: { label: string; placeholder?: string; default?: string }[];
}

/** 一门课 */
export interface Lesson {
  id: string;
  title: string;
  /** 一句话说明本课做什么 */
  summary: string;
  /** 学完本课你能做到什么 */
  objectives: string[];
  chapterId: string;
  steps: Step[];
  /** 综合项目课：步骤显示为"项目进度"，完成时显示项目完成页 */
  isProject?: boolean;
  /** 项目完成页配置（isProject 课时使用） */
  completionPage?: {
    title: string;
    points: string[];
  };
  /** 占位课（即将推出）时不包含 steps */
  comingSoon?: boolean;
}

/** 章节 */
export interface Chapter {
  id: string;
  title: string;
  lessonIds: string[];
}

/** 课程（全部章节与课程） */
export interface Course {
  id: string;
  title: string;
  chapters: Chapter[];
  lessons: Record<string, Lesson>;
}

/** 学习路径上某节课的状态 */
export type LessonStatus = 'completed' | 'learning' | 'locked';

/** 运行反馈状态（面向 UI） */
export type RunFeedbackState =
  | 'not_run'
  | 'running'
  | 'success_correct'
  | 'success_wrong'
  | 'syntax_error'
  | 'runtime_error'
  | 'timeout'
  | 'env_error'
  /** 代码自上次运行后已被修改：结果失效，需重新运行 */
  | 'dirty';

/**
 * 一次运行的完整快照：结果与提交的代码快照绑定，
 * 用于判断"当前代码是否还是上次运行时的代码"（isDirtySinceRun）。
 */
export interface StepRunState {
  /** 本次运行提交的代码原文 */
  submittedCode: string;
  /** 提交代码的哈希（用于与当前编辑器内容比较） */
  submittedCodeHash: string;
  /** 本次运行提交的输入值哈希（输入与代码一样参与 dirty 判定） */
  submittedInputsHash: string;
  /** 运行 id（全局递增，唯一标识一次可信执行） */
  runId: number;
  /** 运行完成时间戳 */
  validatedAt: number;
  /** 本次运行是否通过验证 */
  passed: boolean;
  /** 标准化执行结果 */
  result: ExecutionResult;
  /** 判定详情（含学生语言 message 与技术 details） */
  outcome: import('../validation/engine').CheckOutcome;
}

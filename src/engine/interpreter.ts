import type { CodeAnalysis, ExecStatus, ExecutionResult } from '../course/types';

/**
 * 把 Worker 传来的原始结果（或错误信息）标准化为统一的 ExecutionResult，
 * 并为初学者生成通俗中文解释（保留原始技术细节供折叠展示）。
 */

interface RawWorkerResult {
  status?: string;
  stdout?: string;
  stderr?: string;
  errorType?: string;
  line?: number;
  rawError?: string;
  executionTimeMs?: number;
  truncated?: boolean;
  analysis?: CodeAnalysis;
}

/** 语法类错误 → status 归为 syntax_error */
const SYNTAX_TYPES = new Set(['SyntaxError', 'IndentationError', 'TabError', 'EOFError']);

/** 各类 Python 错误 → 通俗解释 + 下一步建议 */
const FRIENDLY_ERRORS: Record<string, { friendlyMessage: string; suggestion: string }> = {
  SyntaxError: {
    friendlyMessage: '语法错误：Python 没看懂这句话。常见原因：引号或括号没有配对、中英文标点混用。',
    suggestion: '检查引号是不是英文的 " "，括号是否成对出现，比如 print("你好")。',
  },
  IndentationError: {
    friendlyMessage: '缩进问题：Python 用行首的空格来表示代码的层级，你的空格数量不整齐。',
    suggestion: '让同一层级的代码行首空格数量保持一致（目前第一课通常不需要缩进）。',
  },
  TabError: {
    friendlyMessage: '缩进混用了空格和 Tab，Python 会混淆。',
    suggestion: '统一只用空格或只用 Tab 来缩进。',
  },
  EOFError: {
    friendlyMessage: '代码不完整：括号或引号没有闭合，Python 还没读完就结束了。',
    suggestion: '检查每一对引号 " 和括号 ( ) 是否都有开头和结尾。',
  },
  NameError: {
    friendlyMessage: '名字未定义：你使用了一个还没定义的名字。',
    suggestion: '检查名字是否拼写一致，例如 name 和 Name 是不同的；变量要先赋值再使用。',
  },
  TypeError: {
    friendlyMessage: '类型错误：把不同类型的东西混在一起了（比如把数字和文字直接相加）。',
    suggestion: '看看是不是像 print("你好，" + name + "！") 这样拼接时，有一边不是文字。',
  },
  ValueError: {
    friendlyMessage: '值错误：输入的内容不能转换成要求的类型。比如「十八」不是一串数字，Python 不知道该怎么把它变成整数。',
    suggestion: '检查输入的内容是不是一串数字，例如 18；把内容改成数字后再运行。',
  },
  ZeroDivisionError: {
    friendlyMessage: '除零错误：程序试图用一个数除以 0，这在数学上没有意义。',
    suggestion: '检查除法运算右边的数是不是可能为 0。',
  },
  IndexError: {
    friendlyMessage: '下标越界：程序想取一个不存在的“第 N 个”元素。',
    suggestion: '检查取元素时的编号是否超出了范围（编号从 0 开始）。',
  },
  KeyError: {
    friendlyMessage: '键不存在：程序想从一个容器里取一个不存在的名字。',
    suggestion: '检查取用的名字是否和存放时一致。',
  },
  AttributeError: {
    friendlyMessage: '属性不存在：程序调用了一个对象没有的东西。',
    suggestion: '检查调用方法的名字是否拼写正确。',
  },
  RecursionError: {
    friendlyMessage: '递归太深：程序不断调用自己，停不下来。',
    suggestion: '检查递归是否缺少“出口”条件（目前第一课一般不会遇到）。',
  },
  MemoryError: {
    friendlyMessage: '内存不足：程序占用了太多内存。',
    suggestion: '检查是否有不断生成新内容的循环（目前第一课一般不会遇到）。',
  },
  SystemExit: {
    friendlyMessage: '程序调用了 exit() 主动结束。',
    suggestion: '目前不需要使用 exit()，删掉它再试试。',
  },
  KeyboardInterrupt: {
    friendlyMessage: '程序运行被中断。',
    suggestion: '重新点击「运行代码」再试一次。',
  },
  InputEOF: {
    friendlyMessage: '程序需要读取更多输入，但「程序输入」里没有足够的输入项。',
    suggestion: '检查「程序输入」区域的输入项数量，把需要的输入填满后再运行。',
  },
};

export function classifyErrorType(errorType?: string): ExecStatus {
  if (!errorType) return 'runtime_error';
  if (SYNTAX_TYPES.has(errorType)) return 'syntax_error';
  return 'runtime_error';
}

/** 从原始错误里提取行号 */
export function extractLineFromError(rawError?: string): number | undefined {
  if (!rawError) return undefined;
  const lines = [...rawError.matchAll(/line\s+(\d+)/g)];
  if (lines.length) return Number(lines[lines.length - 1][1]);
  return undefined;
}

export function normalizeResult(raw: RawWorkerResult): ExecutionResult {
  const stdout = String(raw.stdout ?? '');
  const stderr = String(raw.stderr ?? '');
  const truncated = !!raw.truncated;

  // 环境错误（worker 未就绪等）
  if (raw.status === 'env_error') {
    return {
      status: 'env_error',
      stdout,
      stderr,
      friendlyMessage: raw.rawError ? String(raw.rawError) : 'Python 运行环境还没有准备好，请稍后再试。',
      rawError: raw.rawError,
    };
  }

  if (raw.status === 'error') {
    const errorType = raw.errorType || 'Error';
    const line = raw.line ?? extractLineFromError(raw.rawError);
    const info = FRIENDLY_ERRORS[errorType];
    const status = classifyErrorType(errorType);
    return {
      status,
      stdout,
      stderr,
      errorType,
      line,
      friendlyMessage:
        info?.friendlyMessage ?? `程序运行时报错了（${errorType}）。别担心，报错是学习的一部分，我们一步步来。`,
      suggestion: info?.suggestion ?? '看看错误详情里提示的位置，对照修改后再运行。',
      rawError: raw.rawError,
      executionTimeMs: raw.executionTimeMs,
      truncated,
      analysis: raw.analysis,
    };
  }

  // 成功
  return {
    status: 'success',
    stdout,
    stderr,
    executionTimeMs: raw.executionTimeMs,
    truncated,
    analysis: raw.analysis,
  };
}

/** 主线程生成的超时结果 */
export function makeTimeoutResult(limitMs: number, partialStdout = ''): ExecutionResult {
  return {
    status: 'timeout',
    stdout: partialStdout,
    stderr: '',
    friendlyMessage: '程序运行时间过长，可能是出现了无限循环（比如 while True: 没有出口）。',
    suggestion: '检查有没有 while True 这样的循环，试着给循环加一个停止条件。',
    rawError: `运行超过 ${limitMs}ms，已强制停止。`,
  };
}

/** 主线程生成的 worker 崩溃结果 */
export function makeEnvErrorResult(message?: string): ExecutionResult {
  return {
    status: 'env_error',
    stdout: '',
    stderr: '',
    friendlyMessage: 'Python 运行环境出了点问题，请刷新页面后重试。',
    rawError: message,
  };
}

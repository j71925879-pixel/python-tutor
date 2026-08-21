import { describe, it, expect } from 'vitest';
import {
  classifyErrorType,
  extractLineFromError,
  makeEnvErrorResult,
  makeTimeoutResult,
  normalizeResult,
} from '../src/engine/interpreter';

describe('normalizeResult', () => {
  it('成功结果标准化', () => {
    const r = normalizeResult({ status: 'success', stdout: '你好\n', stderr: '', executionTimeMs: 5 });
    expect(r.status).toBe('success');
    expect(r.stdout).toBe('你好\n');
    expect(r.executionTimeMs).toBe(5);
  });

  it('语法错误归类为 syntax_error 并带中文解释', () => {
    const r = normalizeResult({
      status: 'error',
      errorType: 'SyntaxError',
      rawError: 'File "<exec>", line 3\n  print("x")\n        ^\nSyntaxError: unexpected EOF while parsing',
    });
    expect(r.status).toBe('syntax_error');
    expect(r.line).toBe(3);
    expect(r.friendlyMessage).toContain('语法错误');
    expect(r.rawError).toContain('SyntaxError');
  });

  it('运行时错误归类为 runtime_error，NameError 有通俗说明', () => {
    const r = normalizeResult({ status: 'error', errorType: 'NameError', rawError: "line 2, in <module>\nNameError: name 'x' is not defined" });
    expect(r.status).toBe('runtime_error');
    expect(r.friendlyMessage).toContain('名字未定义');
    expect(r.suggestion).toBeTruthy();
  });

  it('未知错误类型给出通用提示而非原始文本', () => {
    const r = normalizeResult({ status: 'error', errorType: 'WeirdError', rawError: 'stack...' });
    expect(r.status).toBe('runtime_error');
    expect(r.friendlyMessage).toContain('报错');
    expect(r.friendlyMessage).not.toBe('stack...');
  });

  it('环境错误直接透传', () => {
    const r = normalizeResult({ status: 'env_error' });
    expect(r.status).toBe('env_error');
  });
});

describe('错误分类与行号', () => {
  it('缩进错误属于语法类', () => {
    expect(classifyErrorType('IndentationError')).toBe('syntax_error');
    expect(classifyErrorType('TabError')).toBe('syntax_error');
    expect(classifyErrorType('ValueError')).toBe('runtime_error');
  });

  it('从 traceback 提取行号（取最内层）', () => {
    const raw = 'File "<exec>", line 1, in <module>\nFile "<exec>", line 7, in f\nNameError';
    expect(extractLineFromError(raw)).toBe(7);
  });
});

describe('超时与环境错误结果', () => {
  it('超时结果提示疑似无限循环', () => {
    const r = makeTimeoutResult(4000);
    expect(r.status).toBe('timeout');
    expect(r.friendlyMessage).toContain('无限循环');
    expect(r.rawError).toContain('4000ms');
  });

  it('环境错误结果', () => {
    const r = makeEnvErrorResult('boom');
    expect(r.status).toBe('env_error');
    expect(r.rawError).toBe('boom');
  });
});

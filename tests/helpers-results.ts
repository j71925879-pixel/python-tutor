import type { ExecutionResult } from '../src/course/types';

export function success(stdout: string): ExecutionResult {
  return { status: 'success', stdout, stderr: '' };
}

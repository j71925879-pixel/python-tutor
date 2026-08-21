import type { ExecutionResult } from '../src/course/types';
import type { IRunner, RunnerStatus } from '../src/engine/runner';

export type { ExecutionResult };

/** 可编程的假执行器：测试时按代码内容返回预设结果 */
export class FakeRunner implements IRunner {
  respond: (code: string) => ExecutionResult;

  constructor(respond: (code: string) => ExecutionResult) {
    this.respond = respond;
  }

  getStatus(): RunnerStatus {
    return 'ready';
  }

  onStatusChange(_cb: (s: RunnerStatus) => void): () => void {
    return () => {};
  }

  async run(code: string): Promise<ExecutionResult> {
    return this.respond(code);
  }
}

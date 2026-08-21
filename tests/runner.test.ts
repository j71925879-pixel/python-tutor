import { describe, it, expect, vi, afterEach } from 'vitest';
import { PythonRunner } from '../src/engine/runner';

type MsgHandler = (e: { data: unknown }) => void;

/** 假 Worker：可编程地响应 init / run，并回显 runId/generation */
class FakeWorker {
  posted: { type: string; code?: string; runId?: number; generation?: number; maxStdout?: number }[] = [];
  lastRun: { runId: number; generation: number; code: string } | null = null;
  terminated = false;
  private listeners: Record<string, MsgHandler[]> = {};
  /** 每次 postMessage 后的行为注入点（由测试配置）。
   *  reply(result, overrides?) 自动附带正确 runId/generation；overrides 可模拟伪造消息。 */
  behavior: {
    init?: () => void;
    run?: (code: string, reply: (result: unknown, overrides?: { runId?: number; generation?: number }) => void) => void;
  } = {};

  addEventListener(type: string, cb: MsgHandler) {
    (this.listeners[type] ??= []).push(cb);
  }
  removeEventListener(type: string, cb: MsgHandler) {
    this.listeners[type] = (this.listeners[type] ?? []).filter((c) => c !== cb);
  }
  postMessage(msg: { type: string; code?: string; runId?: number; generation?: number }) {
    this.posted.push(msg as never);
    if (this.terminated) return;
    if (msg.type === 'init') {
      setTimeout(() => this.behavior.init?.(), 0);
    } else if (msg.type === 'run') {
      const runId = msg.runId ?? -1;
      const generation = msg.generation ?? -1;
      this.lastRun = { runId, generation, code: msg.code ?? '' };
      setTimeout(
        () =>
          this.behavior.run?.(msg.code ?? '', (result, overrides) => {
            this.emit({
              data: {
                type: 'result',
                runId: overrides?.runId ?? runId,
                generation: overrides?.generation ?? generation,
                result,
              },
            });
          }),
        0,
      );
    }
  }
  emit(e: { data: unknown }) {
    for (const cb of this.listeners['message'] ?? []) cb(e);
  }
  emitError() {
    for (const cb of this.listeners['error'] ?? []) (cb as unknown as (e: unknown) => void)({});
  }
  terminate() {
    this.terminated = true;
  }
}

function makeRunner(workers: FakeWorker[]) {
  return new PythonRunner({
    workerFactory: () => {
      const w = workers.shift();
      if (!w) throw new Error('测试用完了所有假 Worker');
      return w as unknown as Worker;
    },
    initTimeoutMs: 2000,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PythonRunner：与 Worker 的通信与超时保护', () => {
  it('正常路径：初始化后运行并返回标准化成功结果（run 消息携带 runId/generation）', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    w.behavior.run = (_code, reply) =>
      reply({ status: 'success', stdout: 'Hello, World!', stderr: '', executionTimeMs: 3 });

    const runner = makeRunner([w]);
    const result = await runner.run('print("Hello, World!")');
    expect(result.status).toBe('success');
    expect(result.stdout).toBe('Hello, World!');
    const runMsg = w.posted.find((p) => p.type === 'run')!;
    expect(typeof runMsg.runId).toBe('number');
    expect(typeof runMsg.generation).toBe('number');
    expect(runner.getStatus()).toBe('ready');
  });

  it('runId 不匹配的伪造消息被丢弃，真实结果正常接收', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    w.behavior.run = (_code, reply) => {
      // 先发一条结构完全合法但 runId 错误的伪造消息，再发真实结果
      reply({ status: 'success', stdout: '伪造成功', stderr: '' }, { runId: 99999 });
      reply({ status: 'success', stdout: '真实结果', stderr: '' });
    };

    const runner = makeRunner([w]);
    const result = await runner.run('print(1)');
    expect(result.stdout).toBe('真实结果');
    expect(result.status).toBe('success');
  });

  it('generation 不匹配的旧实例消息被丢弃', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    w.behavior.run = (_code, reply) => {
      reply({ status: 'success', stdout: '旧世代伪造', stderr: '' }, { generation: -1 });
      reply({ status: 'success', stdout: '本世代真实', stderr: '' });
    };

    const runner = makeRunner([w]);
    const result = await runner.run('print(1)');
    expect(result.stdout).toBe('本世代真实');
  });

  it('伪造 runId 消息不影响下一次运行', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    w.behavior.run = (_code, reply) => {
      // 只回伪造消息（结构合法、runId 错误）→ 本次应超时
      reply({ status: 'success', stdout: '伪造成功', stderr: '' }, { runId: 424242 });
    };

    const runner = makeRunner([w]);
    const r1 = await runner.run('while True: pass', { timeoutMs: 50 });
    expect(r1.status).toBe('timeout');
    expect(w.terminated).toBe(true);

    // 下一次运行：新 Worker 正常回复
    const w2 = new FakeWorker();
    w2.behavior.init = () => w2.emit({ data: { type: 'ready' } });
    w2.behavior.run = (_c, reply) => reply({ status: 'success', stdout: '正常' });
    const runner2 = makeRunner([w2]);
    const r2 = await runner2.run('print("正常")');
    expect(r2.status).toBe('success');
    expect(r2.stdout).toBe('正常');
  });

  it('初始化失败（fatal）：返回环境错误结果', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'fatal', error: 'Pyodide 加载失败' } });

    const runner = makeRunner([w]);
    const result = await runner.run('print(1)');
    expect(result.status).toBe('env_error');
  });

  it('超时保护：Worker 无响应时终止并返回 timeout（疑似无限循环）', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    // 故意不回 run 结果

    const runner = makeRunner([w]);
    const result = await runner.run('while True: pass', { timeoutMs: 60 });
    expect(result.status).toBe('timeout');
    expect(result.friendlyMessage).toContain('无限循环');
    expect(w.terminated).toBe(true);
    // 状态复位，可以再次运行
    expect(runner.getStatus()).toBe('idle');
  });

  it('运行期 Worker 抛错（onerror）：返回环境错误', async () => {
    const w = new FakeWorker();
    w.behavior.init = () => w.emit({ data: { type: 'ready' } });
    w.behavior.run = () => {
      w.emitError();
    };

    const runner = makeRunner([w]);
    const result = await runner.run('print(1)');
    expect(result.status).toBe('env_error');
  });

  it('超时后再次运行会自动重建 Worker', async () => {
    const w1 = new FakeWorker();
    w1.behavior.init = () => w1.emit({ data: { type: 'ready' } });
    const w2 = new FakeWorker();
    w2.behavior.init = () => w2.emit({ data: { type: 'ready' } });
    w2.behavior.run = (_c, reply) => reply({ status: 'success', stdout: 'ok' });

    const workers: FakeWorker[] = [w1, w2];
    const runner = new PythonRunner({
      workerFactory: () => {
        const w = workers.shift();
        if (!w) throw new Error('测试用完了所有假 Worker');
        return w as unknown as Worker;
      },
      initTimeoutMs: 2000,
    });

    const r1 = await runner.run('while True: pass', { timeoutMs: 40 });
    expect(r1.status).toBe('timeout');
    expect(w1.terminated).toBe(true);

    const r2 = await runner.run('print("ok")');
    expect(r2.status).toBe('success');
    expect(w2.terminated).toBe(false);
  });
});

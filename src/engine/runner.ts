import type { CodeAnalysis, ExecutionResult } from '../course/types';
import { makeEnvErrorResult, makeTimeoutResult, normalizeResult } from './interpreter';

export type RunnerStatus = 'idle' | 'loading' | 'ready' | 'running' | 'error';

/** 执行器公共接口（便于测试注入假实现） */
export interface IRunner {
  run(code: string, opts?: { timeoutMs?: number; inputs?: string[] }): Promise<ExecutionResult>;
  getStatus(): RunnerStatus;
  onStatusChange(cb: (s: RunnerStatus) => void): () => void;
}

/** 与 Worker 通信的原始结果（主线程侧的严格校验用） */
interface WorkerResultMessage {
  type: 'result';
  /** 运行 id：必须与当前 run 匹配，否则视为伪造/过期消息 */
  runId?: number;
  /** Worker 实例世代：必须与当前实例匹配，terminate 后旧实例消息失效 */
  generation?: number;
  result: {
    status?: string;
    stdout?: string;
    stderr?: string;
    errorType?: string;
    line?: number;
    rawError?: string;
    executionTimeMs?: number;
    truncated?: boolean;
    analysis?: CodeAnalysis;
  };
}

/**
 * 严格校验 Worker 消息：结构类型 + 运行 id + Worker 世代三重校验。
 * - 结构：{ type:'result', result:{...} } 且字段类型正确；
 * - runId：必须等于当前 run 的 id（旧 run / 伪造消息被丢弃）；
 * - generation：必须等于当前 Worker 实例的世代（terminate 后旧实例消息失效）。
 * 主线程验证的是「消息确实由本次可信执行路径生成」：即便攻击者构造出
 * 结构完全合法的消息，runId/generation 也无法伪造（只有真实执行流程持有）。
 */
function isValidResultMessage(
  msg: unknown,
  expectedRunId: number,
  expectedGeneration: number,
): msg is WorkerResultMessage {
  if (!msg || typeof msg !== 'object') return false;
  const m = msg as Record<string, unknown>;
  if (m.type !== 'result') return false;
  if (typeof m.runId !== 'number' || m.runId !== expectedRunId) return false;
  if (typeof m.generation !== 'number' || m.generation !== expectedGeneration) return false;
  const r = m.result;
  if (!r || typeof r !== 'object') return false;
  const res = r as Record<string, unknown>;
  if (res.status !== undefined && typeof res.status !== 'string') return false;
  if (res.status !== undefined && !['success', 'error', 'env_error'].includes(res.status)) return false;
  if (res.stdout !== undefined && typeof res.stdout !== 'string') return false;
  if (res.stderr !== undefined && typeof res.stderr !== 'string') return false;
  if (res.errorType !== undefined && typeof res.errorType !== 'string') return false;
  if (res.line !== undefined && typeof res.line !== 'number') return false;
  if (res.rawError !== undefined && typeof res.rawError !== 'string') return false;
  if (res.executionTimeMs !== undefined && typeof res.executionTimeMs !== 'number') return false;
  if (res.truncated !== undefined && typeof res.truncated !== 'boolean') return false;
  // analysis 允许为 object 或 null（语法错误等场景分析失败时为 null）
  if (res.analysis !== undefined && res.analysis !== null && typeof res.analysis !== 'object') return false;
  return true;
}

/**
 * Python 执行器（主线程侧）。
 * 负责管理 Worker 生命周期：惰性启动、运行、超时终止、崩溃恢复。
 * 无限循环防护：超时后直接 terminate Worker，下次运行自动重建。
 */
export class PythonRunner implements IRunner {
  private worker: Worker | null = null;
  private status: RunnerStatus = 'idle';
  private initPromise: Promise<void> | null = null;
  private statusListeners = new Set<(s: RunnerStatus) => void>();
  /** 串行化运行：同一时刻只允许一个 run */
  private chain: Promise<unknown> = Promise.resolve();
  /** 供测试注入假的 Worker 工厂 */
  private workerFactory: () => Worker;
  private initTimeoutMs: number;
  /** 运行 id：每次 run 递增，唯一标识一次可信执行 */
  private nextRunId = 0;
  /** Worker 实例世代：每次重建 Worker 递增，terminate 后旧实例消息失效 */
  private nextGeneration = 0;

  constructor(opts: { workerFactory?: () => Worker; initTimeoutMs?: number } = {}) {
    // worker.js 是 public/ 下的静态资源；用 BASE_URL 拼接以支持部署在子路径
    this.workerFactory =
      opts.workerFactory ??
      (() => new Worker(import.meta.env.BASE_URL + 'worker.js', { type: 'classic' }));
    this.initTimeoutMs = opts.initTimeoutMs ?? 30000;
  }

  getStatus(): RunnerStatus {
    return this.status;
  }

  onStatusChange(cb: (s: RunnerStatus) => void): () => void {
    this.statusListeners.add(cb);
    return () => this.statusListeners.delete(cb);
  }

  private setStatus(s: RunnerStatus) {
    if (this.status === s) return;
    this.status = s;
    for (const cb of this.statusListeners) cb(s);
  }

  /** 确保 Worker 存在且 Pyodide 已就绪 */
  private ensureReady(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    if (this.status === 'ready' && this.worker) return Promise.resolve();

    this.setStatus('loading');
    // 新的 Worker 实例 → 新的世代
    this.nextGeneration += 1;
    const generation = this.nextGeneration;
    let worker: Worker;
    try {
      worker = this.workerFactory();
    } catch (e) {
      this.setStatus('error');
      return Promise.reject(e);
    }
    this.worker = worker;

    this.initPromise = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup();
        terminateWorker(worker);
        this.worker = null;
        this.initPromise = null;
        this.setStatus('error');
        reject(new Error('Python 运行环境加载超时'));
      }, this.initTimeoutMs);

      const onMessage = (e: MessageEvent) => {
        const msg = e.data;
        if (msg?.type === 'ready') {
          cleanup();
          this.setStatus('ready');
          resolve();
        } else if (msg?.type === 'fatal') {
          cleanup();
          terminateWorker(worker);
          this.worker = null;
          this.initPromise = null;
          this.setStatus('error');
          reject(new Error(String(msg.error || 'Pyodide 初始化失败')));
        }
      };
      const onError = (e: ErrorEvent) => {
        cleanup();
        terminateWorker(worker);
        this.worker = null;
        this.initPromise = null;
        this.setStatus('error');
        reject(new Error(e.message || 'Worker 启动失败'));
      };
      const cleanup = () => {
        clearTimeout(timer);
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage({ type: 'init', generation });
    });

    return this.initPromise;
  }

  /**
   * 运行一段 Python 代码，返回标准化结果。
   * 超时（默认 4000ms）会终止 Worker 并按 timeout 处理。
   */
  run(code: string, opts: { timeoutMs?: number; inputs?: string[] } = {}): Promise<ExecutionResult> {
    const timeoutMs = opts.timeoutMs ?? 4000;
    const task = this.chain.then(() => this.runOnce(code, timeoutMs, opts.inputs ?? []));
    // 保证链上错误不会卡死后续运行
    this.chain = task.catch(() => undefined);
    return task;
  }

  private runOnce(code: string, timeoutMs: number, inputs: string[]): Promise<ExecutionResult> {
    return new Promise<ExecutionResult>((resolve) => {
      this.ensureReady()
        .then(() => {
          const worker = this.worker;
          if (!worker || this.status !== 'ready') {
            resolve(makeEnvErrorResult('Python 运行环境不可用'));
            return;
          }
          this.setStatus('running');

          const runId = ++this.nextRunId;
          const generation = this.nextGeneration;

          let settled = false;
          const finish = (r: ExecutionResult) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            worker.removeEventListener('message', onMessage);
            worker.removeEventListener('error', onError);
            this.setStatus('ready');
            resolve(r);
          };

          const timer = setTimeout(() => {
            // 超时：终止 Worker（唯一能打断同步死循环的方式），下次运行自动重建
            terminateWorker(worker);
            this.worker = null;
            this.initPromise = null;
            this.setStatus('idle');
            resolve(makeTimeoutResult(timeoutMs));
          }, timeoutMs);

          const onMessage = (e: MessageEvent) => {
            const msg = e.data;
            // 三重校验：结构 + runId + Worker 世代。
            // 结构完全合法但 runId/世代不匹配的消息（伪造/过期）一律丢弃。
            if (!isValidResultMessage(msg, runId, generation)) return;
            finish(normalizeResult(msg.result));
          };
          const onError = () => {
            terminateWorker(worker);
            this.worker = null;
            this.initPromise = null;
            this.setStatus('idle');
            resolve(makeEnvErrorResult('Worker 运行异常'));
          };

          worker.addEventListener('message', onMessage);
          worker.addEventListener('error', onError);
          worker.postMessage({ type: 'run', code, runId, generation, maxStdout: 20000, inputs });
        })
        .catch((e) => {
          resolve(makeEnvErrorResult(String((e as Error).message || e)));
        });
    });
  }

  /** 释放资源（页面卸载时调用） */
  dispose() {
    if (this.worker) {
      terminateWorker(this.worker);
      this.worker = null;
    }
    this.initPromise = null;
    this.statusListeners.clear();
    this.setStatus('idle');
  }
}

function terminateWorker(w: Worker) {
  try {
    w.terminate();
  } catch {
    /* 忽略 */
  }
}

/** 全局单例 */
export const defaultRunner = new PythonRunner();

import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RunFeedbackState, StepRunState } from '../course/types';
import { course, getLesson, lessonsInOrder } from '../course';
import { checkStep, normalizeOutput } from '../validation/engine';
import { defaultRunner, type IRunner, type RunnerStatus } from '../engine/runner';
import { hashCode } from '../lib/hash';
import { deriveFeedback, isLessonCompleted, isStepUnlocked } from './selectors';

/**
 * 持久化 schema 版本。迁移策略见 createCourseStore 的 migrate/merge：
 * - 旧版本（0-2）→ 当前：字段级合并，缺失补默认；
 * - 未知未来版本（> 当前）：不迁移、不应用（避免把不兼容数据当当前版本）；
 * - 损坏 JSON：zustand persist 解析失败时安全回退默认状态。
 */
export const PERSIST_VERSION = 5;

/** 持久化到 localStorage 的字段；瞬态字段（运行中状态）不落盘 */
interface PersistedState {
  currentLessonId: string;
  currentStepIndex: number;
  codeByStep: Record<string, string>;
  /** 当前代码是否通过（live：与最近一次运行的代码快照一致且通过） */
  passedSteps: Record<string, boolean>;
  /** 曾经通过（历史完成记录与解锁门控，只增不减） */
  everValidated: Record<string, boolean>;
  /** 每步已解锁的最高提示等级 */
  revealedHints: Record<string, number>;
  /** 每步经历过的运行错误类型（如步骤 4 的 TypeError 体验），用于 must_experience_error */
  experiencedErrorTypesByStep: Record<string, string[]>;
  /** 每课最后访问的步骤索引（复习返回时保留位置） */
  lastStepByLesson: Record<string, number>;
  /** 每步最近一次运行的完整快照（代码 + 结果绑定，用于 dirty 判断与结果恢复） */
  runsByStep: Record<string, StepRunState | null>;
  /** 每步的程序输入值（input() 使用；与代码一样参与 dirty 判定） */
  inputsByStep: Record<string, string[]>;
  /** 每步历史运行观察到的输出集合（去重，供 observed_all_outputs） */
  observedOutputsByStep: Record<string, string[]>;
  /** 每步历史运行的 (输入 → 输出) 用例（供 all_cases_pass / all_scenarios_pass） */
  observedCasesByStep: Record<string, { inputs: string[]; output: string }[]>;
  /** 每步尝试运行次数（用于试玩记录导出） */
  runCountByStep: Record<string, number>;
  /** 每课累计停留耗时（毫秒，用于试玩记录导出；从本轮起记录） */
  lessonElapsedMsByLesson: Record<string, number>;
  /** 欢迎层是否已关闭（避免每次刷新都出现） */
  welcomeDismissed?: boolean;
  /** 运行 id 计数器（唯一标识一次可信执行） */
  nextRunId: number;
}

export interface CourseState extends PersistedState {
  // 瞬态
  runnerStatus: RunnerStatus;
  running: boolean;
  runFeedback: RunFeedbackState;
  drawerOpen: boolean;
  /** 当前课程进入时间（用于结算每课耗时） */
  lessonVisitStartedAt?: number;

  // actions
  setCurrentLesson: (lessonId: string) => void;
  setCurrentStep: (index: number) => void;
  setCode: (stepId: string, code: string) => void;
  setInputs: (stepId: string, values: string[]) => void;
  runCurrent: () => Promise<void>;
  resetCurrent: () => void;
  revealHint: (stepId: string, level: number) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  goNextStep: () => void;
  goNextLesson: () => void;
  setRunnerStatus: (s: RunnerStatus) => void;
  /** 关闭欢迎层（持久化，不再自动弹出） */
  dismissWelcome: () => void;
  /** 重置试玩进度：只清除本产品自己的 localStorage 数据（不用 localStorage.clear） */
  resetTrialProgress: () => void;
}

export type CourseStore = UseBoundStore<StoreApi<CourseState>>;

function inputsHash(values: string[]): string {
  return hashCode(values.join('\u0000'));
}

/** 结算当前课程的停留耗时（毫秒）；无开始记录返回 0 */
function settleVisit(st: CourseState): number {
  if (typeof st.lessonVisitStartedAt === 'number') {
    return Math.max(0, Date.now() - st.lessonVisitStartedAt);
  }
  return 0;
}

/** 运行快照是否与当前代码 + 输入一致（代码或输入任一变化即不匹配） */
function runMatchesCurrent(st: CourseState, stepId: string): boolean {
  const run = st.runsByStep[stepId];
  if (!run) return false;
  const codeHash = hashCode(st.codeByStep[stepId] ?? '');
  const inHash = inputsHash(st.inputsByStep[stepId] ?? []);
  return run.submittedCodeHash === codeHash && run.submittedInputsHash === inHash;
}

/**
 * 某步骤当前的反馈状态：
 * - 无运行记录 → not_run；
 * - 当前代码或输入与上次提交不一致（isDirtySinceRun）→ dirty；
 * - 否则按上次运行结果与通过状态推导。
 */
export function feedbackForStep(st: CourseState, stepId: string): RunFeedbackState {
  const run = st.runsByStep[stepId];
  if (!run) return 'not_run';
  if (!runMatchesCurrent(st, stepId)) return 'dirty';
  return deriveFeedback(run.result, run.passed);
}

/** 当前代码或输入是否自上次运行后被修改 */
export function isStepDirty(st: CourseState, stepId: string): boolean {
  const run = st.runsByStep[stepId];
  if (!run) return false;
  return !runMatchesCurrent(st, stepId);
}

/** 所有步骤的初始代码 */
function initialCodeByStep(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const lesson of Object.values(course.lessons)) {
    for (const step of lesson.steps) map[step.id] = step.starterCode;
  }
  return map;
}

function buildActions(set: (fn: (s: CourseState) => Partial<CourseState>) => void, get: () => CourseState, runner: IRunner) {
  return {
    setCurrentLesson: (lessonId: string) => {
      const lesson = getLesson(lessonId);
      if (!lesson) return;
      const st = get();
      // 结算上一个课程的停留耗时
      const elapsed = settleVisit(st);
      const prevLessonId = st.currentLessonId;
      // 复习返回时保留该课上次访问的步骤；未访问过则从第 1 步开始
      const index = st.lastStepByLesson[lessonId] ?? 0;
      const targetStepId = lesson.steps[index]?.id;
      set(() => ({
        currentLessonId: lessonId,
        currentStepIndex: index,
        runFeedback: targetStepId ? feedbackForStep(st, targetStepId) : 'not_run',
        running: false,
        lessonVisitStartedAt: Date.now(),
        lessonElapsedMsByLesson: {
          ...st.lessonElapsedMsByLesson,
          [prevLessonId]: (st.lessonElapsedMsByLesson[prevLessonId] ?? 0) + elapsed,
        },
      }));
    },

    setCurrentStep: (index: number) => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      if (!lesson || lesson.comingSoon) return;
      if (index < 0 || index >= lesson.steps.length) return;
      if (!isStepUnlocked(lesson, index, st.everValidated)) return;
      const targetId = lesson.steps[index].id;
      set(() => ({
        currentStepIndex: index,
        lastStepByLesson: { ...st.lastStepByLesson, [st.currentLessonId]: index },
        running: false,
        runFeedback: st.running ? 'running' : feedbackForStep(st, targetId),
      }));
    },

    setCode: (stepId: string, code: string) => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      const isCurrent = lesson?.steps[st.currentStepIndex]?.id === stepId;
      const next = { ...st, codeByStep: { ...st.codeByStep, [stepId]: code } };
      const matches = runMatchesCurrent(next, stepId);
      const run = st.runsByStep[stepId];
      set(() => ({
        codeByStep: next.codeByStep,
        passedSteps: { ...st.passedSteps, [stepId]: matches && run ? run.passed : false },
        runFeedback: isCurrent ? feedbackForStep(next, stepId) : st.runFeedback,
      }));
    },

    setInputs: (stepId: string, values: string[]) => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      const isCurrent = lesson?.steps[st.currentStepIndex]?.id === stepId;
      const next = { ...st, inputsByStep: { ...st.inputsByStep, [stepId]: values } };
      const matches = runMatchesCurrent(next, stepId);
      const run = st.runsByStep[stepId];
      set(() => ({
        inputsByStep: next.inputsByStep,
        passedSteps: { ...st.passedSteps, [stepId]: matches && run ? run.passed : false },
        runFeedback: isCurrent ? feedbackForStep(next, stepId) : st.runFeedback,
      }));
    },

    runCurrent: async () => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      if (!lesson || lesson.comingSoon) return;
      const step = lesson.steps[st.currentStepIndex];
      const code = st.codeByStep[step.id] ?? step.starterCode;
      // 输入值快照：本次运行使用运行开始时的输入，运行期间修改不影响本次结果
      const inputs = [...(st.inputsByStep[step.id] ?? [])];
      set(() => ({ running: true, runFeedback: 'running' }));
      const result = await runner.run(code, { timeoutMs: step.runtimeLimitMs ?? 4000, inputs });
      // 应用步骤自定义错误引导（覆盖通用提示的第一层解释）
      const guidance = step.errorGuidance?.[result.errorType ?? ''];
      const guidedResult = guidance
        ? { ...result, friendlyMessage: guidance.friendlyMessage, suggestion: guidance.suggestion ?? result.suggestion }
        : result;
      const s = get();
      const revealedLevel = s.revealedHints[step.id] ?? 0;
      // 成功运行：记录观察到的输出与 (输入 → 输出) 用例
      const normOut = normalizeOutput(guidedResult.stdout);
      const prevOutputs = s.observedOutputsByStep[step.id] ?? [];
      const observedOutputs =
        guidedResult.status === 'success' && normOut && !prevOutputs.includes(normOut)
          ? [...prevOutputs, normOut]
          : prevOutputs;
      const prevCases = s.observedCasesByStep[step.id] ?? [];
      const observedCases =
        guidedResult.status === 'success' && normOut
          ? [...prevCases, { inputs, output: normOut }]
          : prevCases;
      const runCount = (s.runCountByStep[step.id] ?? 0) + 1;
      const outcome = checkStep(
        step,
        {
          code,
          starterCode: step.starterCode,
          result: guidedResult,
          analysis: result.analysis,
          experiencedErrorTypes: s.experiencedErrorTypesByStep[step.id] ?? [],
          inputs,
          observedOutputs,
          observedCases,
        },
        { hintLevelRevealed: revealedLevel },
      );
      // 记录本次经历的错误类型（供 must_experience_error 等过程验证）
      const prevErrors = s.experiencedErrorTypesByStep[step.id] ?? [];
      const newError = result.errorType;
      const experienced = newError && !prevErrors.includes(newError) ? [...prevErrors, newError] : prevErrors;
      const runId = s.nextRunId + 1;
      const runState: StepRunState = {
        submittedCode: code,
        submittedCodeHash: hashCode(code),
        submittedInputsHash: inputsHash(inputs),
        runId,
        validatedAt: Date.now(),
        passed: outcome.passed,
        result: guidedResult,
        outcome,
      };
      // 竞态防护：运行期间用户可能已修改代码或输入 —— 结果绑定提交快照，
      // 若当前内容与提交内容不一致，反馈必须是 dirty，而不是本次结果。
      const latestCode = get().codeByStep[step.id] ?? step.starterCode;
      const latestInputs = get().inputsByStep[step.id] ?? [];
      const dirtyNow =
        runState.submittedCodeHash !== hashCode(latestCode) ||
        runState.submittedInputsHash !== inputsHash(latestInputs);
      set(() => ({
        running: false,
        runsByStep: { ...s.runsByStep, [step.id]: runState },
        passedSteps: { ...s.passedSteps, [step.id]: dirtyNow ? false : outcome.passed },
        everValidated: outcome.passed ? { ...s.everValidated, [step.id]: true } : s.everValidated,
        experiencedErrorTypesByStep: { ...s.experiencedErrorTypesByStep, [step.id]: experienced },
        observedOutputsByStep: { ...s.observedOutputsByStep, [step.id]: observedOutputs },
        observedCasesByStep: { ...s.observedCasesByStep, [step.id]: observedCases },
        runCountByStep: { ...s.runCountByStep, [step.id]: runCount },
        nextRunId: runId,
        runFeedback: dirtyNow ? 'dirty' : deriveFeedback(guidedResult, outcome.passed),
      }));
    },

    resetCurrent: () => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      if (!lesson || lesson.comingSoon) return;
      const step = lesson.steps[st.currentStepIndex];
      set(() => ({
        codeByStep: { ...st.codeByStep, [step.id]: step.starterCode },
        passedSteps: { ...st.passedSteps, [step.id]: false },
        runsByStep: { ...st.runsByStep, [step.id]: null },
        inputsByStep: {
          ...st.inputsByStep,
          [step.id]: (step.inputs ?? []).map((i) => i.default ?? ''),
        },
        // 重置时恢复「尚未完成错误体验」的状态
        experiencedErrorTypesByStep: { ...st.experiencedErrorTypesByStep, [step.id]: [] },
        runFeedback: 'not_run',
        running: false,
      }));
    },

    revealHint: (stepId: string, level: number) => {
      const st = get();
      const prev = st.revealedHints[stepId] ?? 0;
      const next = Math.max(prev, level);
      if (next === prev) return;
      const lesson = getLesson(st.currentLessonId);
      const isCurrent = lesson?.steps[st.currentStepIndex]?.id === stepId;
      // 查看完整答案后，本步须重新通过验证（变式题）：清空当前运行快照
      set(() => ({
        revealedHints: { ...st.revealedHints, [stepId]: next },
        passedSteps: { ...st.passedSteps, [stepId]: false },
        runsByStep: { ...st.runsByStep, [stepId]: null },
        runFeedback: isCurrent ? 'not_run' : st.runFeedback,
      }));
    },

    openDrawer: () => set(() => ({ drawerOpen: true })),
    closeDrawer: () => set(() => ({ drawerOpen: false })),

    goNextStep: () => {
      const st = get();
      const lesson = getLesson(st.currentLessonId);
      if (!lesson || lesson.comingSoon) return;
      const step = lesson.steps[st.currentStepIndex];
      if (!st.passedSteps[step.id]) return; // 当前代码必须通过验证才能进入下一步
      if (st.currentStepIndex < lesson.steps.length - 1) {
        const nextIndex = st.currentStepIndex + 1;
        const nextId = lesson.steps[nextIndex].id;
        set(() => ({
          currentStepIndex: nextIndex,
          lastStepByLesson: { ...st.lastStepByLesson, [st.currentLessonId]: nextIndex },
          runFeedback: feedbackForStep(st, nextId),
          running: false,
        }));
      }
    },

    goNextLesson: () => {
      const st = get();
      const ordered = lessonsInOrder();
      const idx = ordered.findIndex((x) => x.lessonId === st.currentLessonId);
      if (idx < 0) return;
      const current = getLesson(st.currentLessonId);
      if (current && !isLessonCompleted(current, st.everValidated)) return; // 历史完成即可进入下一课
      const next = ordered[idx + 1];
      if (next) {
        const elapsed = settleVisit(st);
        const prevLessonId = st.currentLessonId;
        set(() => ({
          currentLessonId: next.lessonId,
          currentStepIndex: 0,
          runFeedback: 'not_run',
          running: false,
          lessonVisitStartedAt: Date.now(),
          lessonElapsedMsByLesson: {
            ...st.lessonElapsedMsByLesson,
            [prevLessonId]: (st.lessonElapsedMsByLesson[prevLessonId] ?? 0) + elapsed,
          },
        }));
      }
    },

    dismissWelcome: () => set(() => ({ welcomeDismissed: true })),

    resetTrialProgress: () => {
      // 只清除本产品自己的 localStorage 数据，不使用 localStorage.clear()
      try {
        localStorage.removeItem('pyw-course-v1');
      } catch {
        /* 忽略 */
      }
      // 整页重载回到全新状态：不走 set()——persist 中间件会把新状态写回、重建 key；
      // 重载后无存储数据 → 初始状态 → 欢迎层重新出现。
      if (typeof window !== 'undefined') {
        window.location.reload();
        return;
      }
      // 非浏览器环境（单测兜底）：仅重置内存状态
      set(() => ({ ...buildInitialState(), welcomeDismissed: false, lessonVisitStartedAt: undefined }));
    },

    setRunnerStatus: (s: RunnerStatus) => set(() => ({ runnerStatus: s })),
  };
}

function buildInitialState(): PersistedState {
  return {
    currentLessonId: 'lesson-1',
    currentStepIndex: 0,
    codeByStep: initialCodeByStep(),
    passedSteps: {},
    everValidated: {},
    revealedHints: {},
    experiencedErrorTypesByStep: {},
    lastStepByLesson: {},
    runsByStep: {},
    inputsByStep: {},
    observedOutputsByStep: {},
    observedCasesByStep: {},
    runCountByStep: {},
    lessonElapsedMsByLesson: {},
    nextRunId: 0,
  };
}

/**
 * 创建课程 store。
 * @param runner 执行器（测试时可注入假实现）
 * @param persistKey 提供则启用 localStorage 持久化
 */
export function createCourseStore(runner: IRunner = defaultRunner, persistKey?: string): CourseStore {
  const factory = (set: (fn: (s: CourseState) => Partial<CourseState>) => void, get: () => CourseState) => ({
    ...buildInitialState(),
    runnerStatus: 'idle' as RunnerStatus,
    running: false,
    runFeedback: 'not_run' as RunFeedbackState,
    drawerOpen: false,
    ...buildActions(set, get, runner),
  });

  if (!persistKey) {
    return create<CourseState>()(factory) as unknown as CourseStore;
  }

  return create<CourseState>()(
    persist(factory, {
      name: persistKey,
      version: PERSIST_VERSION,
      partialize: (state) => ({
        currentLessonId: state.currentLessonId,
        currentStepIndex: state.currentStepIndex,
        codeByStep: state.codeByStep,
        passedSteps: state.passedSteps,
        everValidated: state.everValidated,
        revealedHints: state.revealedHints,
        experiencedErrorTypesByStep: state.experiencedErrorTypesByStep,
        lastStepByLesson: state.lastStepByLesson,
        runsByStep: state.runsByStep,
        inputsByStep: state.inputsByStep,
        observedOutputsByStep: state.observedOutputsByStep,
        observedCasesByStep: state.observedCasesByStep,
        runCountByStep: state.runCountByStep,
        lessonElapsedMsByLesson: state.lessonElapsedMsByLesson,
        welcomeDismissed: state.welcomeDismissed,
        nextRunId: state.nextRunId,
      }),
      // 旧版本（0-2）→ 当前版本：字段级迁移，缺失补默认；课程步骤按稳定 stepId 合并。
      migrate: (persisted, version) => {
        if (typeof version === 'number' && version > PERSIST_VERSION) {
          // 未知未来版本：拒绝迁移（返回 undefined → 不应用，merge 后使用默认状态），
          // 避免把不兼容数据静默当作当前版本。
          return undefined as unknown as PersistedState;
        }
        const p = (persisted ?? {}) as Partial<PersistedState>;
        return {
          currentLessonId: p.currentLessonId ?? 'lesson-1',
          currentStepIndex: p.currentStepIndex ?? 0,
          codeByStep: { ...initialCodeByStep(), ...(p.codeByStep ?? {}) },
          passedSteps: p.passedSteps ?? {},
          everValidated: p.everValidated ?? {},
          revealedHints: p.revealedHints ?? {},
          experiencedErrorTypesByStep: p.experiencedErrorTypesByStep ?? {},
          lastStepByLesson: p.lastStepByLesson ?? {},
          runsByStep: p.runsByStep ?? {},
          inputsByStep: p.inputsByStep ?? {},
          observedOutputsByStep: p.observedOutputsByStep ?? {},
          observedCasesByStep: p.observedCasesByStep ?? {},
          runCountByStep: p.runCountByStep ?? {},
          lessonElapsedMsByLesson: p.lessonElapsedMsByLesson ?? {},
          welcomeDismissed: p.welcomeDismissed ?? false,
          nextRunId: typeof p.nextRunId === 'number' ? p.nextRunId : 0,
        };
      },
      // 显式挑选已知字段合并：已删除/改名字段不混入，未知字段被清理。
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;
        return {
          ...current,
          currentLessonId: p.currentLessonId ?? current.currentLessonId,
          currentStepIndex: p.currentStepIndex ?? current.currentStepIndex,
          codeByStep: { ...current.codeByStep, ...(p.codeByStep ?? {}) },
          passedSteps: { ...current.passedSteps, ...(p.passedSteps ?? {}) },
          everValidated: { ...current.everValidated, ...(p.everValidated ?? {}) },
          revealedHints: { ...current.revealedHints, ...(p.revealedHints ?? {}) },
          experiencedErrorTypesByStep: { ...current.experiencedErrorTypesByStep, ...(p.experiencedErrorTypesByStep ?? {}) },
          lastStepByLesson: { ...current.lastStepByLesson, ...(p.lastStepByLesson ?? {}) },
          runsByStep: { ...(p.runsByStep ?? {}) },
          inputsByStep: { ...(p.inputsByStep ?? {}) },
          observedOutputsByStep: { ...(p.observedOutputsByStep ?? {}) },
          observedCasesByStep: { ...(p.observedCasesByStep ?? {}) },
          runCountByStep: { ...(p.runCountByStep ?? {}) },
          lessonElapsedMsByLesson: { ...(p.lessonElapsedMsByLesson ?? {}) },
          welcomeDismissed: p.welcomeDismissed ?? current.welcomeDismissed,
          nextRunId: typeof p.nextRunId === 'number' ? p.nextRunId : current.nextRunId,
        };
      },
      // 刷新/恢复后：按当前代码 + 输入与运行快照重算当前步骤的反馈状态
      // （结果与代码快照绑定：一致则恢复结果，不一致则为 dirty/not_run）
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // persist 传入的是 store 实例（含 getState/setState），类型声明为 state
        const store = state as unknown as { getState: () => CourseState; setState: (p: Partial<CourseState>) => void };
        const st = store.getState();
        const lesson = getLesson(st.currentLessonId);
        const step = lesson && !lesson.comingSoon ? lesson.steps[st.currentStepIndex] : undefined;
        if (step) {
          store.setState({ runFeedback: feedbackForStep(st, step.id) });
        }
      },
    }),
  ) as unknown as CourseStore;
}

/** 应用默认单例（带持久化） */
export const useCourseStore = createCourseStore(defaultRunner, 'pyw-course-v1');

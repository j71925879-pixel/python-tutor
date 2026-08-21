import type { RunnerStatus } from '../engine/runner';
import type { Step } from '../course/types';
import type { RunFeedbackState, ExecutionResult } from '../course/types';
import type { CheckOutcome } from '../validation/engine';
import { Editor } from './Editor';
import { OutputPanel } from './OutputPanel';

interface PracticePanelProps {
  step: Step;
  code: string;
  runnerStatus: RunnerStatus;
  running: boolean;
  feedback: RunFeedbackState;
  result: ExecutionResult | null;
  outcome: CheckOutcome | null;
  isLastStep: boolean;
  /** 课程是否已完成（单一事实来源） */
  lessonCompleted: boolean;
  /** 当前步骤是否曾通过（历史完成） */
  everPassed?: boolean;
  /** 综合项目课 */
  isProject?: boolean;
  /** 项目完成页配置 */
  completionPage?: { title: string; points: string[] };
  nextLessonLabel?: string;
  nextLessonAvailable: boolean;
  /** 当前通过的题目（原题/变式）对应的完成总结 */
  completionSummary?: string;
  /** 变式完成总结的补充说明 */
  completionSummaryNote?: string;
  /** 本步程序输入值（与代码一样参与 dirty） */
  inputValues?: string[];
  onInputsChange?: (values: string[]) => void;
  onCodeChange: (code: string) => void;
  onRun: () => void;
  onReset: () => void;
  onNextStep: () => void;
  onNextLesson: () => void;
  /** 项目完成页："查看我的学习总结" */
  onOpenSummary?: () => void;
}

/** 右侧编程实践区 */
export function PracticePanel({
  step,
  code,
  runnerStatus,
  running,
  feedback,
  result,
  outcome,
  isLastStep,
  lessonCompleted,
  everPassed,
  isProject,
  completionPage,
  nextLessonLabel,
  nextLessonAvailable,
  completionSummary,
  completionSummaryNote,
  inputValues,
  onInputsChange,
  onCodeChange,
  onRun,
  onReset,
  onNextStep,
  onNextLesson,
  onOpenSummary,
}: PracticePanelProps) {
  const isRunning = running || feedback === 'running';
  const envLoading = runnerStatus === 'loading' || runnerStatus === 'idle';
  const needsInputs = step.inputs && step.inputs.length > 0;
  const values = inputValues ?? [];
  const filledCount = values.filter((v) => v.trim().length > 0).length;
  const missingCount = needsInputs ? step.inputs!.length - filledCount : 0;
  const inputsIncomplete = missingCount > 0;

  return (
    <section className="practice-panel" aria-label="编程实践">
      <div className="practice-head">
        <h3 className="practice-task-title">当前任务</h3>
        <p className="practice-task-desc">{step.expectedBehavior ?? step.task}</p>
      </div>

      {envLoading && (
        <p className="env-banner">⏳ 正在启动 Python 运行环境（首次约需几秒）…</p>
      )}

      <Editor key={step.id} value={code} onChange={onCodeChange} minHeight={Math.min(220, 60 + step.starterCode.split('\n').length * 30)} />

      {needsInputs && (
        <div className="program-inputs" aria-label="程序输入">
          <div className="program-inputs-head">
            <span className="program-inputs-title">程序输入</span>
            <span className="program-inputs-count">需要 {step.inputs!.length} 项输入</span>
          </div>
          {step.inputs!.map((inp, i) => (
            <label key={i} className="program-input-row">
              <span className="program-input-label">{inp.label}</span>
              <input
                type="text"
                className="program-input-field"
                value={values[i] ?? ''}
                placeholder={inp.placeholder ?? '请输入，不需要引号'}
                aria-label={inp.label}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  onInputsChange?.(next);
                }}
              />
            </label>
          ))}
          {inputsIncomplete && (
            <p className="program-inputs-warn" role="alert">
              还差 {missingCount} 项输入，请填写后再运行。
            </p>
          )}
        </div>
      )}

      <div className="run-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onRun}
          disabled={isRunning || inputsIncomplete}
          title={inputsIncomplete ? '请先填完程序输入' : undefined}
        >
          {isRunning ? '运行中…' : '运行代码'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onReset} disabled={isRunning}>
          重置
        </button>
      </div>

      <OutputPanel
        state={feedback}
        result={result}
        outcome={outcome}
        step={step}
        isLastStep={isLastStep}
        lessonCompleted={lessonCompleted}
        everPassed={everPassed}
        isProject={isProject}
        completionPage={completionPage}
        nextStepLabel="进入下一步 →"
        nextLessonLabel={nextLessonLabel}
        nextLessonAvailable={nextLessonAvailable}
        completionSummary={completionSummary}
        completionSummaryNote={completionSummaryNote}
        onNextStep={onNextStep}
        onNextLesson={onNextLesson}
        onReRun={onRun}
        onOpenSummary={onOpenSummary}
      />
    </section>
  );
}

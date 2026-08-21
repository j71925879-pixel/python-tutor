import { useState } from 'react';
import type { ExecutionResult, RunFeedbackState, Step } from '../course/types';
import type { CheckOutcome } from '../validation/engine';

interface CompletionPage {
  title: string;
  points: string[];
}

interface OutputPanelProps {
  state: RunFeedbackState;
  result: ExecutionResult | null;
  outcome: CheckOutcome | null;
  step: Step;
  isLastStep: boolean;
  /** 课程是否已完成（单一事实来源：isLessonCompleted 的 everValidated 判定） */
  lessonCompleted: boolean;
  /** 该步骤是否曾通过（历史完成，用于 dirty 时提示） */
  everPassed?: boolean;
  /** 综合项目课 */
  isProject?: boolean;
  /** 项目完成页配置 */
  completionPage?: CompletionPage;
  /** 下一步按钮文案 */
  nextStepLabel?: string;
  /** 课程完成后的下一课按钮 */
  nextLessonLabel?: string;
  nextLessonAvailable: boolean;
  /** 当前通过的题目（原题/变式）对应的完成总结 */
  completionSummary?: string;
  /** 变式完成总结的补充说明 */
  completionSummaryNote?: string;
  onNextStep?: () => void;
  onNextLesson?: () => void;
  /** 项目完成页："重新运行我的项目" */
  onReRun?: () => void;
  /** 项目完成页："查看我的学习总结" */
  onOpenSummary?: () => void;
}

export function OutputPanel({
  state,
  result,
  outcome,
  step,
  isLastStep,
  lessonCompleted,
  everPassed,
  isProject,
  completionPage,
  nextStepLabel,
  nextLessonLabel,
  nextLessonAvailable,
  completionSummary,
  completionSummaryNote,
  onNextStep,
  onNextLesson,
  onReRun,
  onOpenSummary,
}: OutputPanelProps) {
  const [showRaw, setShowRaw] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  return (
    <section className="output-panel" aria-label="运行结果">
      <div className="output-head">
        <h3 className="output-title">运行结果</h3>
        {result?.executionTimeMs != null && state === 'success_correct' && (
          <span className="output-meta">耗时 {(result.executionTimeMs / 1000).toFixed(2)} 秒</span>
        )}
      </div>

      {state === 'not_run' && (
        <div className="output-empty">
          <p>还没有运行任何代码。</p>
          <p className="output-empty-sub">点击右侧的「运行代码」按钮，看看会发生什么。</p>
        </div>
      )}

      {state === 'running' && (
        <div className="output-running">
          <span className="spinner" aria-hidden="true" />
          <p>正在运行你的代码…</p>
        </div>
      )}

      {state === 'dirty' && (
        <div className="feedback feedback-dirty" role="status">
          <p className="feedback-title">代码或输入已修改，请重新运行</p>
          <p className="feedback-msg">这里的代码或程序输入和上次运行的不一样了，旧的运行结果不再算数。点击「运行代码」看看新代码的结果。</p>
          {everPassed && <p className="feedback-dirty-history">该步骤此前已完成，历史完成记录保留；当前修改尚未重新验证。</p>}
        </div>
      )}

      {state === 'success_correct' && (
        <div className="feedback feedback-success">
          {isProject && isLastStep && lessonCompleted && completionPage ? (
            <>
              {/* 综合项目完成卡：置顶显示，无需滚动；输出折叠为「查看最后一次运行结果」 */}
              <div className="project-done project-done-top">
                <p className="project-done-title">{completionPage.title}</p>
                <p className="project-done-sub">你已经把这些能力组合在了一起：</p>
                <ul className="project-done-points">
                  {completionPage.points.map((p) => (
                    <li key={p}>✓ {p}</li>
                  ))}
                </ul>
                <div className="project-done-actions">
                  <button type="button" className="btn btn-primary" onClick={onOpenSummary}>
                    查看我的学习总结
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={onReRun}>
                    重新运行项目
                  </button>
                </div>
              </div>
              <details className="output-collapse">
                <summary>查看最后一次运行结果</summary>
                <StdoutBlock stdout={result?.stdout ?? ''} truncated={result?.truncated} />
                <StderrBlock stderr={result?.stderr} />
              </details>
              {step.learned && <p className="feedback-learned">📚 你刚刚掌握了：{step.learned}</p>}
            </>
          ) : (
            <>
              <StdoutBlock stdout={result?.stdout ?? ''} truncated={result?.truncated} />
              <StderrBlock stderr={result?.stderr} />
              <p className="feedback-msg">✅ {step.successMessage}</p>
              {step.learned && <p className="feedback-learned">📚 你刚刚掌握了：{step.learned}</p>}
              {!isLastStep && (
                <button type="button" className="btn btn-next" onClick={onNextStep}>
                  {nextStepLabel ?? '进入下一步 →'}
                </button>
              )}
              {/* 单一事实来源：只有课程已完成（isLessonCompleted）才显示"本课完成"；
                  最后一步通过但课程未完成时，只显示"本步骤完成" */}
              {isLastStep && lessonCompleted && !isProject && (
                <div className="lesson-done">
                  <p className="lesson-done-title">🎉 本课完成！</p>
                  {completionSummary && (
                    <div className="lesson-summary-box">
                      <p className="lesson-summary-label">计算过程回顾</p>
                      <pre className="lesson-summary-pre">{completionSummary}</pre>
                      {completionSummaryNote && <p className="lesson-summary-note">{completionSummaryNote}</p>}
                    </div>
                  )}
                  {nextLessonAvailable && nextLessonLabel && (
                    <button type="button" className="btn btn-next" onClick={onNextLesson}>
                      {nextLessonLabel}
                    </button>
                  )}
                  {!nextLessonAvailable && (
                    <p className="lesson-done-sub">本章小项目已完成 ✅ · 下一课正在准备中。</p>
                  )}
                </div>
              )}
              {isLastStep && !lessonCompleted && (
                <p className="step-only-done">本步骤完成 ✅（继续完成其余步骤后，本课才算完成。）</p>
              )}
            </>
          )}
        </div>
      )}

      {state === 'success_wrong' && (
        <div className="feedback feedback-wrong">
          <StdoutBlock stdout={result?.stdout ?? ''} truncated={result?.truncated} />
          <StderrBlock stderr={result?.stderr} />
          <p className="feedback-title">运行成功了，但输出还不符合任务要求</p>
          {outcome?.message && <p className="feedback-msg">💡 {outcome.message}</p>}
          {outcome?.suggestion && <p className="feedback-suggestion">👉 {outcome.suggestion}</p>}
          {(outcome?.details && outcome.details.length > 0) || outcome?.expected || outcome?.actual ? (
            <div className="raw-error">
              <button
                type="button"
                className="raw-error-toggle"
                onClick={() => setShowDetails((v) => !v)}
                aria-expanded={showDetails}
              >
                {showDetails ? '收起判定详情' : '查看判定详情'}
              </button>
              {showDetails && (
                <ul className="details-list">
                  {outcome?.expected && <li><b>期望：</b>{outcome.expected}</li>}
                  {outcome?.actual && <li><b>实际：</b>{outcome.actual}</li>}
                  {outcome?.details?.map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      )}

      {(state === 'syntax_error' || state === 'runtime_error') && (
        <div className="feedback feedback-error">
          <StdoutBlock stdout={result?.stdout ?? ''} truncated={result?.truncated} />
          <StderrBlock stderr={result?.stderr} />
          <p className="feedback-title">
            {state === 'syntax_error' ? '代码有语法问题' : '程序运行时报错了'}
            {result?.line != null && <span className="feedback-line-no">（第 {result.line} 行附近）</span>}
          </p>
          {result?.friendlyMessage && <p className="feedback-msg">💡 {result.friendlyMessage}</p>}
          {result?.suggestion && <p className="feedback-suggestion">👉 {result.suggestion}</p>}
          {result?.rawError && (
            <div className="raw-error">
              <button type="button" className="raw-error-toggle" onClick={() => setShowRaw((v) => !v)} aria-expanded={showRaw}>
                {showRaw ? '收起详细错误' : '查看详细错误'}
              </button>
              {showRaw && <pre className="raw-error-pre">{result.rawError}</pre>}
            </div>
          )}
        </div>
      )}

      {state === 'timeout' && (
        <div className="feedback feedback-error">
          <p className="feedback-title">⏱ 程序运行时间过长</p>
          {result?.friendlyMessage && <p className="feedback-msg">💡 {result.friendlyMessage}</p>}
          {result?.suggestion && <p className="feedback-suggestion">👉 {result.suggestion}</p>}
          {result?.rawError && (
            <div className="raw-error">
              <button type="button" className="raw-error-toggle" onClick={() => setShowRaw((v) => !v)} aria-expanded={showRaw}>
                {showRaw ? '收起详细错误' : '查看详细错误'}
              </button>
              {showRaw && <pre className="raw-error-pre">{result.rawError}</pre>}
            </div>
          )}
        </div>
      )}

      {state === 'env_error' && (
        <div className="feedback feedback-error">
          <p className="feedback-title">Python 运行环境不可用</p>
          {result?.friendlyMessage && <p className="feedback-msg">💡 {result.friendlyMessage}</p>}
          {result?.rawError && <pre className="raw-error-pre">{result.rawError}</pre>}
        </div>
      )}
    </section>
  );
}

function StdoutBlock({ stdout, truncated }: { stdout: string; truncated?: boolean }) {
  if (!stdout.trim()) {
    return <p className="stdout-empty">（程序没有输出任何文字）</p>;
  }
  return (
    <div className="stdout-block">
      <pre className="stdout-pre">{stdout}</pre>
      {truncated && <p className="stdout-truncated">（输出过长，已截断显示）</p>}
    </div>
  );
}

/** 标准错误输出（如程序提示信息）：成功但产生提示时如实展示 */
function StderrBlock({ stderr }: { stderr?: string }) {
  if (!stderr || !stderr.trim()) return null;
  return (
    <div className="stderr-block">
      <p className="stderr-label">程序提示信息：</p>
      <pre className="stderr-pre">{stderr}</pre>
    </div>
  );
}

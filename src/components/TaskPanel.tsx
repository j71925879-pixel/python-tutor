import { useState } from 'react';
import type { Lesson, Step } from '../course/types';
import { RichText } from './markup';
import { Hints } from './Hints';
import { StepTabs } from './StepTabs';
import { effectiveTask, isVariantActive } from '../store/selectors';

interface TaskPanelProps {
  lesson: Lesson;
  step: Step;
  stepIndex: number;
  passedSteps: Record<string, boolean>;
  everValidated: Record<string, boolean>;
  revealedHints: Record<string, number>;
  dirtySteps?: Record<string, boolean>;
  onSelectStep: (index: number) => void;
  onRevealHint: (stepId: string, level: number) => void;
}

function prefersCompact(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(max-width: 860px)').matches;
}

/** 中间教学任务区 */
export function TaskPanel({
  lesson,
  step,
  stepIndex,
  passedSteps,
  everValidated,
  revealedHints,
  dirtySteps,
  onSelectStep,
  onRevealHint,
}: TaskPanelProps) {
  const [explainOpen, setExplainOpen] = useState(() => !prefersCompact());
  const revealedLevel = revealedHints[step.id] ?? 0;
  const variant = isVariantActive(step, revealedLevel);
  const task = effectiveTask(step, revealedLevel);
  const stepPassed = !!passedSteps[step.id];

  return (
    <section className="task-panel" aria-label="教学任务">
      <div className="task-header">
        <h2 className="lesson-title">{lesson.title}</h2>
        <p className="lesson-summary">{lesson.summary}</p>
      </div>

      {lesson.objectives.length > 0 && (
        <div className="objectives">
          <h3 className="objectives-title">学完本课，你能做到</h3>
          <ul className="objectives-list">
            {lesson.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>
      )}

      <StepTabs
        lesson={lesson}
        currentIndex={stepIndex}
        passedSteps={passedSteps}
        everValidated={everValidated}
        dirtySteps={dirtySteps}
        isProject={lesson.isProject}
        onSelect={onSelectStep}
      />

      <div className="task-body">
        <div className="explain-card">
          <button
            type="button"
            className="explain-toggle"
            onClick={() => setExplainOpen((v) => !v)}
            aria-expanded={explainOpen}
            aria-controls={`explain-${step.id}`}
          >
            <span className="explain-toggle-icon" aria-hidden="true">{explainOpen ? '▾' : '▸'}</span>
            讲解
          </button>
          {explainOpen && (
            <div id={`explain-${step.id}`} className="explain-content">
              <RichText text={step.explanation} />
            </div>
          )}
        </div>

        <div className="task-card">
          <h3 className="card-title">
            当前任务{variant && <span className="variant-badge">变化题</span>}
          </h3>
          <RichText text={task} />
        </div>

        {stepPassed && !variant && (
          <p className="step-done-note">✔ 本步已完成，结果见右侧「运行结果」。</p>
        )}

        <Hints
          hints={step.hints}
          variantHints={step.variantHints}
          isVariant={variant}
          revealedLevel={revealedLevel}
          onReveal={(l) => onRevealHint(step.id, l)}
        />
      </div>
    </section>
  );
}

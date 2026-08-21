import type { Lesson } from '../course/types';

interface StepTabsProps {
  lesson: Lesson;
  currentIndex: number;
  /** 当前代码通过（live） */
  passedSteps: Record<string, boolean>;
  /** 历史完成记录 */
  everValidated: Record<string, boolean>;
  /** 当前代码是否自上次运行后被修改 */
  dirtySteps?: Record<string, boolean>;
  /** 综合项目课：显示"项目进度" */
  isProject?: boolean;
  onSelect: (index: number) => void;
}

/** 步骤指示器：步骤 X / N + 每一步的状态胶囊（项目课显示"项目进度"） */
export function StepTabs({ lesson, currentIndex, passedSteps, everValidated, dirtySteps = {}, isProject, onSelect }: StepTabsProps) {
  if (lesson.comingSoon || lesson.steps.length === 0) return null;
  const label = isProject ? '项目进度' : '步骤';
  return (
    <div className="step-tabs">
      <span className="step-tabs-label">{label} {currentIndex + 1} / {lesson.steps.length}</span>
      <div className="step-pills" role="tablist" aria-label="课程步骤">
        {lesson.steps.map((step, i) => {
          const isCurrent = i === currentIndex;
          const isPassed = !!passedSteps[step.id]; // 当前代码通过
          const everPassed = !!everValidated[step.id]; // 历史完成
          const dirty = !!dirtySteps[step.id];
          const unlocked = i === 0 || !!everValidated[lesson.steps[i - 1].id];
          const cls = ['step-pill'];
          if (isCurrent) cls.push('is-current');
          if (isPassed) cls.push('is-passed');
          if (everPassed && !isPassed) cls.push('is-ever-passed');
          if (!unlocked) cls.push('is-locked');
          let title = unlocked ? step.title : '完成上一步后解锁';
          if (everPassed && !isPassed) {
            title = dirty ? '已完成，但当前修改尚未验证' : '已完成，当前内容待运行验证';
          }
          const icon = isPassed ? '✓' : everPassed ? '◷' : unlocked ? String(i + 1) : '🔒';
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`${step.title}，${isPassed ? '已通过' : everPassed ? '已完成·待验证' : unlocked ? '未完成' : '未解锁'}`}
              className={cls.join(' ')}
              disabled={!unlocked || isCurrent}
              onClick={() => onSelect(i)}
              title={title}
            >
              {icon}
            </button>
          );
        })}
      </div>
    </div>
  );
}

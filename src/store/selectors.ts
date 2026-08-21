import type { ExecutionResult, Lesson, LessonStatus, RunFeedbackState, Step } from '../course/types';
import { getLesson, lessonsInOrder } from '../course';

/** 与 LessonStatus 相同但用于「开发中」占位课 */
export type { LessonStatus };

// ---------- 派生逻辑（纯函数，便于测试） ----------

/** 步骤是否已解锁：第一步总是解锁，后续步骤要求前一步曾经通过 */
export function isStepUnlocked(
  lesson: Lesson,
  index: number,
  everValidated: Record<string, boolean>,
): boolean {
  if (lesson.comingSoon || lesson.steps.length === 0) return false;
  if (index === 0) return true;
  const prev = lesson.steps[index - 1];
  return !!prev && !!everValidated[prev.id];
}

/**
 * 课程是否已完成（历史完成记录）：所有步骤都曾经通过验证。
 * 依据 everValidated（只增不减），修改已通过步骤的代码不会撤销历史完成；
 * 当前代码是否仍通过由 passedSteps（live）表示，二者分离。
 */
export function isLessonCompleted(lesson: Lesson, everValidated: Record<string, boolean>): boolean {
  if (lesson.comingSoon || lesson.steps.length === 0) return false;
  return lesson.steps.every((s) => !!everValidated[s.id]);
}

/** 课程是否解锁：第一课总是解锁，其余要求前一课已完成（历史完成） */
export function isLessonUnlocked(lessonId: string, everValidated: Record<string, boolean>): boolean {
  const ordered = lessonsInOrder();
  const idx = ordered.findIndex((x) => x.lessonId === lessonId);
  if (idx <= 0) return true;
  const prev = ordered[idx - 1];
  const prevLesson = getLesson(prev.lessonId);
  return prevLesson ? isLessonCompleted(prevLesson, everValidated) : false;
}

/**
 * 课程的路径状态。
 * 已完成课程永远显示"已完成"（复习已完成课程不因前课状态回退为未解锁）；
 * 未完成课程按解锁链判定。
 */
export function getLessonStatus(
  lessonId: string,
  everValidated: Record<string, boolean>,
): LessonStatus {
  const lesson = getLesson(lessonId);
  if (!lesson) return 'locked';
  // 完成优先：本课已完成（所有步骤曾通过）→ completed，不再检查前课
  if (isLessonCompleted(lesson, everValidated)) return 'completed';
  if (!isLessonUnlocked(lessonId, everValidated)) return 'locked';
  return 'learning';
}

/** 由执行结果推导反馈状态 */
export function deriveFeedback(
  result: ExecutionResult,
  passed: boolean,
): RunFeedbackState {
  switch (result.status) {
    case 'success':
      return passed ? 'success_correct' : 'success_wrong';
    case 'syntax_error':
      return 'syntax_error';
    case 'runtime_error':
      return 'runtime_error';
    case 'timeout':
      return 'timeout';
    case 'env_error':
      return 'env_error';
  }
}

/** 步骤当前生效的任务文字（查看完整答案后切换为变式题） */
export function effectiveTask(step: Step, revealedLevel: number): string {
  if (step.variantTask && revealedLevel >= 3) return step.variantTask;
  return step.task;
}

/** 是否处于变式验证状态 */
export function isVariantActive(step: Step, revealedLevel: number): boolean {
  return !!step.variantValidation && revealedLevel >= 3;
}

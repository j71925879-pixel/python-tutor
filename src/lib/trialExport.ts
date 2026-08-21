import { getLesson, lessonsInOrder } from '../course';
import { isLessonCompleted } from '../store/selectors';
import type { CourseState } from '../store/courseStore';

/** Demo 版本号（产品元数据，非敏感） */
export const DEMO_VERSION = '0.1.0';

/**
 * 构建试玩记录（仅非敏感学习过程，用户主动导出）。
 * 不导出：姓名、代码全文、程序输入原文、错误详情、设备/浏览器标识。
 */
export function buildTrialRecord(st: CourseState) {
  const lessons = lessonsInOrder().map(({ lessonId }) => {
    const lesson = getLesson(lessonId)!;
    return {
      id: lessonId,
      title: lesson.title,
      isProject: !!lesson.isProject,
      completed: isLessonCompleted(lesson, st.everValidated),
      elapsedMs: st.lessonElapsedMsByLesson[lessonId] ?? 0,
      steps: lesson.steps.map((step) => ({
        id: step.id,
        attempts: st.runCountByStep[step.id] ?? 0,
        maxHintLevel: st.revealedHints[step.id] ?? 0,
        hadError: (st.experiencedErrorTypesByStep[step.id]?.length ?? 0) > 0,
      })),
    };
  });

  const project = getLesson('lesson-8');
  const projectCompleted = project ? isLessonCompleted(project, st.everValidated) : false;

  return {
    demoVersion: DEMO_VERSION,
    exportedAt: new Date().toISOString(),
    totals: {
      completedLessons: lessons.filter((l) => l.completed).length,
      totalLessons: lessons.length,
      projectCompleted,
    },
    lessons,
    projectScenarios: {
      // 综合项目需三个场景全部通过才算完成
      passed: projectCompleted,
    },
  };
}

/** 触发浏览器下载 JSON 文件 */
export function downloadTrialRecord(st: CourseState) {
  const record = buildTrialRecord(st);
  const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'python-workshop-trial.json';
  a.click();
  URL.revokeObjectURL(url);
}

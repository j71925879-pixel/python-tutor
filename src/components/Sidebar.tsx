import { chapterList, getLesson } from '../course';
import { getLessonStatus, isLessonCompleted, isLessonUnlocked } from '../store/selectors';
import type { LessonStatus } from '../course/types';

interface SidebarProps {
  currentLessonId: string;
  everValidated: Record<string, boolean>;
  onSelectLesson: (lessonId: string) => void;
  onOpenCatalog: () => void;
}

const STATUS_META: Record<LessonStatus, { icon: string; label: string }> = {
  completed: { icon: '✓', label: '已完成' },
  learning: { icon: '▶', label: '正在学习' },
  locked: { icon: '🔒', label: '未解锁' },
};

/** 左侧学习路径：只显示当前章节与相邻课程，完整目录走抽屉 */
export function Sidebar({ currentLessonId, everValidated, onSelectLesson, onOpenCatalog }: SidebarProps) {
  const current = getLesson(currentLessonId);
  const currentChapter = current ? chapterList.find((c) => c.id === current.chapterId) : chapterList[0];

  // 当前章节的课程 + 下一章的第一门课（相邻预览）；顺序始终按目录，不因当前课程重排
  const rows: { lessonId: string; chapterTitle: string; status: LessonStatus }[] = [];
  if (currentChapter) {
    for (const lessonId of currentChapter.lessonIds) {
      rows.push({ lessonId, chapterTitle: currentChapter.title, status: getLessonStatus(lessonId, everValidated) });
    }
  }
  const chapterIdx = chapterList.findIndex((c) => c.id === currentChapter?.id);
  const nextChapter = chapterIdx >= 0 ? chapterList[chapterIdx + 1] : undefined;
  if (nextChapter && nextChapter.lessonIds[0]) {
    const nextId = nextChapter.lessonIds[0];
    rows.push({ lessonId: nextId, chapterTitle: nextChapter.title, status: getLessonStatus(nextId, everValidated) });
  }

  const currentLesson = current && !current.comingSoon ? current : null;
  // 章节进度：本课已完成 / 本课总步数（当前课内部步骤进度）
  const doneSteps = currentLesson ? currentLesson.steps.filter((s) => everValidated[s.id]).length : 0;
  const totalSteps = currentLesson ? currentLesson.steps.length : 0;
  // 章节内课程完成比例（如 2/2 课）
  const chapterLessons = currentChapter ? currentChapter.lessonIds : [];
  const chapterDone = chapterLessons.filter((id) => {
    const l = getLesson(id);
    return l ? isLessonCompleted(l, everValidated) : false;
  }).length;

  return (
    <aside className="sidebar" aria-label="学习路径">
      <div className="sidebar-head">
        <h2 className="sidebar-title">学习路径</h2>
        <button type="button" className="sidebar-catalog-btn" onClick={onOpenCatalog}>
          完整目录
        </button>
      </div>

      <div className="chapter-card">
        <h3 className="chapter-title">{currentChapter?.title}</h3>
        <div className="chapter-progress">
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: totalSteps > 0 ? `${(doneSteps / totalSteps) * 100}%` : '0%' }}
            />
          </div>
          <span className="progress-text">
            {currentLesson ? `本课 ${doneSteps}/${totalSteps} 步` : `章节 ${chapterDone}/${chapterLessons.length} 课`}
          </span>
        </div>
      </div>

      <ul className="lesson-list">
        {rows.map((row, i) => {
          const lesson = getLesson(row.lessonId);
          if (!lesson) return null;
          const meta = STATUS_META[row.status];
          const isCurrent = row.lessonId === currentLessonId;
          const unlocked = isLessonUnlocked(row.lessonId, everValidated);
          return (
            <li key={row.lessonId}>
              {i > 0 && row.chapterTitle !== rows[i - 1]?.chapterTitle && (
                <p className="lesson-chapter-sep">{row.chapterTitle}</p>
              )}
              <button
                type="button"
                className={`lesson-row ${isCurrent ? 'is-current' : ''}`}
                disabled={!unlocked}
                onClick={() => onSelectLesson(row.lessonId)}
                aria-label={`${lesson.title}，${meta.label}`}
                title={lesson.title}
              >
                <span className="lesson-status-icon" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="lesson-row-text">
                  <span className="lesson-row-title">{lesson.title}</span>
                  <span className="lesson-row-sub">{meta.label}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="sidebar-tip">运行代码并通过任务检测后，课程才会完成。</p>
    </aside>
  );
}

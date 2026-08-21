import { chapterList, getLesson } from '../course';
import { getLessonStatus } from '../store/selectors';
import type { LessonStatus } from '../course/types';

interface CatalogDrawerProps {
  open: boolean;
  currentLessonId: string;
  everValidated: Record<string, boolean>;
  onSelectLesson: (lessonId: string) => void;
  onClose: () => void;
}

const STATUS_ICON: Record<LessonStatus, string> = {
  completed: '✓',
  learning: '▶',
  locked: '🔒',
};

/** 完整课程目录（抽屉） */
export function CatalogDrawer({ open, currentLessonId, everValidated, onSelectLesson, onClose }: CatalogDrawerProps) {
  if (!open) return null;
  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label="完整课程目录" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2 className="drawer-title">课程目录</h2>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="关闭目录">
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {chapterList.map((chapter) => {
            const lessons = chapter.lessonIds.map((id) => ({ id, lesson: getLesson(id) })).filter((x) => x.lesson);
            if (lessons.length === 0) return null;
            return (
              <div key={chapter.id} className="drawer-chapter">
                <h3 className="drawer-chapter-title">{chapter.title}</h3>
                <ul className="drawer-lessons">
                  {lessons.map(({ id, lesson }) => {
                    const status = getLessonStatus(id, everValidated);
                    const isCurrent = id === currentLessonId;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          className={`drawer-lesson-row ${isCurrent ? 'is-current' : ''}`}
                          disabled={status === 'locked'}
                          onClick={() => {
                            onSelectLesson(id);
                            onClose();
                          }}
                          aria-label={`${lesson!.title}，${status === 'completed' ? '已完成' : status === 'locked' ? '未解锁' : '正在学习'}`}
                          title={lesson!.title}
                        >
                          <span className="drawer-status" aria-hidden="true">{STATUS_ICON[status]}</span>
                          <span className="drawer-lesson-text">
                            <span className="drawer-lesson-title">{lesson!.title}</span>
                            <span className="drawer-lesson-sub">
                              {status === 'completed' ? '已完成' : status === 'locked' ? '未解锁' : '正在学习'}
                              {lesson!.comingSoon ? ' · 即将推出' : ''}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

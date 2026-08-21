import type { Lesson } from '../course/types';

interface ComingSoonProps {
  lesson?: Lesson;
  onOpenCatalog: () => void;
}

/** 占位课视图（下一课正在开发中） */
export function ComingSoon({ lesson, onOpenCatalog }: ComingSoonProps) {
  return (
    <main className="coming-soon">
      <div className="coming-soon-card">
        <span className="coming-soon-icon" aria-hidden="true">🚧</span>
        <h2>{lesson?.title ?? '课程不存在'}</h2>
        <p>这一课已经解锁，但内容正在开发中，敬请期待。</p>
        {lesson && lesson.objectives.length > 0 && (
          <div className="coming-soon-objectives">
            <h3>届时你将学到</h3>
            <ul>
              {lesson.objectives.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" className="btn btn-primary" onClick={onOpenCatalog}>
          回到第一课
        </button>
      </div>
    </main>
  );
}

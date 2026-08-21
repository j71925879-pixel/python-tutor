interface HeaderProps {
  completedLessons: number;
  totalLessons: number;
  onOpenCatalog: () => void;
  onOpenSummary: () => void;
}

export function Header({ completedLessons, totalLessons, onOpenCatalog, onOpenSummary }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-brand">
        <span className="brand-logo" aria-hidden="true">🐍</span>
        <span className="brand-name">Python 成长工坊</span>
      </div>
      <div className="header-right">
        <span className="header-progress">
          已完成 {completedLessons}/{totalLessons} 课
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSummary}>
          学习总结
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCatalog}>
          课程目录
        </button>
      </div>
    </header>
  );
}

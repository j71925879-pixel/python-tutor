interface WelcomeOverlayProps {
  open: boolean;
  /** 是否有学习记录 */
  hasProgress: boolean;
  /** 上次/当前课程名（有记录时显示） */
  lastLessonTitle?: string;
  onStart: () => void;
  onSecondary: () => void;
  onClose: () => void;
}

/** 首次进入的欢迎层：说明产品目标与预计用时，不制作复杂首页 */
export function WelcomeOverlay({ open, hasProgress, lastLessonTitle, onStart, onSecondary, onClose }: WelcomeOverlayProps) {
  if (!open) return null;
  return (
    <div className="welcome-backdrop">
      <div className="welcome-card" role="dialog" aria-modal="true" aria-label="欢迎来到 Python 成长工坊">
        <button type="button" className="welcome-close" onClick={onClose} aria-label="跳过欢迎介绍">
          ✕
        </button>
        <h1 className="welcome-title">欢迎来到 Python 成长工坊</h1>
        <p className="welcome-desc">
          你将从运行第一行代码开始，
          <br />
          逐步完成一个购物预算助手。
        </p>
        <p className="welcome-meta">共 8 课 · 大约 60～90 分钟 · 无需安装 Python</p>
        <div className="welcome-actions">
          <button type="button" className="btn btn-primary" onClick={onStart}>
            {hasProgress ? (lastLessonTitle ? `继续学习：${lastLessonTitle}` : '继续学习') : '开始第一课'}
          </button>
          {!hasProgress && (
            <button type="button" className="btn btn-ghost" onClick={onSecondary}>
              我已经学过，继续上次进度
            </button>
          )}
        </div>
        <p className="welcome-note">Demo 版 · 学习记录仅保存在当前浏览器</p>
      </div>
    </div>
  );
}

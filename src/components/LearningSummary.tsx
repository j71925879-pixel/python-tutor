import { useState } from 'react';
import { chapterList, completableLessonCount, getLesson, lessonsInOrder } from '../course';
import { getLessonStatus, isLessonCompleted } from '../store/selectors';
import { useCourseStore } from '../store/courseStore';
import { downloadTrialRecord } from '../lib/trialExport';
import type { LessonStatus } from '../course/types';

interface LearningSummaryProps {
  open: boolean;
  everValidated: Record<string, boolean>;
  currentLessonId: string;
  onSelectLesson: (lessonId: string) => void;
  onClose: () => void;
  /** 重新查看欢迎介绍 */
  onReopenWelcome: () => void;
  /** 重置试玩进度（由 App 提供：清本产品数据 + 回欢迎） */
  onReset: () => void;
}

const STATUS_ICON: Record<LessonStatus, string> = { completed: '✓', learning: '▶', locked: '🔒' };

/** 能力地图：能力 → 对应课程 */
const SKILLS: { name: string; lessonId: string }[] = [
  { name: '基础输出', lessonId: 'lesson-1' },
  { name: '变量与计算', lessonId: 'lesson-2' },
  { name: '输入与转换', lessonId: 'lesson-3' },
  { name: '条件判断', lessonId: 'lesson-4' },
  { name: '列表', lessonId: 'lesson-5' },
  { name: '循环', lessonId: 'lesson-6' },
  { name: '函数', lessonId: 'lesson-7' },
  { name: '综合应用', lessonId: 'lesson-8' },
];

/** 学习总结页（抽屉）：课程状态、章节、综合项目、能力地图、重置/导出 */
export function LearningSummary({ open, everValidated, currentLessonId, onSelectLesson, onClose, onReopenWelcome, onReset }: LearningSummaryProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  if (!open) return null;

  const total = completableLessonCount();
  const ordered = lessonsInOrder();
  // 基础课程：排除综合项目（isProject）；综合项目：isProject 课程
  const baseLessons = ordered.filter(({ lessonId }) => !getLesson(lessonId)?.isProject);
  const projectLessons = ordered.filter(({ lessonId }) => !!getLesson(lessonId)?.isProject);
  const completedCount = ordered.filter(({ lessonId }) => {
    const l = getLesson(lessonId);
    return l ? isLessonCompleted(l, everValidated) : false;
  }).length;
  const baseDone = baseLessons.filter(({ lessonId }) => {
    const l = getLesson(lessonId);
    return l ? isLessonCompleted(l, everValidated) : false;
  }).length;
  const projectDone = projectLessons.filter(({ lessonId }) => {
    const l = getLesson(lessonId);
    return l ? isLessonCompleted(l, everValidated) : false;
  }).length;

  const exportTrial = () => {
    downloadTrialRecord(useCourseStore.getState());
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" role="dialog" aria-modal="true" aria-label="学习总结" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2 className="drawer-title">学习总结</h2>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="关闭学习总结">
            ✕
          </button>
        </div>

        <div className="drawer-body">
          <div className="summary-stats">
            <div className="summary-stat">
              <span className="summary-stat-num">{completedCount}/{total}</span>
              <span className="summary-stat-label">已完成课程</span>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-num">{baseDone}/{baseLessons.length}</span>
              <span className="summary-stat-label">基础课程</span>
            </div>
            <div className="summary-stat">
              <span className="summary-stat-num">{projectDone}/{projectLessons.length}</span>
              <span className="summary-stat-label">综合项目</span>
            </div>
          </div>

          <h3 className="summary-section-title">能力地图</h3>
          <ul className="skill-map">
            {SKILLS.map((skill) => {
              const l = getLesson(skill.lessonId);
              const mastered = l ? isLessonCompleted(l, everValidated) : false;
              return (
                <li key={skill.lessonId} className={`skill-item ${mastered ? 'is-mastered' : 'is-locked'}`}>
                  <span className="skill-icon" aria-hidden="true">{mastered ? '✓' : '○'}</span>
                  {skill.name}
                </li>
              );
            })}
          </ul>

          <h3 className="summary-section-title">课程进度</h3>
          {chapterList.map((chapter) => {
            const lessons = chapter.lessonIds.map((id) => ({ id, lesson: getLesson(id) })).filter((x) => x.lesson);
            if (lessons.length === 0) return null;
            return (
              <div key={chapter.id} className="summary-chapter">
                <h4 className="summary-chapter-title">{chapter.title}</h4>
                <ul className="summary-lessons">
                  {lessons.map(({ id, lesson }) => {
                    const status = getLessonStatus(id, everValidated);
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          className={`summary-lesson-row ${id === currentLessonId ? 'is-current' : ''}`}
                          onClick={() => {
                            onSelectLesson(id);
                            onClose();
                          }}
                        >
                          <span className="summary-status" aria-hidden="true">{STATUS_ICON[status]}</span>
                          <span className="summary-lesson-title">{lesson!.title}</span>
                          <span className="summary-lesson-state">
                            {status === 'completed' ? '已完成' : status === 'locked' ? '未解锁' : '学习中'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          <div className="summary-footer">
            <button type="button" className="btn btn-primary" onClick={onClose}>
              回到课程复习
            </button>
            <div className="summary-trial-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={onReopenWelcome}>
                重新查看欢迎介绍
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={exportTrial}>
                导出试玩记录
              </button>
              {!confirmReset ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(true)}>
                  重新开始学习
                </button>
              ) : (
                <span className="reset-confirm">
                  这会清除当前浏览器中的课程进度、代码和程序输入，且无法撤销。确定重新开始吗？
                  <button type="button" className="btn btn-danger-sm" onClick={onReset}>
                    确定重新开始
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>
                    取消
                  </button>
                </span>
              )}
            </div>
            <p className="summary-save-note">Demo 版 · 学习记录仅保存在当前浏览器</p>
          </div>
        </div>
      </div>
    </div>
  );
}

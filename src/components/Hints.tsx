import { useState } from 'react';
import type { Hint } from '../course/types';

interface HintsProps {
  hints: Hint[];
  /** 进入变式题后的解题提示（变式数据/通用结构） */
  variantHints?: Hint[];
  /** 是否处于变式题状态（已查看原题完整答案） */
  isVariant?: boolean;
  revealedLevel: number;
  onReveal: (level: number) => void;
}

const LEVEL_LABEL: Record<number, string> = {
  1: '第一步 · 概念',
  2: '第二步 · 结构',
  3: '完整答案',
};

export function Hints({ hints, variantHints, isVariant, revealedLevel, onReveal }: HintsProps) {
  const [open, setOpen] = useState(false);
  const [showOriginalAnswer, setShowOriginalAnswer] = useState(false);
  const effectiveHints = isVariant && variantHints && variantHints.length > 0 ? variantHints : hints;
  const originalAnswer = hints.find((h) => h.level === 3);

  if (hints.length === 0 && (!variantHints || variantHints.length === 0)) return null;

  const sorted = [...effectiveHints].sort((a, b) => a.level - b.level);

  return (
    <section className="hints" aria-label="渐进提示">
      {isVariant && (
        <p className="variant-notice">💡 你已经看过原题答案，现在请完成一道数字不同的题。</p>
      )}

      <button type="button" className="hints-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="hints-toggle-icon" aria-hidden="true">{open ? '▾' : '▸'}</span>
        需要一点提示？
        {revealedLevel > 0 && !isVariant && <span className="hints-used">已用 {revealedLevel}/{hints.length} 级</span>}
      </button>

      {open && (
        <div className="hints-list">
          {isVariant && originalAnswer && (
            <div className="original-answer">
              <button
                type="button"
                className="original-answer-toggle"
                onClick={() => setShowOriginalAnswer((v) => !v)}
                aria-expanded={showOriginalAnswer}
              >
                {showOriginalAnswer ? '收起' : '查看'}刚才的参考答案（数字不同）
              </button>
              {showOriginalAnswer && originalAnswer.code && (
                <pre className="hint-code">
                  <code>{originalAnswer.code}</code>
                </pre>
              )}
            </div>
          )}

          {sorted.map((hint) => {
            const unlocked = isVariant ? true : revealedLevel >= hint.level; // 变式提示全部可看
            const canUnlock = revealedLevel >= hint.level - 1;
            return (
              <div key={hint.level} className={`hint-card ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
                <div className="hint-head">
                  <span className="hint-badge">提示 {hint.level}</span>
                  <span className="hint-title">{LEVEL_LABEL[hint.level] ?? hint.title}</span>
                  {!unlocked && (
                    <button
                      type="button"
                      className="hint-unlock"
                      disabled={!canUnlock}
                      onClick={() => onReveal(hint.level)}
                    >
                      {canUnlock ? '查看' : '先看上一级'}
                    </button>
                  )}
                </div>
                {unlocked && (
                  <div className="hint-content">
                    <p>{hint.content}</p>
                    {hint.code && (
                      <pre className="hint-code">
                        <code>{hint.code}</code>
                      </pre>
                    )}
                    {!isVariant && hint.level === 3 && (
                      <p className="hint-variant-note">💡 查看完整答案后，需要再完成一道变化题才能算真正完成。</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

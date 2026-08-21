import type { ReactNode } from 'react';

/** 把反引号包裹的内容渲染成 <code>，把 \n\n 拆成段落（用于讲解文本） */
export function RichText({ text }: { text: string }) {
  const paras = text.split(/\n\n+/);
  return (
    <>
      {paras.map((p, i) => (
        <p key={i}>{renderInline(p)}</p>
      ))}
    </>
  );
}

function renderInline(s: string): ReactNode[] {
  const parts = s.split('`');
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return (
        <code key={i} className="inline-code">
          {part}
        </code>
      );
    }
    return part;
  });
}

import { useEffect, useRef } from 'react';
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';

/** 面向初学者的编辑器主题：更大的字号、清晰的行号、柔和的配色 */
const beginnerTheme = EditorView.theme({
  '&': {
    fontSize: '16px',
    height: 'auto', // 高度随内容自适应，由外层容器限制最大高度并滚动
  },
  '.cm-content': {
    fontFamily: '"Cascadia Code", Consolas, "JetBrains Mono", monospace',
    lineHeight: '1.7',
    padding: '10px 0',
    caretColor: '#4f6ef7',
  },
  '.cm-line': {
    padding: '0 12px 0 4px',
  },
  '.cm-gutters': {
    backgroundColor: '#f4f6fb',
    color: '#9aa4bf',
    border: 'none',
    borderRight: '1px solid #e6eaf3',
    fontFamily: '"Cascadia Code", Consolas, monospace',
    fontSize: '14px',
  },
  '.cm-activeLine': {
    backgroundColor: '#eef2ff',
  },
  '.cm-activeLineGutter': {
    backgroundColor: '#e4e9fb',
    color: '#4f6ef7',
  },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
    backgroundColor: '#d7defb',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-scroller': {
    fontFamily: 'inherit',
    // 高度随内容自适应（编辑器整体撑开），由外层容器限制最大高度并滚动
    overflow: 'hidden',
  },
});

/** 编辑器可视高度上限：代码较多时内部滚动，避免占满整屏 */
const MAX_EDITOR_HEIGHT = 420;

interface EditorProps {
  value: string;
  onChange: (value: string) => void;
  /** 行数较少时的最小可视高度（px） */
  minHeight?: number;
  ariaLabel?: string;
}

export function Editor({ value, onChange, minHeight = 180, ariaLabel }: EditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    if (!hostRef.current) return;
    const state = EditorState.create({
      doc: valueRef.current,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        python(),
        syntaxHighlighting(defaultHighlightStyle),
        beginnerTheme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
        EditorView.lineWrapping,
      ],
    });
    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // 外部值变化（如「重置」）：仅当编辑器未聚焦且内容不同步时替换文档
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current === value) return;
    const hasFocus = view.hasFocus;
    if (!hasFocus) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      className="editor-host"
      style={{ minHeight, maxHeight: MAX_EDITOR_HEIGHT, overflow: 'auto' }}
      role="textbox"
      aria-label={ariaLabel ?? 'Python 代码编辑器'}
      aria-multiline="true"
    />
  );
}

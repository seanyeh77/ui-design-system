import * as React from 'react';
import { announce } from '../../announce';
import { tr } from '../../i18n';
import { cx } from '../../internal/util';
import { devWarn } from '../../internal/dev';
import { useCopied } from '../../internal/useCopied';
import { Button } from '../Button/Button';
import { Select } from '../Select/Select';
import { tokenize } from '../CodeView/tokens';
import { loadCodeMirror } from './load';
import type { CodeEditorError, EditorInstance, EditorLanguage } from './types';

export type { CodeEditorError, EditorLanguage } from './types';

/** The language names in the menu and the status bar. A bare 「C」 reads like a button, so C is 「C 語言」, as in CodeView. */
const NAMES: Record<EditorLanguage, string> = { c: 'C 語言', cpp: 'C++', py: 'Python', js: 'JavaScript', plain: '純文字' };
const EXT: Record<string, EditorLanguage> = {
  c: 'c',
  h: 'c',
  cc: 'cpp',
  cpp: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  hh: 'cpp',
  py: 'py',
  js: 'js',
  mjs: 'js',
  jsx: 'js',
};
/** CodeView's tokenizer language for the text shown while CodeMirror loads. */
const STATIC_LANG: Record<EditorLanguage, string> = { c: 'c', cpp: 'c', py: 'py', js: 'js', plain: 'plain' };

function languageOfFile(file: string | undefined): EditorLanguage {
  const m = /\.([A-Za-z0-9]+)$/.exec(file || '');
  return (m && EXT[m[1].toLowerCase()]) || 'plain';
}

/** CodeMirror needs layout (it measures text with Range#getClientRects): none in jsdom or on the server, where the
 *  editor stays the read-only text it renders first. */
function canEdit(): boolean {
  return typeof window !== 'undefined' && typeof Range !== 'undefined' && typeof Range.prototype.getClientRects === 'function';
}

/** Moves the cursor of a CodeEditor from the page. */
export interface CodeEditorHandle {
  /** Puts the cursor at a line (and column, both from 1), scrolls it into view and focuses the editor. */
  goTo: (line: number, column?: number) => void;
  /** Focuses the editor. */
  focus: () => void;
}

export interface CodeEditorProps {
  /** Accessible name of the code area, e.g. 「程式碼」 or the file name. Required. */
  label: string;
  /** The code (controlled); pass onChange with it. */
  value?: string;
  /** The starting code when uncontrolled. */
  defaultValue?: string;
  /** Receives the whole code after every edit. */
  onChange?: (value: string) => void;
  /** The language (controlled). Default: defaultLanguage, else the first of `languages`, else from fileName's extension. */
  language?: EditorLanguage;
  /** The starting language when uncontrolled. */
  defaultLanguage?: EditorLanguage;
  /** Receives the language the reader picks in the menu. */
  onLanguageChange?: (language: EditorLanguage) => void;
  /** The languages in the menu at the top; with fewer than 2 the language is plain text there. */
  languages?: EditorLanguage[];
  /** The file name at the left of the top bar, e.g. `main.cpp`. */
  fileName?: string;
  /** Compile errors: each marks its whole line in light red with the message at the end, and the status bar counts them. */
  errors?: CodeEditorError[];
  /** No editing: the code can still be selected and copied; 「重設」 is hidden. */
  readOnly?: boolean;
  /** Height of the code area (number in px, or any CSS length): it scrolls inside. Default: grows with the code, 10 lines at least. */
  height?: number | string;
  /** The page's own buttons at the right end of the top bar, e.g. a primary 「送出」. */
  actions?: React.ReactNode;
  /** The code 「重設」 puts back (undoable with Ctrl Z); with this or onReset the top bar shows 「重設」. */
  resetValue?: string;
  /** Called when the reader presses 「重設」, after the code is set to resetValue (if given). */
  onReset?: () => void;
  /** goTo(line, column) and focus(). */
  ref?: React.Ref<CodeEditorHandle>;
  /** Ground and colours of the code: the page theme's (default) or deep black and pure white; a page sets it for every code view with data-code-theme on <html>. */
  codeTheme?: 'page' | 'contrast';
  /** Extra class on the root element. */
  className?: string;
}

/** Code the reader writes and edits (CodeMirror 6): line numbers, C, C++, Python and JavaScript highlighting in
 *  CodeView's colours, compile errors at the end of their lines, a top bar and a status bar. Read-only code uses
 *  CodeView. */
export function CodeEditor(props: CodeEditorProps) {
  const {
    label,
    value,
    defaultValue,
    onChange,
    language: languageProp,
    defaultLanguage,
    onLanguageChange,
    languages,
    fileName,
    errors = NO_ERRORS,
    readOnly = false,
    height,
    actions,
    resetValue,
    onReset,
    ref,
    codeTheme,
    className,
  } = props;
  const controlled = value !== undefined;
  const [inner, setInner] = React.useState(defaultValue ?? '');
  const code = controlled ? value : inner;
  const [innerLang, setInnerLang] = React.useState<EditorLanguage>(() => defaultLanguage ?? languages?.[0] ?? languageOfFile(fileName));
  const language = languageProp ?? innerLang;
  const [cursor, setCursor] = React.useState<[number, number]>([1, 1]);
  const [copied, copy] = useCopied();
  const host = React.useRef<HTMLDivElement>(null);
  const editor = React.useRef<EditorInstance | null>(null);

  devWarn(!label, 'CodeEditor', 'label is required: pass label="程式碼" (or the file name) as the accessible name of the code area.');
  devWarn(
    controlled && !onChange && !readOnly,
    'CodeEditor',
    'value without onChange: the page never sees the edits. Pass onChange, defaultValue for an uncontrolled editor, or readOnly.',
  );
  devWarn(
    () => !!languages?.length && !languages.includes(language),
    'CodeEditor',
    () => `language "${language}" is not in languages [${languages?.join(', ')}]: the menu shows nothing chosen. Add it to languages.`,
  );
  devWarn(
    () => errors.some((e) => !Number.isInteger(e.line) || e.line < 1 || e.line > code.split('\n').length),
    'CodeEditor',
    () =>
      `errors has a line outside the code (1 to ${code.split('\n').length}): ${errors
        .filter((e) => !Number.isInteger(e.line) || e.line < 1 || e.line > code.split('\n').length)
        .map((e) => e.line)
        .join(', ')}. It is not shown; pass the compiler's line numbers, counted from 1.`,
  );

  // The callbacks CodeMirror calls read the latest props.
  const latest = React.useRef({ controlled, onChange });
  React.useLayoutEffect(() => {
    latest.current = { controlled, onChange };
  });
  const handleChange = React.useCallback((text: string) => {
    if (!latest.current.controlled) setInner(text);
    latest.current.onChange?.(text);
  }, []);

  // CodeMirror loads on mount; until then (and where it cannot run) the code shows as read-only text in the same frame.
  const first = React.useRef({ code, language, readOnly, label, errors });
  React.useLayoutEffect(() => {
    first.current = { code, language, readOnly, label, errors };
  });
  React.useEffect(() => {
    if (!canEdit()) return;
    let gone = false;
    loadCodeMirror().then(
      (cm) => {
        if (gone || !host.current) return;
        const now = first.current;
        editor.current = cm.createEditor({
          parent: host.current,
          doc: now.code,
          language: now.language,
          readOnly: now.readOnly,
          label: now.label,
          errors: now.errors,
          onChange: handleChange,
          onCursor: (line, column) => setCursor((c) => (c[0] === line && c[1] === column ? c : [line, column])),
        });
      },
      (e: Error) =>
        devWarn(
          true,
          'CodeEditor',
          `CodeMirror did not load (${e.message}): the code stays read-only. With bundle.js, serve codemirror.js from the same folder.`,
        ),
    );
    return () => {
      gone = true;
      editor.current?.destroy();
      editor.current = null;
    };
  }, [handleChange]);

  React.useEffect(() => editor.current?.setDoc(code), [code]);
  React.useEffect(() => editor.current?.setLanguage(language), [language]);
  React.useEffect(() => editor.current?.setReadOnly(readOnly), [readOnly]);
  React.useEffect(() => editor.current?.setLabel(label), [label]);
  React.useEffect(() => editor.current?.setErrors(errors), [errors]);

  React.useImperativeHandle(
    ref,
    () => ({
      goTo: (line, column) => editor.current?.goTo(line, column),
      focus: () => editor.current?.focus(),
    }),
    [],
  );

  const lines = code.split('\n');
  const shown = [...errors]
    .filter((e) => Number.isInteger(e.line) && e.line >= 1 && e.line <= lines.length)
    .sort((a, b) => a.line - b.line || (a.column ?? 1) - (b.column ?? 1));
  const name = tr(NAMES[language]);

  const pickLanguage = (l: EditorLanguage) => {
    if (languageProp === undefined) setInnerLang(l);
    onLanguageChange?.(l);
  };
  const reset = () => {
    if (resetValue !== undefined) {
      if (editor.current) editor.current.setDoc(resetValue, true);
      else handleChange(resetValue);
      announce(tr('已重設'));
    }
    onReset?.();
  };

  const style = { '--ce-height': typeof height === 'number' ? height + 'px' : height } as React.CSSProperties;
  return (
    <div className={cx('ui-ce', 'ui-code-ground', height !== undefined && 'has-height', readOnly && 'is-readonly', className)} data-code-theme={codeTheme}>
      <div className="ui-ce-bar">
        {fileName ? <span className="ui-ce-file">{fileName}</span> : null}
        {languages && languages.length > 1 ? (
          <Select<EditorLanguage>
            className="ui-ce-lang"
            label={tr('程式語言')}
            hideLabel
            value={language}
            onChange={pickLanguage}
            options={languages.map((l) => ({ value: l, label: tr(NAMES[l]) }))}
            disabled={readOnly}
          />
        ) : null}
        <span className="ui-ce-tools">
          {!readOnly && (resetValue !== undefined || onReset) ? (
            <Button variant="quiet" onClick={reset}>
              {tr('重設')}
            </Button>
          ) : null}
          <Button variant="quiet" className={cx(copied && 'is-copied')} onClick={() => copy(editor.current?.doc() ?? code)}>
            {copied ? tr('已複製') : tr('複製')}
          </Button>
          {actions}
        </span>
      </div>
      <div className="ui-ce-body" style={style}>
        <div className="ui-ce-host" ref={host} />
        <StaticCode lines={lines} language={language} errors={shown} label={label} />
      </div>
      <div className="ui-ce-status">
        <span className="ui-ce-pos">{tr('第 {l} 行，第 {c} 欄', { l: cursor[0], c: cursor[1] })}</span>
        <span>{name}</span>
        {shown.length ? (
          <button type="button" className="ui-ce-errors" onClick={() => editor.current?.goTo(shown[0].line, shown[0].column)}>
            {shown.length === 1 ? tr('1 個錯誤') : tr('{n} 個錯誤', { n: shown.length })}
          </button>
        ) : null}
      </div>
    </div>
  );
}

const NO_ERRORS: CodeEditorError[] = [];

/** The code before CodeMirror runs (and on the server, and in jsdom): the same lines, numbers, colours and error marks,
 *  not editable. Hidden by CSS once CodeMirror has drawn into the host before it. */
function StaticCode({ lines, language, errors, label }: { lines: string[]; language: EditorLanguage; errors: CodeEditorError[]; label: string }) {
  const tokens = tokenize(lines, STATIC_LANG[language]);
  const byLine = new Map<number, string[]>();
  for (const e of errors) byLine.set(e.line, [...(byLine.get(e.line) ?? []), e.message]);
  return (
    <div
      className="ui-ce-static"
      role="textbox"
      aria-multiline="true"
      aria-readonly="true"
      aria-label={label}
      style={{ '--ce-digits': Math.max(2, String(lines.length).length) } as React.CSSProperties}
    >
      {lines.map((line, i) => {
        const messages = byLine.get(i + 1);
        return (
          <div key={i} className={cx('ui-ce-sline', messages && 'is-error')}>
            <span className="ui-ce-snum" aria-hidden="true">
              {i + 1}
            </span>
            <span className="ui-ce-stext">
              {(tokens[i] ?? [['', line]]).map(([cls, text], j) =>
                cls ? (
                  <span key={j} className={cls}>
                    {text}
                  </span>
                ) : (
                  text
                ),
              )}
              {messages ? <span className="ui-ce-msg">{messageText(messages.join('；'))}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function messageText(text: string): React.ReactNode[] {
  return text.split('`').map((part, i) =>
    i % 2 ? (
      <code key={i} className="ui-ce-msgcode">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/* The types shared by CodeEditor and its CodeMirror module (cm.ts). No runtime code: CodeEditor imports only these, so
   CodeMirror itself loads later, through load.ts. */

/** A language CodeEditor highlights: C, C++, Python, JavaScript or plain text. */
export type EditorLanguage = 'c' | 'cpp' | 'py' | 'js' | 'plain';

/** A compile error the page reports: the whole line gets a light red ground and the message at its end. */
export interface CodeEditorError {
  /** Line number, from 1. */
  line: number;
  /** Column, from 1: where 「移到錯誤」 puts the cursor. Default: the first character of the line. */
  column?: number;
  /** The compiler's message, e.g. 「缺少「;」」; text in backticks shows as code. */
  message: string;
}

/** What CodeEditor passes to createEditor. */
export interface EditorOptions {
  parent: HTMLElement;
  doc: string;
  language: EditorLanguage;
  readOnly: boolean;
  label: string;
  errors: readonly CodeEditorError[];
  /** Called after every change the reader makes (and setDoc), with the whole text. */
  onChange: (doc: string) => void;
  /** Called when the cursor moves: line and column from 1. */
  onCursor: (line: number, column: number) => void;
}

/** A running editor, as createEditor returns it. */
export interface EditorInstance {
  /** Replaces the whole text; undoable (Ctrl Z) when `undoable`. */
  setDoc(doc: string, undoable?: boolean): void;
  doc(): string;
  setLanguage(language: EditorLanguage): void;
  setReadOnly(readOnly: boolean): void;
  setLabel(label: string): void;
  setErrors(errors: readonly CodeEditorError[]): void;
  /** Puts the cursor at a line (and column), scrolls it into view and focuses the editor. */
  goTo(line: number, column?: number): void;
  focus(): void;
  destroy(): void;
}

/** What cm.ts exports (and codemirror.js sets as window.UICodeMirror). */
export interface CodeMirrorModule {
  createEditor(options: EditorOptions): EditorInstance;
}

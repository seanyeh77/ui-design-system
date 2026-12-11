/* CodeEditor's CodeMirror 6 setup: everything that imports CodeMirror is here, loaded on demand (load.ts), so the
   component's own module and bundle.js stay small. bundle.js loads it as dist/codemirror.js (window.UICodeMirror).
   The syntax colours are CodeView's classes (is-keyword, is-constant, is-string, is-comment), styled in CodeEditor.css,
   so both look the same in both themes. */
import { Annotation, Compartment, EditorSelection, EditorState, RangeSet, StateEffect, StateField, Transaction, type Extension } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  GutterMarker,
  WidgetType,
  drawSelection,
  gutterLineClass,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type Command,
  type DecorationSet,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentLess, indentMore } from '@codemirror/commands';
import { bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { tagHighlighter, tags as t } from '@lezer/highlight';
import { cpp } from '@codemirror/lang-cpp';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import type { CodeEditorError, EditorInstance, EditorLanguage, EditorOptions } from './types';

const INDENT = 4;

function languageExtension(language: EditorLanguage): Extension {
  if (language === 'c' || language === 'cpp') return cpp();
  if (language === 'py') return python();
  if (language === 'js') return javascript({ typescript: false });
  return [];
}

/* CodeView's four colours: keywords (types and true/false/null included, as CodeView's keyword lists have them),
   numbers and CONSTANTS, strings, comments; everything else is plain ink. */
const highlighter = tagHighlighter([
  { tag: [t.keyword, t.standard(t.typeName), t.bool, t.null, t.self], class: 'is-keyword' },
  { tag: [t.number, t.constant(t.variableName), t.constant(t.name)], class: 'is-constant' },
  { tag: [t.string, t.special(t.string), t.character], class: 'is-string' },
  { tag: t.comment, class: 'is-comment' },
]);

/* Tab: 4 spaces at the cursor (to the next multiple of 4 columns); with a selection, the selected lines move in by 4.
   Escape then Tab leaves the editor (CodeMirror's own keyboard escape). */
const tab: Command = (view) => {
  if (view.state.readOnly) return false;
  if (view.state.selection.ranges.some((r) => !r.empty)) return indentMore(view);
  view.dispatch(
    view.state.update(
      view.state.changeByRange((range) => {
        const line = view.state.doc.lineAt(range.head);
        const n = INDENT - ((range.head - line.from) % INDENT);
        return { changes: { from: range.head, insert: ' '.repeat(n) }, range: EditorSelection.cursor(range.head + n) };
      }),
      { scrollIntoView: true, userEvent: 'input.indent' },
    ),
  );
  return true;
};

/* Errors from the page: kept by line number (the compiler's numbering) until the page passes new ones. */
const setErrors = StateEffect.define<readonly CodeEditorError[]>();
const errorsField = StateField.define<readonly CodeEditorError[]>({
  create: () => [],
  update: (value, tr) => {
    for (const e of tr.effects) if (e.is(setErrors)) return e.value;
    return value;
  },
});

/** Text in backticks as code, the rest as text. */
function messageNodes(text: string): Node[] {
  return text.split('`').map((part, i) => {
    if (i % 2 === 0) return document.createTextNode(part);
    const code = document.createElement('code');
    code.className = 'ui-ce-msgcode';
    code.textContent = part;
    return code;
  });
}

class ErrorMessage extends WidgetType {
  constructor(readonly messages: readonly string[]) {
    super();
  }
  eq(other: ErrorMessage) {
    return other.messages.join('\n') === this.messages.join('\n');
  }
  toDOM() {
    const el = document.createElement('span');
    el.className = 'ui-ce-msg';
    this.messages.forEach((m, i) => {
      if (i) el.append(document.createTextNode('；'));
      el.append(...messageNodes(m));
    });
    return el;
  }
}

const errorGutter = new (class extends GutterMarker {
  elementClass = 'is-error';
})();

/** The error lines that exist in the text, each with its messages in order. */
function errorLines(state: EditorState): [line: number, messages: string[]][] {
  const by = new Map<number, string[]>();
  for (const e of state.field(errorsField))
    if (Number.isInteger(e.line) && e.line >= 1 && e.line <= state.doc.lines) by.set(e.line, [...(by.get(e.line) ?? []), e.message]);
  return [...by].sort((a, b) => a[0] - b[0]);
}

const errorDecorations = EditorView.decorations.compute([errorsField, 'doc'], (state): DecorationSet => {
  const ranges = errorLines(state).flatMap(([n, messages]) => {
    const line = state.doc.line(n);
    return [Decoration.line({ class: 'is-error' }).range(line.from), Decoration.widget({ widget: new ErrorMessage(messages), side: 1 }).range(line.to)];
  });
  return Decoration.set(ranges, true);
});

const errorGutterLines = gutterLineClass.compute([errorsField, 'doc'], (state) =>
  RangeSet.of(errorLines(state).map(([n]) => errorGutter.range(state.doc.line(n).from))),
);

/* The look CodeMirror's base theme sets (gutter colours, cursor, selection, outline) replaced with tokens. These rules
   must live in a CodeMirror theme: the base theme is an unlayered <style>, which beats the system's layered CSS. */
const theme = EditorView.theme({
  '&': { color: 'var(--ink)', backgroundColor: 'transparent', height: '100%' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '22px', minHeight: 'inherit' },
  '.cm-content': { padding: '8px 0', caretColor: 'var(--ink)' },
  '.cm-line': { padding: '0 var(--space-3) 0 0' },
  '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--ink-muted)', border: 'none' },
  '.cm-lineNumbers .cm-gutterElement': {
    boxSizing: 'border-box',
    minWidth: 'calc(2ch + 28px)',
    padding: '0 var(--space-4) 0 var(--space-3)',
    fontVariantNumeric: 'tabular-nums',
  },
  '.cm-activeLine': { backgroundColor: 'var(--ce-active)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--ce-active)', color: 'var(--ink)' },
  '.cm-line.is-error, .cm-line.is-error.cm-activeLine': { backgroundColor: 'var(--ce-error)' },
  '.cm-gutterElement.is-error, .cm-gutterElement.is-error.cm-activeLineGutter': {
    backgroundColor: 'var(--ce-error)',
    color: 'var(--danger-text)',
    fontWeight: '600',
  },
  '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--accent)', marginLeft: '-1px' },
  '.cm-selectionBackground': { backgroundColor: 'var(--ce-selection)' },
  '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground': { backgroundColor: 'var(--ce-selection)' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--ce-selection)', outline: 'none' },
  '.cm-nonmatchingBracket, &.cm-focused .cm-nonmatchingBracket': { backgroundColor: 'transparent' },
});

/* CodeMirror mounts its styles with style-mod, which puts a <style> in <head> when the root is a Document: a page
   whose CSP allows only its own style sheets (style-src 'self') blocks it and the editor loses its layout. Handed a
   root with no `head` that has `adoptedStyleSheets`, style-mod writes the same rules to a constructed CSSStyleSheet
   instead, which CSP does not block. So while the view mounts its styles, its root reads as such a stand-in for the
   document (one per document: style-mod keeps its sheet on it). A shadow root already takes that path. */
const sheetRoots = new WeakMap<Document, object>();
function sheetRoot(doc: Document): object {
  let root = sheetRoots.get(doc);
  if (!root) {
    root = {
      ownerDocument: doc,
      get adoptedStyleSheets() {
        return doc.adoptedStyleSheets;
      },
      set adoptedStyleSheets(sheets: CSSStyleSheet[]) {
        doc.adoptedStyleSheets = sheets;
      },
    };
    sheetRoots.set(doc, root);
  }
  return root;
}

class SheetView extends EditorView {}
// mountStyles is private in CodeMirror's types, so it is defined on the subclass's prototype rather than overridden.
const baseMount = (EditorView.prototype as unknown as { mountStyles(this: EditorView): void }).mountStyles;
Object.defineProperty(SheetView.prototype, 'mountStyles', {
  configurable: true,
  writable: true,
  value(this: EditorView) {
    const view = this as unknown as { _root: Document | ShadowRoot };
    const root = view._root;
    if (root.nodeType !== 9 || !Array.isArray((root as Document).adoptedStyleSheets) || !(root as Document).defaultView?.CSSStyleSheet) {
      baseMount.call(this);
      return;
    }
    view._root = sheetRoot(root as Document) as Document;
    try {
      baseMount.call(this);
    } finally {
      view._root = root;
    }
  },
});

/** A change CodeEditor makes to match its `value` prop: not the reader's, so onChange is not called and Ctrl Z skips it. */
const fromProps = Annotation.define<boolean>();

function createEditor(options: EditorOptions): EditorInstance {
  const language = new Compartment();
  const readOnly = new Compartment();
  const label = new Compartment();
  const readOnlyExt = (ro: boolean) => [EditorState.readOnly.of(ro), EditorView.contentAttributes.of(ro ? { 'aria-readonly': 'true' } : {})];
  const labelExt = (l: string) => EditorView.contentAttributes.of({ 'aria-label': l });
  const view = new SheetView({
    parent: options.parent,
    state: EditorState.create({
      doc: options.doc,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        drawSelection(),
        history(),
        indentOnInput(),
        bracketMatching(),
        EditorState.tabSize.of(INDENT),
        indentUnit.of(' '.repeat(INDENT)),
        EditorView.lineWrapping,
        keymap.of([{ key: 'Tab', run: tab, shift: indentLess }, ...defaultKeymap, ...historyKeymap]),
        syntaxHighlighting(highlighter),
        theme,
        errorsField.init(() => options.errors),
        errorDecorations,
        errorGutterLines,
        language.of(languageExtension(options.language)),
        readOnly.of(readOnlyExt(options.readOnly)),
        label.of(labelExt(options.label)),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !u.transactions.some((tr) => tr.annotation(fromProps))) options.onChange(u.state.doc.toString());
          if (u.docChanged || u.selectionSet) {
            const head = u.state.selection.main.head;
            const line = u.state.doc.lineAt(head);
            options.onCursor(line.number, head - line.from + 1);
          }
        }),
      ],
    }),
  });
  const reconfigure = (c: Compartment, ext: Extension) => view.dispatch({ effects: c.reconfigure(ext) });
  return {
    setDoc(doc, undoable) {
      if (doc === view.state.doc.toString()) return;
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: doc },
        annotations: undoable ? [] : [fromProps.of(true), Transaction.addToHistory.of(false)],
      });
    },
    doc: () => view.state.doc.toString(),
    setLanguage: (l) => reconfigure(language, languageExtension(l)),
    setReadOnly: (ro) => reconfigure(readOnly, readOnlyExt(ro)),
    setLabel: (l) => reconfigure(label, labelExt(l)),
    setErrors: (errors) => view.dispatch({ effects: setErrors.of(errors) }),
    goTo(n, column) {
      const doc = view.state.doc;
      const line = doc.line(Math.min(Math.max(1, Math.trunc(n) || 1), doc.lines));
      const pos = line.from + Math.min(Math.max(0, (column ?? 1) - 1), line.length);
      view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
      view.focus();
    },
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}

export { createEditor };

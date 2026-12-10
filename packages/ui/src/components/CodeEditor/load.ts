/* Loads CodeEditor's CodeMirror module on first use, as its own chunk. bundle.js swaps this file for load-script.ts
   (tsdown.config.ts), which loads dist/codemirror.js beside it instead. */
import type { CodeMirrorModule } from './types';

let loading: Promise<CodeMirrorModule> | undefined;

/** The CodeMirror module, loaded once. */
export function loadCodeMirror(): Promise<CodeMirrorModule> {
  loading ??= import('./cm');
  return loading;
}

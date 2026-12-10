/* dist/codemirror.js: CodeEditor's CodeMirror module for pages on bundle.js, which loads it on first use
   (load-script.ts). */
import { createEditor } from './cm';
import type { CodeMirrorModule } from './types';

(window as Window & { UICodeMirror?: CodeMirrorModule }).UICodeMirror = { createEditor };

/* bundle.js's loader for CodeEditor's CodeMirror module: a <script> for codemirror.js from the folder bundle.js was
   loaded from, which sets window.UICodeMirror. Keeps CodeMirror (about 400 KB) out of bundle.js. */
import type { CodeMirrorModule } from './types';

declare global {
  interface Window {
    UICodeMirror?: CodeMirrorModule;
  }
}

// Read while bundle.js runs: document.currentScript is only set then.
const base = typeof document !== 'undefined' ? (document.currentScript as HTMLScriptElement | null)?.src : undefined;

let loading: Promise<CodeMirrorModule> | undefined;

/** The CodeMirror module, loaded once. */
export function loadCodeMirror(): Promise<CodeMirrorModule> {
  loading ??= new Promise<CodeMirrorModule>((resolve, reject) => {
    if (window.UICodeMirror) return resolve(window.UICodeMirror);
    if (!base) return reject(new Error('the address of bundle.js is unknown'));
    const script = document.createElement('script');
    script.src = new URL('codemirror.js', base).href;
    script.async = true;
    script.onload = () => (window.UICodeMirror ? resolve(window.UICodeMirror) : reject(new Error(`${script.src} did not set window.UICodeMirror`)));
    script.onerror = () => reject(new Error(`could not load ${script.src}`));
    document.head.append(script);
  });
  // A failed load can be tried again on the next mount.
  loading.catch(() => (loading = undefined));
  return loading;
}

import * as React from 'react';
import { announce } from '../announce';
import { tr } from '../i18n';
import { copyText } from './util';

/** A copy button's state, shared by CodeView and LogView: copy(text) puts the text on the clipboard, says 「已複製」
 *  and keeps `copied` true for 2 s (the button shows a check); a refused clipboard calls onError. */
export function useCopied(): [copied: boolean, copy: (text: string, onDone?: () => void, onError?: () => void) => void] {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const copy = React.useCallback((text: string, onDone?: () => void, onError?: () => void) => {
    copyText(text).then(
      () => {
        setCopied(true);
        announce(tr('已複製'));
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2000);
        onDone?.();
      },
      () => onError?.(),
    );
  }, []);
  return [copied, copy];
}

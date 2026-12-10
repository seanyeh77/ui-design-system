import '../styles.css';
import '@seanyeh77/tokens/tokens.css';
import { afterEach, beforeEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import { cleanup } from '@testing-library/react';

// Unmount after each test so roles and names stay unique.
afterEach(cleanup);

// The real pointer stays where the last test left it, and a component rendered under it gets hovered (a chart then
// shows the hovered value instead of the first one the keyboard expects). Park it in the corner before each test.
const corner = document.createElement('div');
corner.setAttribute('data-test-pointer-park', '');
corner.style.cssText = 'position:fixed;right:0;bottom:0;width:2px;height:2px;z-index:2147483647';
beforeEach(async () => {
  document.body.append(corner);
  try {
    await userEvent.hover(corner);
  } catch {
    /* a touch emulation without a mouse: nothing is hovered */
  }
  corner.remove();
});

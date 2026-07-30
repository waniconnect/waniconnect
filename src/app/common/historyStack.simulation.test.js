/**
 * Pure simulation of history decisions. Models real HTML History:
 * - push truncates forward
 * - replace does NOT truncate forward
 */

function createFakeHistory(initialPath = '/home') {
  const entries = [{ path: initialPath }];
  let index = 0;
  const ops = [];

  return {
    get path() {
      return entries[index].path;
    },
    get index() {
      return index;
    },
    get stack() {
      return entries.map((e) => e.path);
    },
    get forward() {
      return entries.slice(index + 1).map((e) => e.path);
    },
    get ops() {
      return ops.slice();
    },
    push(path) {
      entries.splice(index + 1);
      entries.push({ path });
      index = entries.length - 1;
      ops.push({ type: 'PUSH', path, stack: this.stack.slice(), index });
    },
    replace(path) {
      entries[index] = { path };
      ops.push({ type: 'REPLACE', path, stack: this.stack.slice(), index, forward: this.forward.slice() });
    },
    go(delta) {
      const next = index + delta;
      if (next < 0 || next >= entries.length) {
        ops.push({ type: 'GO_BLOCKED', delta, stack: this.stack.slice(), index });
        return;
      }
      index = next;
      ops.push({ type: 'POP', path: this.path, delta, stack: this.stack.slice(), index });
    },
  };
}

/** leaveDrillIn: pop, replace tip, push (hash bump) to discard forward. */
function simulateLeaveDrillInDiscardForward() {
  const h = createFakeHistory('/home');
  h.replace('/profile/me/view');
  h.push('/settings');
  h.go(-1); // → Candidate; Settings in forward
  h.replace('/matches'); // tip Matches; Settings still forward
  h.push('/matches#wani-discard'); // discard-forward (URL must change for WebKit)
  h.replace('/matches');
  return {
    finalStack: h.stack,
    finalPath: h.path,
    forward: h.forward,
    settingsStillInStack: h.stack.some((p) => p.includes('settings')),
    edgeSwipeBackWouldReveal: h.stack[h.index - 1] || null,
  };
}

describe('history stack: drill-in forward pollution', () => {
  test('leaveDrillIn pop+replace+discard-forward clears Settings from forward', () => {
    const result = simulateLeaveDrillInDiscardForward();
    expect(result.settingsStillInStack).toBe(false);
    expect(result.forward).toEqual([]);
    expect(result.finalPath).toBe('/matches');
    // Same-URL duplicate under tip — not Settings
    expect(result.edgeSwipeBackWouldReveal).toBe('/matches');
  });
});

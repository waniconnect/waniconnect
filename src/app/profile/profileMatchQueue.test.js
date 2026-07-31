import {
  buildProfileNavState,
  normalizeMatchQueue,
  resolveEffectiveMatchQueue,
  resolveNextMatch,
  resolvePreviousMatch,
} from './profileMatchQueue';

describe('profileMatchQueue', () => {
  it('normalizes ids and drops duplicates', () => {
    const queue = normalizeMatchQueue([
      { id: 'a', name: 'A' },
      { profileId: 'b', fullName: 'B' },
      { id: 'a', name: 'A2' },
      { name: 'NoId' },
    ]);
    expect(queue).toEqual([
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
    ]);
  });

  it('resolves the next match after the current id', () => {
    const queue = [
      { id: '1', name: 'One' },
      { id: '2', name: 'Two' },
      { id: '3', name: 'Three' },
    ];
    expect(resolveNextMatch(queue, '1')).toEqual({ id: '2', name: 'Two' });
    expect(resolveNextMatch(queue, '3')).toBeNull();
    expect(resolveNextMatch(queue, '3', { wrap: true })).toEqual({ id: '1', name: 'One' });
    expect(resolveNextMatch(queue, 'missing')).toBeNull();
    expect(resolveNextMatch([{ id: '1', name: 'Only' }], '1')).toBeNull();
  });

  it('buildProfileNavState only attaches queues with 2+ entries', () => {
    expect(buildProfileNavState({ profileId: 'x', matchQueue: [{ id: 'x', name: 'X' }] })).toEqual({
      profileId: 'x',
    });
    expect(
      buildProfileNavState({
        profileId: 'x',
        matchQueue: [
          { id: 'x', name: 'X' },
          { id: 'y', name: 'Y' },
        ],
        matchQueueSource: 'search',
        returnTo: '/search',
      }),
    ).toEqual({
      profileId: 'x',
      matchQueue: [
        { id: 'x', name: 'X' },
        { id: 'y', name: 'Y' },
      ],
      matchQueueSource: 'search',
      returnTo: '/search',
    });
  });

  it('resolves previous match before the current id', () => {
    const queue = [
      { id: '1', name: 'One' },
      { id: '2', name: 'Two' },
      { id: '3', name: 'Three' },
    ];
    expect(resolvePreviousMatch(queue, '2')).toEqual({ id: '1', name: 'One' });
    expect(resolvePreviousMatch(queue, '1')).toBeNull();
    expect(resolvePreviousMatch(queue, 'missing')).toBeNull();
  });

  it('falls back to similar profiles when nav queue has no next', () => {
    const resolved = resolveEffectiveMatchQueue({
      navQueue: [],
      currentId: 'me',
      currentName: 'Current',
      similarProfiles: [
        { id: 's1', name: 'Similar One' },
        { id: 's2', name: 'Similar Two' },
      ],
    });
    expect(resolved.source).toBe('similar');
    expect(resolved.next).toEqual({ id: 's1', name: 'Similar One' });
    expect(resolved.queue.map((e) => e.id)).toEqual(['me', 's1', 's2']);
  });

  it('prefers nav queue when it still has a next entry', () => {
    const resolved = resolveEffectiveMatchQueue({
      navQueue: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      navSource: 'search',
      currentId: 'a',
      currentName: 'A',
      similarProfiles: [{ id: 's1', name: 'S' }],
    });
    expect(resolved.source).toBe('search');
    expect(resolved.next).toEqual({ id: 'b', name: 'B' });
  });

  it('wraps search queues at the end so pull-up never dead-ends', () => {
    const resolved = resolveEffectiveMatchQueue({
      navQueue: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      navSource: 'search',
      currentId: 'b',
      currentName: 'B',
      similarProfiles: [{ id: 's1', name: 'S' }],
    });
    expect(resolved.source).toBe('search');
    expect(resolved.next).toEqual({ id: 'a', name: 'A' });
  });
});

import { scoreStaffPassword } from './staffAccess';

describe('scoreStaffPassword', () => {
  it('treats empty and short values as weak', () => {
    expect(scoreStaffPassword('').label).toBe('Enter a password');
    expect(scoreStaffPassword('abc').tone).toBe('red');
  });

  it('scores mixed longer passwords higher', () => {
    expect(scoreStaffPassword('abcdefgh').label).toBe('Weak');
    expect(scoreStaffPassword('Abcdef12').label).toMatch(/Fair|Good/);
    expect(scoreStaffPassword('Abcdef12!xyz').label).toBe('Strong');
  });
});

import {
  getNotificationActionLabel,
  getNotificationCategory,
  getNotificationVisual,
  resolveNotificationDestination,
} from './notificationUtils';

describe('notificationUtils catalog', () => {
  it('maps INTEREST_DECLINED to interest_denied', () => {
    expect(getNotificationCategory('INTEREST_DECLINED')).toBe('interest_denied');
    expect(getNotificationVisual('INTEREST_DECLINED').label).toBe('Declined');
  });

  it('maps MUTUAL_MATCH and PROFILE_VIEWED', () => {
    expect(getNotificationCategory('MUTUAL_MATCH')).toBe('mutual_match');
    expect(getNotificationCategory('PROFILE_VIEWED')).toBe('profile_view');
    expect(getNotificationVisual('MUTUAL_MATCH').label).toBe('Match');
    expect(getNotificationVisual('PROFILE_VIEWED').label).toBe('Profile view');
  });

  it('maps Aadhaar and candidate joined', () => {
    expect(getNotificationCategory('AADHAAR_APPROVED')).toBe('aadhaar_approved');
    expect(getNotificationCategory('AADHAAR_REJECTED')).toBe('aadhaar_rejected');
    expect(getNotificationCategory('CANDIDATE_JOINED')).toBe('candidate_joined');
  });

  it('routes mutual match to /matches and verification to verification screen', () => {
    expect(resolveNotificationDestination({ type: 'MUTUAL_MATCH' }).path).toBe('/matches');
    expect(resolveNotificationDestination({ type: 'AADHAAR_APPROVED' }).path).toBe('/profile/verification');
    expect(resolveNotificationDestination({ type: 'CANDIDATE_JOINED' }).path).toBe('/home');
  });

  it('keeps chat deep-link candidate-only (creators stay on notifications)', () => {
    const notif = {
      type: 'CHAT_MESSAGE',
      action: { kind: 'conversation', conversationId: 'c1' },
    };
    expect(resolveNotificationDestination(notif, { isCreator: false }).path).toBe('/chat/c1');
    expect(resolveNotificationDestination(notif, { isCreator: true }).path).toBe('/notifications');
  });

  it('uses View profile for profile views', () => {
    expect(getNotificationActionLabel({ type: 'PROFILE_VIEWED' })).toBe('View profile');
  });
});

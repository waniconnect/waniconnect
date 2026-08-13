import {
  INTEREST_ARM_MS,
  PHOTO_VISIBILITY,
  applyInteractionStatus,
  canRenderPresenceBadge,
  canShowProfilePhotos,
  formatLastSeenLabel,
  formatPresenceLabel,
  isPhotoUnlockMatch,
  mapInteractionStatus,
  normalizePhotoVisibility,
  resolveOwnerLastSeenAt,
  resolveOwnerShowOnlineStatus,
  resolvePresencePrivacy,
  resolveProfilePhotoVisibility,
  resolveProfileVerification,
} from './profileViewModel';

describe('profileViewModel Phase 1 helpers', () => {
  describe('photo visibility', () => {
    it('normalizes to ALL or CANDIDATES', () => {
      expect(normalizePhotoVisibility(undefined)).toBe(PHOTO_VISIBILITY.CANDIDATES);
      expect(normalizePhotoVisibility('all')).toBe(PHOTO_VISIBILITY.ALL);
      expect(normalizePhotoVisibility('NONE')).toBe(PHOTO_VISIBILITY.ALL);
      expect(normalizePhotoVisibility('MATCHES')).toBe(PHOTO_VISIBILITY.CANDIDATES);
      expect(normalizePhotoVisibility('CANDIDATES')).toBe(PHOTO_VISIBILITY.CANDIDATES);
    });

    it('unlocks MATCHES on like, shortlist, or interest sent', () => {
      expect(isPhotoUnlockMatch({ liked: true })).toBe(true);
      expect(isPhotoUnlockMatch({ shortlisted: true })).toBe(true);
      expect(isPhotoUnlockMatch({ interestSent: true })).toBe(true);
      expect(isPhotoUnlockMatch({ interestReceived: true })).toBe(false);
      expect(isPhotoUnlockMatch({
        interestSent: true,
        interestReceived: true,
      })).toBe(true);
      expect(isPhotoUnlockMatch({})).toBe(false);
    });

    it('canShowProfilePhotos always allows primary for viewers', () => {
      expect(canShowProfilePhotos({ isOwnProfile: true, photoVisibility: 'NONE' })).toBe(true);
      expect(canShowProfilePhotos({ photoVisibility: 'ALL' })).toBe(true);
      expect(canShowProfilePhotos({ photoVisibility: 'NONE' })).toBe(true);
      expect(canShowProfilePhotos({ photoVisibility: 'CANDIDATES' })).toBe(true);
      expect(canShowProfilePhotos({ photoVisibility: undefined })).toBe(true);
    });

    it('resolves visibility from nested settings', () => {
      expect(resolveProfilePhotoVisibility({
        candidateUser: { settings: { photoVisibility: 'NONE' } },
      })).toBe(PHOTO_VISIBILITY.ALL);
      expect(resolveProfilePhotoVisibility({
        candidateUser: { settings: { photoVisibility: 'MATCHES' } },
      })).toBe(PHOTO_VISIBILITY.CANDIDATES);
      expect(resolveProfilePhotoVisibility({ photoVisibility: 'ALL' })).toBe('ALL');
    });
  });

  describe('presence', () => {
    it('hides last-seen when showOnlineStatus is off', () => {
      const gated = resolvePresencePrivacy({
        showOnlineStatus: false,
        lastSeenAt: '2026-01-01T00:00:00.000Z',
        online: true,
      });
      expect(gated.lastSeenAt).toBeNull();
      expect(gated.online).toBeNull();
    });

    it('canRenderPresenceBadge gates own profile and role', () => {
      expect(canRenderPresenceBadge({
        isOwnProfile: true,
        showLastSeen: true,
        online: true,
      })).toBe(false);
      expect(canRenderPresenceBadge({
        viewerRole: 'CREATOR',
        showLastSeen: true,
        online: true,
      })).toBe(false);
      expect(canRenderPresenceBadge({
        viewerRole: 'CANDIDATE',
        showLastSeen: true,
        online: true,
      })).toBe(true);
      expect(canRenderPresenceBadge({
        viewerRole: 'CANDIDATE',
        showLastSeen: true,
        lastSeenAt: '2026-01-01',
      })).toBe(true);
    });

    it('formats presence labels', () => {
      expect(formatPresenceLabel({ online: true })).toBe('Active now');
      expect(formatLastSeenLabel(null)).toBe('');
      expect(formatPresenceLabel({ online: false, lastSeenAt: null })).toBe('');
      expect(resolveOwnerShowOnlineStatus({
        candidateUser: { settings: { showOnlineStatus: true } },
      })).toBe(true);
      expect(resolveOwnerLastSeenAt({ lastSeenAt: 'x' })).toBe('x');
    });

    it('formats compact presence and trust meta for PWA identity row', () => {
      const {
        formatCompactPresenceLabel,
        formatCompactManagementLabel,
        buildCompactTrustMetaLine,
      } = require('./profileViewModel');
      expect(formatCompactPresenceLabel({ online: true })).toBe('Active');
      expect(formatCompactPresenceLabel({})).toBe('');
      expect(formatCompactPresenceLabel({ lastSeenAt: null })).toBe('');
      expect(formatCompactPresenceLabel({
        lastSeenAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      })).toBe('10m ago');
      expect(formatCompactManagementLabel({ isSelf: true, label: 'Managed by Self' })).toBe('Managed by Self');
      expect(formatCompactManagementLabel({
        isSelf: false,
        bothCanManage: true,
        label: 'Candidate + Mother · both can manage',
        relation: 'Mother',
      })).toBe('Candidate + Mother · both can manage');
      expect(buildCompactTrustMetaLine({
        profileManagement: { isSelf: true, label: 'Managed by Self' },
        managedByCommunity: 'Ladshakhiya Wani',
      })).toBe('Managed by Self · Via Ladshakhiya Wani');
      expect(buildCompactTrustMetaLine({
        profileManagement: {
          isSelf: false,
          bothCanManage: true,
          label: 'Candidate + Mother · both can manage',
        },
        managedByCommunity: 'Ladshakhiya Wani',
      })).toBe('Candidate + Mother · both can manage · Via Ladshakhiya Wani');
    });
  });

  describe('profile management + viewer attribution', () => {
    const {
      deriveProfileManagement,
      formatProfileViewerWho,
      formatProfileViewedActivity,
    } = require('./profileViewModel');

    it('shows Managed by Self for candidate-owned self profiles', () => {
      expect(deriveProfileManagement({
        profileFor: 'SELF',
        candidateUserId: 'u1',
        createdByUserId: 'u1',
      })).toMatchObject({ isSelf: true, label: 'Managed by Self' });
    });

    it('shows Managed by Self when same owner even if profileFor is stale family value', () => {
      expect(deriveProfileManagement({
        profileFor: 'SON',
        candidateUserId: 'u1',
        createdByUserId: 'u1',
        isClaimed: true,
      })).toMatchObject({ isSelf: true, label: 'Managed by Self' });
    });

    it('shows Family · relation when only creator is linked', () => {
      const result = deriveProfileManagement({
        profileFor: 'SON',
        candidateUserId: null,
        createdByUserId: 'cre',
        candidateFirstName: 'Atharva',
      });
      expect(result).toMatchObject({
        isSelf: false,
        bothCanManage: false,
        candidateHasLogin: false,
        label: 'Family · Parent',
      });
      expect(result.title).toMatch(/hasn’t accepted their invite/i);
      expect(result.title).toMatch(/Only family is handling/i);
    });

    it('shows Candidate + relation when both logins are linked', () => {
      expect(deriveProfileManagement({
        profileFor: 'SELF',
        candidateUserId: 'cand',
        createdByUserId: 'cre',
        creatorRelation: 'Mother',
        candidateFirstName: 'Rahul',
      })).toMatchObject({
        isSelf: false,
        bothCanManage: true,
        candidateHasLogin: true,
        label: 'Candidate + Mother · both can manage',
        title: 'Rahul has their own WaniConnect login. Mother is linked as family manager.',
      });
    });

    it('formats family viewer attribution with first+last name', () => {
      expect(formatProfileViewerWho({
        viewedBy: 'family',
        viewedByLabel: "Ananya Deshmukh's family",
        name: 'Ananya Deshmukh',
      })).toBe("Ananya Deshmukh's family");
      expect(formatProfileViewedActivity({
        viewedBy: 'family',
        viewedByLabel: "Ananya Deshmukh's family",
      })).toBe("Ananya Deshmukh's family viewed your profile");
      expect(formatProfileViewedActivity({
        viewedBy: 'candidate',
        name: 'Rahul Patil',
      })).toBe('Rahul Patil viewed your profile');
    });
  });

  describe('verification', () => {
    it('requires completion + phone + email + selfie approval when selfie feature is on', () => {
      const pending = resolveProfileVerification({
        profileCompletionScore: 80,
        phoneVerified: true,
        emailVerified: true,
        verificationStatus: 'DOCUMENT_PENDING',
      });
      expect(pending.verified).toBe(false);
      expect(pending.badgeLabel).toBe('Verification pending');
      expect(pending.selfieRequired).toBe(true);
      expect(pending.aadhaarRequired).toBe(true);
      expect(pending.verificationHint).toMatch(/selfie/i);
      expect(pending.unmetVerificationChecks[0]).toMatch(/completion/i);
      expect(pending.unmetVerificationChecks.some((item) => /selfie/i.test(item))).toBe(true);

      const ok = resolveProfileVerification({
        profileCompletionScore: 100,
        phoneVerified: true,
        emailVerified: true,
        verificationStatus: 'APPROVED',
      });
      expect(ok.verified).toBe(true);
      expect(ok.badgeLabel).toBe('Verified');
      expect(ok.verificationHint).toMatch(/selfie verification has been approved/i);
    });

    it('uses Verify Profile label for own incomplete profile', () => {
      const own = resolveProfileVerification({
        isOwnProfile: true,
        profileCompletionScore: 50,
        phoneVerified: false,
        emailVerified: false,
        verificationStatus: 'DOCUMENT_PENDING',
      });
      expect(own.badgeLabel).toBe('Verify Profile');
      expect(own.hintTitle).toMatch(/full verification/i);
    });
  });

  describe('interaction mapping', () => {
    it('maps API payload into UI flags', () => {
      expect(mapInteractionStatus({
        interestSent: 1,
        skipped: true,
        shortlisted: false,
      })).toEqual({
        interestSent: true,
        hidden: true,
        shortlisted: false,
      });
    });

    it('applies mapped flags to setters', () => {
      const calls = {};
      applyInteractionStatus({
        setInterestSent: (v) => { calls.interestSent = v; },
        setHidden: (v) => { calls.hidden = v; },
        setLiked: (v) => { calls.liked = v; },
      }, { interestSent: true, skipped: false, liked: true });
      expect(calls).toEqual({
        interestSent: true,
        hidden: false,
        liked: true,
      });
    });

    it('exports arm duration constant', () => {
      expect(INTEREST_ARM_MS).toBe(4000);
    });
  });
});

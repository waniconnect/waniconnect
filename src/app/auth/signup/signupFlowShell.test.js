import {
  getAccountScreenCopy,
  getAccountScreens,
  getCreatorRelationQuickOptions,
  getPairedNameLabels,
  genderFromProfileFor,
  genderFromCreatorRelation,
  hasSignupOtpProofs,
  clampSignupAccountScreen,
  partsToIso,
} from './SignupFlowShell';

describe('getAccountScreens', () => {
  it('gives Self name → gender → birthday → height → marital → education → employment → location → contact → codes', () => {
    expect(getAccountScreens('Self', 'creator')).toEqual([
      'identity', 'gender', 'dob', 'height', 'maritalStatus', 'education', 'employment', 'location', 'contact', 'verify',
    ]);
  });

  it('does not collect email or password during Self signup', () => {
    expect(getAccountScreens('Self', 'creator')).not.toContain('password');
    expect(getAccountScreens('Son', 'creator')).not.toContain('password');
  });

  it('collects both names on the creator pass and skips identity on the candidate pass', () => {
    expect(getAccountScreens('Son', 'creator')).toEqual(['identity', 'contact', 'verify']);
    expect(getAccountScreens('Son', 'candidate')).toEqual([
      'contact', 'dob', 'height', 'maritalStatus', 'education', 'employment', 'location',
    ]);
  });

  it('skips candidate gender when Son/Daughter/Brother/Sister already implies it', () => {
    for (const profileFor of ['Son', 'Daughter', 'Brother', 'Sister']) {
      expect(getAccountScreens(profileFor, 'candidate')).not.toContain('gender');
    }
  });

  it('asks candidate gender only for Other (friend / relative)', () => {
    expect(getAccountScreens('Other', 'candidate')).toEqual([
      'contact', 'gender', 'dob', 'height', 'maritalStatus', 'education', 'employment', 'location',
    ]);
  });

  it('never asks the invited candidate for verification, password, or a second name screen', () => {
    for (const profileFor of ['Son', 'Daughter', 'Brother', 'Sister', 'Other']) {
      const screens = getAccountScreens(profileFor, 'candidate');
      expect(screens).not.toContain('verify');
      expect(screens).not.toContain('password');
      expect(screens).not.toContain('identity');
    }
  });

  it('does not use a separate creatorAbout screen — relation is on identity', () => {
    for (const profileFor of ['Son', 'Daughter', 'Brother', 'Sister', 'Other']) {
      expect(getAccountScreens(profileFor, 'creator')).not.toContain('creatorAbout');
    }
    expect(getAccountScreens('Self', 'creator')).not.toContain('creatorAbout');
  });

  it('collects contact details before verification for the account being created', () => {
    for (const [profileFor, phase] of [['Self', 'creator'], ['Son', 'creator']]) {
      const screens = getAccountScreens(profileFor, phase);
      expect(screens.indexOf('contact')).toBeLessThan(screens.indexOf('verify'));
    }
  });
});

describe('signup OTP screen guards', () => {
  const fullSelfProofs = {
    candidatePhoneVerified: true,
    candidatePhoneProof: 'phone-proof',
  };

  it('requires server proofs, not just verified flags', () => {
    expect(hasSignupOtpProofs({
      candidatePhoneVerified: true,
    }, 'Self', 'creator')).toBe(false);
    expect(hasSignupOtpProofs(fullSelfProofs, 'Self', 'creator')).toBe(true);
  });

  it('clamps restored screen index back to verify when proofs are missing', () => {
    const verifyIdx = getAccountScreens('Self', 'creator').indexOf('verify');
    expect(clampSignupAccountScreen(verifyIdx + 3, 'Self', 'creator', {})).toBe(verifyIdx);
    expect(clampSignupAccountScreen(verifyIdx, 'Self', 'creator', fullSelfProofs)).toBe(verifyIdx);
  });
});

describe('genderFromProfileFor', () => {
  it('infers Male/Female from Son/Daughter/Brother/Sister', () => {
    expect(genderFromProfileFor('Son')).toBe('Male');
    expect(genderFromProfileFor('Brother')).toBe('Male');
    expect(genderFromProfileFor('Daughter')).toBe('Female');
    expect(genderFromProfileFor('Sister')).toBe('Female');
  });

  it('returns empty for Self and Other so the UI can ask', () => {
    expect(genderFromProfileFor('Self')).toBe('');
    expect(genderFromProfileFor('Other')).toBe('');
  });
});

describe('getPairedNameLabels', () => {
  it('uses Father and Daughter when the creator relation is known', () => {
    expect(getPairedNameLabels('Daughter', '', 'Father')).toEqual({
      creator: 'Your name (father)',
      candidate: "Daughter's name",
    });
  });

  it('uses Mother and Son when the creator relation is known', () => {
    expect(getPairedNameLabels('Son', '', 'Mother')).toEqual({
      creator: 'Your name (mother)',
      candidate: "Son's name",
    });
  });

  it('falls back to Your name until a relation is chosen', () => {
    expect(getPairedNameLabels('Daughter', '', '')).toEqual({
      creator: 'Your name',
      candidate: "Daughter's name",
    });
  });

  it('uses the custom Other label for the candidate field', () => {
    expect(getPairedNameLabels('Other', 'Cousin', 'Guardian')).toEqual({
      creator: 'Your name (guardian)',
      candidate: "Cousin's name",
    });
  });
});

describe('getCreatorRelationQuickOptions', () => {
  it('offers parent options for Son and Daughter', () => {
    expect(getCreatorRelationQuickOptions('Daughter')).toEqual(['Father', 'Mother']);
    expect(getCreatorRelationQuickOptions('Son')).toEqual(['Father', 'Mother']);
  });

  it('offers sibling options for Brother and Sister', () => {
    expect(getCreatorRelationQuickOptions('Brother')).toEqual(['Brother', 'Sister']);
  });

  it('returns null for Self and Other so the full picker stays elsewhere', () => {
    expect(getCreatorRelationQuickOptions('Self')).toBeNull();
    expect(getCreatorRelationQuickOptions('Other')).toEqual([
      'Father', 'Mother', 'Brother', 'Sister',
    ]);
  });
});

describe('genderFromCreatorRelation', () => {
  it('implies Female for Mother, Sister, and Aunt', () => {
    expect(genderFromCreatorRelation('Mother')).toBe('Female');
    expect(genderFromCreatorRelation('Sister')).toBe('Female');
    expect(genderFromCreatorRelation('Aunt (Kaki)')).toBe('Female');
    expect(genderFromCreatorRelation('Aunt (Mami)')).toBe('Female');
  });

  it('implies Male for Father, Brother, and Uncle', () => {
    expect(genderFromCreatorRelation('Father')).toBe('Male');
    expect(genderFromCreatorRelation('Brother')).toBe('Male');
    expect(genderFromCreatorRelation('Uncle (Kaka)')).toBe('Male');
    expect(genderFromCreatorRelation('Uncle (Mama)')).toBe('Male');
  });

  it('leaves gender open for Guardian, Friend, and Other', () => {
    expect(genderFromCreatorRelation('Guardian')).toBe('');
    expect(genderFromCreatorRelation('Friend')).toBe('');
    expect(genderFromCreatorRelation('Other')).toBe('');
    expect(genderFromCreatorRelation('')).toBe('');
  });
});

describe('getAccountScreenCopy', () => {
  it('titles the paired Non-Self identity screen for parents', () => {
    const copy = getAccountScreenCopy('identity', { profileFor: 'Daughter', phase: 'creator' });
    expect(copy.title).toBe('Your name, then their name');
    expect(copy.guide?.tip).toMatch(/YOUR name/i);
    expect(copy.guide?.tip).toMatch(/daughter/i);
  });

  it('asks Self for WhatsApp only on contact — email and password come later in Settings', () => {
    const copy = getAccountScreenCopy('contact', { profileFor: 'Self', phase: 'creator' });
    expect(copy.title).toBe('Your WhatsApp');
    expect(copy.subtitle).toMatch(/Settings/i);
    expect(copy.subtitle).not.toMatch(/email a verification link/i);
  });

  it('uses the custom relation label for Other contact', () => {
    const copy = getAccountScreenCopy('contact', {
      profileFor: 'Other',
      profileForOther: 'Cousin',
      phase: 'candidate',
    });
    expect(copy.title).toMatch(/Cousin/i);
    expect(copy.guide?.tone).toBe('them');
  });

  it('falls back to a neutral noun when Other has no label yet', () => {
    const copy = getAccountScreenCopy('contact', { profileFor: 'Other', phase: 'candidate' });
    expect(copy.title).toMatch(/candidate/i);
  });

  it('marks creator contact as the parent\'s own details', () => {
    const copy = getAccountScreenCopy('contact', { profileFor: 'Son', phase: 'creator' });
    expect(copy.title).toBe('Your WhatsApp');
    expect(copy.guide?.tone).toBe('you');
  });

  it('names the creator and candidate on the contact tip when both names are known', () => {
    const copy = getAccountScreenCopy('contact', {
      profileFor: 'Daughter',
      phase: 'creator',
      creatorFirstName: 'Sanjay',
      creatorLastName: 'Wani',
      candidateFirstName: 'Ankita',
      candidateLastName: 'Wani',
    });
    expect(copy.title).toBe("Sanjay Wani's WhatsApp");
    expect(copy.guide?.tip).toBe(
      "Enter Sanjay Wani's WhatsApp number. Do not enter Ankita Wani's WhatsApp here.",
    );
  });

  it('names both people on the candidate contact tip', () => {
    const copy = getAccountScreenCopy('contact', {
      profileFor: 'Daughter',
      phase: 'candidate',
      creatorFirstName: 'Sanjay',
      creatorLastName: 'Wani',
      candidateFirstName: 'Ankita',
      candidateLastName: 'Wani',
    });
    expect(copy.title).toBe("Ankita Wani's WhatsApp");
    expect(copy.guide?.tip).toBe(
      "Enter Ankita Wani's WhatsApp number. Do not enter Sanjay Wani's WhatsApp here.",
    );
  });

  it('addresses Self in first person on every screen', () => {
    for (const screen of getAccountScreens('Self', 'creator')) {
      const copy = getAccountScreenCopy(screen, { profileFor: 'Self', phase: 'creator' });
      expect(copy.title).not.toMatch(/candidate/i);
      expect(copy.title.length).toBeGreaterThan(0);
    }
  });

  it('uses first-person DOB for Self and third-person for creator-filled candidate', () => {
    expect(getAccountScreenCopy('dob', { profileFor: 'Self', phase: 'creator' }).title)
      .toBe("When's your birthday?");
    expect(getAccountScreenCopy('dob', { profileFor: 'Son', phase: 'candidate' }).title)
      .toBe("When is your son's birthday?");
    expect(getAccountScreenCopy('dob', { profileFor: 'Other', profileForOther: 'Cousin', phase: 'candidate' }).title)
      .toBe("When is Cousin's birthday?");
    expect(getAccountScreenCopy('dob', { profileFor: 'Daughter', phase: 'candidate', lang: 'mr' }).title)
      .toMatch(/मुलीचे जन्मदिन/);
  });

  it('asks Self for height and marital status with first-person copy', () => {
    expect(getAccountScreenCopy('height', { profileFor: 'Self', phase: 'creator' }).title)
      .toBe('What is your height?');
    expect(getAccountScreenCopy('maritalStatus', { profileFor: 'Self', phase: 'creator' }).title)
      .toBe("What's your marital status?");
    expect(getAccountScreenCopy('education', { profileFor: 'Self', phase: 'creator' }).title)
      .toMatch(/qualification/i);
    expect(getAccountScreenCopy('employment', { profileFor: 'Self', phase: 'creator' }).title)
      .toMatch(/sector/i);
    expect(getAccountScreenCopy('location', { profileFor: 'Self', phase: 'creator' }).title)
      .toMatch(/currently live/i);
  });

  it('asks creator candidate pass for height, marital, education, employment, and location', () => {
    expect(getAccountScreens('Son', 'creator')).not.toContain('height');
    expect(getAccountScreens('Son', 'candidate')).toEqual(expect.arrayContaining([
      'height', 'maritalStatus', 'education', 'employment', 'location',
    ]));
    expect(getAccountScreenCopy('height', { profileFor: 'Son', phase: 'candidate' }).title)
      .toMatch(/son's height/i);
    expect(getAccountScreenCopy('maritalStatus', { profileFor: 'Daughter', phase: 'candidate' }).title)
      .toMatch(/daughter's marital/i);
    expect(getAccountScreenCopy('height', { profileFor: 'Son', phase: 'candidate', lang: 'mr' }).title)
      .toMatch(/उंची/);
    expect(getAccountScreenCopy('location', { profileFor: 'Daughter', phase: 'candidate', lang: 'mr' }).title)
      .toMatch(/राहतात/);
  });

  it('uses candidate first name in creator pass copy when available', () => {
    const ctx = {
      profileFor: 'Son',
      phase: 'candidate',
      candidateFirstName: 'Aniket',
    };
    expect(getAccountScreenCopy('dob', ctx).title).toBe("When is Aniket's birthday?");
    expect(getAccountScreenCopy('maritalStatus', ctx).title).toBe("What is Aniket's marital status?");
    expect(getAccountScreenCopy('education', ctx).title).toBe("What is Aniket's highest qualification?");
    expect(getAccountScreenCopy('employment', ctx).title).toBe('Which sector does Aniket work in?');
  });

  it('always returns a title for an unknown screen rather than throwing', () => {
    expect(getAccountScreenCopy('unknown', { profileFor: 'Self', phase: 'creator' }).title).toBeTruthy();
  });

  it('returns contextual Marathi for creator identity', () => {
    const copy = getAccountScreenCopy('identity', {
      profileFor: 'Daughter',
      phase: 'creator',
      lang: 'mr',
    });
    expect(copy.title).toMatch(/नाव/);
    expect(copy.guide?.tip).toMatch(/मुलीचे/);
  });

  it('keeps Self in English even when lang is mr', () => {
    const copy = getAccountScreenCopy('identity', {
      profileFor: 'Self',
      phase: 'creator',
      lang: 'mr',
    });
    expect(copy.title).toBe("What's your name?");
  });
});

describe('partsToIso', () => {
  it('builds an ISO date from padded and unpadded parts', () => {
    expect(partsToIso({ day: '7', month: '3', year: '1995' })).toBe('1995-03-07');
    expect(partsToIso({ day: '07', month: '03', year: '1995' })).toBe('1995-03-07');
  });

  it('returns empty until all three parts are present', () => {
    expect(partsToIso({ day: '07', month: '03', year: '' })).toBe('');
    expect(partsToIso({ day: '07', month: '03', year: '199' })).toBe('');
    expect(partsToIso({ day: '', month: '03', year: '1995' })).toBe('');
  });

  it('rejects dates that do not exist on the calendar', () => {
    expect(partsToIso({ day: '31', month: '02', year: '1995' })).toBe('');
    expect(partsToIso({ day: '29', month: '02', year: '1995' })).toBe('');
    expect(partsToIso({ day: '29', month: '02', year: '1996' })).toBe('1996-02-29');
    expect(partsToIso({ day: '01', month: '13', year: '1995' })).toBe('');
  });
});

import {
  formatCreatorChatDisplayName,
  resolveCreatorChatRelation,
} from '../src/chat/creator-chat.util';

describe('creator chat display helpers', () => {
  it('formats Name (Relation)', () => {
    expect(formatCreatorChatDisplayName('Pooja Amrutkar', 'Father')).toBe('Pooja Amrutkar (Father)');
    expect(formatCreatorChatDisplayName('Anish', 'Mother')).toBe('Anish (Mother)');
  });

  it('falls back when relation missing', () => {
    expect(formatCreatorChatDisplayName('Pooja', '')).toBe('Pooja');
    expect(formatCreatorChatDisplayName('', 'Mother')).toBe('Candidate (Mother)');
  });

  it('uses creatorRelation first, then profileFor fallback', () => {
    expect(resolveCreatorChatRelation({
      creatorRelation: 'Mother',
      profileFor: 'SON',
    })).toBe('Mother');

    expect(resolveCreatorChatRelation({
      creatorRelation: '',
      profileFor: 'DAUGHTER',
    })).toBe('Parent');

    expect(resolveCreatorChatRelation({
      creatorRelation: '',
      profileFor: 'BROTHER',
    })).toBe('Sibling');

    expect(resolveCreatorChatRelation({
      creatorRelation: '',
      profileFor: 'OTHER',
      profileForOther: 'Guardian',
    })).toBe('Guardian');
  });
});

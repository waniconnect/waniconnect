import toast from 'react-hot-toast';
import { getApiErrorMessage, handleMatchingFieldsRequiredError } from './matchingAccess';

jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { error: jest.fn() },
}));

describe('getApiErrorMessage', () => {
  it('reads nested Nest ForbiddenException payloads', () => {
    expect(getApiErrorMessage({
      response: {
        data: {
          message: {
            code: 'MATCHING_PROFILE_INCOMPLETE',
            message: 'Finish your profile essentials before using matching features.',
          },
        },
      },
    }, 'fallback')).toBe('Finish your profile essentials before using matching features.');
  });
});

describe('handleMatchingFieldsRequiredError', () => {
  beforeEach(() => {
    toast.error.mockClear();
  });

  it('routes photo-only gaps to edit step 2', () => {
    const navigate = jest.fn();
    const handled = handleMatchingFieldsRequiredError({
      response: {
        data: {
          code: 'MATCHING_PROFILE_INCOMPLETE',
          missingFields: ['photo'],
        },
      },
    }, navigate);

    expect(handled).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/profile/me/edit?step=2');
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringMatching(/photo/i),
      expect.any(Object),
    );
  });

  it('routes mixed gaps to edit step 1', () => {
    const navigate = jest.fn();
    handleMatchingFieldsRequiredError({
      response: {
        data: {
          code: 'MATCHING_PROFILE_INCOMPLETE',
          missingFields: ['community', 'photo'],
        },
      },
    }, navigate);

    expect(navigate).toHaveBeenCalledWith('/profile/me/edit?step=1');
  });

  it('ignores unrelated errors', () => {
    expect(handleMatchingFieldsRequiredError({ response: { data: { code: 'OTHER' } } }, jest.fn()))
      .toBe(false);
  });
});

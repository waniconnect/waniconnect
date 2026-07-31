import { getApiErrorMessage, handleMatchingFieldsRequiredError } from './matchingAccess';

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
  it('is a no-op (profile essentials lock removed)', () => {
    const navigate = jest.fn();
    expect(handleMatchingFieldsRequiredError({
      response: {
        data: {
          code: 'MATCHING_PROFILE_INCOMPLETE',
          missingFields: ['photo'],
        },
      },
    }, navigate)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});

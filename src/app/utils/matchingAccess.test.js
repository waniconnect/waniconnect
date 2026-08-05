import {
  getApiErrorMessage,
  handleMatchingFieldsRequiredError,
  handlePhotoRequiredForInterestError,
  PHOTO_REQUIRED_FOR_MORE_INTEREST,
} from './matchingAccess';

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
  it('ignores retired matching-essentials codes', () => {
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

  it('redirects when photo interest quota is hit', () => {
    const navigate = jest.fn();
    expect(handlePhotoRequiredForInterestError({
      response: {
        data: {
          message: {
            code: PHOTO_REQUIRED_FOR_MORE_INTEREST,
            message: 'Add a profile photo to continue sending interest.',
            redirectPath: '/profile/me/edit?step=2&tab=photos',
          },
        },
      },
    }, navigate)).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/profile/me/edit?step=2&tab=photos');
  });
});

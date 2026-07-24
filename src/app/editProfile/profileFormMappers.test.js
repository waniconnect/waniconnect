import {
  EMPTY_EDUCATION,
  hydrateProfileCollections,
} from './profileFormMappers';

describe('profile form mappers', () => {
  it('hydrates saved repeatable rows into the same shapes used by edit and import review', () => {
    const hydrated = hydrateProfileCollections({
      educations: [{ degreeType: 'MBA', collegeName: 'Example Institute' }],
      businesses: [{ businessName: 'Studio', businessType: 'Other', businessTypeOther: 'Design Consultancy' }],
      siblings: [{ type: 'SISTER', name: 'Anita', isDeceased: false }],
      relatives: [{ category: 'KAKA', name: 'Suresh', isDeceased: true }],
      incomeSources: [{ source: 'Rental Income', amount: '120000' }],
    });

    expect(hydrated.educations[0]).toEqual(expect.objectContaining({
      ...EMPTY_EDUCATION,
      degreeType: 'MBA',
      collegeName: 'Example Institute',
    }));
    expect(hydrated.siblings[0]).toMatchObject({ type: 'Sister', name: 'Anita' });
    expect(hydrated.businesses[0]).toMatchObject({
      businessName: 'Studio',
      businessType: 'Other',
      businessTypeOther: 'Design Consultancy',
    });
    expect(hydrated.kakas[0]).toMatchObject({ name: 'Suresh', isDeceased: true });
    expect(hydrated.incomeSources[0]).toMatchObject({
      source: 'Rental Income',
      amount: '120000',
      amountCurrency: 'INR',
    });
  });

  it('uses independent empty row instances', () => {
    const first = hydrateProfileCollections({});
    const second = hydrateProfileCollections({});
    first.educations[0].degreeType = 'MBA';
    expect(second.educations[0].degreeType).toBe('');
  });
});

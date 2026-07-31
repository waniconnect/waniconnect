import {
  hydrateEducationRow,
  hydrateProfileCollections,
  serializeEducationForSave,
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

  it('merges universityName into collegeName and maps custom fields to Other', () => {
    const row = hydrateEducationRow({
      level: "Graduate/Bachelor's",
      degreeType: 'Custom Degree X',
      fieldOfStudy: 'Custom Spec Y',
      universityName: 'Old Uni',
      passingYear: '2018',
      cgpa: '8.1',
    });
    expect(row.collegeName).toBe('Old Uni');
    expect(row.degreeType).toBe('Other');
    expect(row.degreeTypeOther).toBe('Custom Degree X');
    expect(row.fieldOfStudy).toBe('Other');
    expect(row.fieldOfStudyOther).toBe('Custom Spec Y');

    const saved = serializeEducationForSave({
      ...row,
      collegeName: 'COEP',
      fieldOfStudy: 'Other',
      fieldOfStudyOther: 'Robotics',
      degreeType: 'Other',
      degreeTypeOther: 'B.Tech Special',
    }, 0);
    expect(saved.collegeName).toBe('COEP');
    expect(saved.universityName).toBe('');
    expect(saved.passingYear).toBe('');
    expect(saved.cgpa).toBe('');
    expect(saved.degreeType).toBe('B.Tech Special');
    expect(saved.fieldOfStudy).toBe('Robotics');
  });

  it('uses independent empty row instances', () => {
    const first = hydrateProfileCollections({});
    const second = hydrateProfileCollections({});
    first.educations[0].degreeType = 'MBA';
    expect(second.educations[0].degreeType).toBe('');
  });
});

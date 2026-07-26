import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PDFDocument } from 'pdf-lib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BiodataImportService } from '../src/biodata-import/biodata-import.service';
import { GeminiBiodataService } from '../src/biodata-import/gemini-biodata.service';
import { resolveBiodataField } from '../src/biodata-import/biodata-field-catalog';

describe('Biodata import safeguards', () => {
  const service = new BiodataImportService(
    {} as never,
    { isConfigured: () => true } as never,
    { assertClean: async () => undefined } as never,
  );

  test('allows supported indexed fields but excludes verified contacts', () => {
    expect(resolveBiodataField('educations[0].degreeType')?.section).toBe(2);
    expect(resolveBiodataField('siblings[2].spouseName')?.section).toBe(3);
    expect(resolveBiodataField('birthPlace')?.section).toBe(1);
    expect(resolveBiodataField('community')?.section).toBe(1);
    expect(resolveBiodataField('gotra')).toBeUndefined();
    expect(resolveBiodataField('candidateFullName')).toBeUndefined();
    expect(resolveBiodataField('candidateDateOfBirth')).toBeUndefined();
    expect(resolveBiodataField('candidateEmail')).toBeUndefined();
    expect(resolveBiodataField('candidatePhone')).toBeUndefined();
  });

  test('rejects ambiguous booleans', () => {
    const descriptor = resolveBiodataField('fatherIsDeceased');
    expect((service as any).parseValue('deceased', descriptor)).toBe(true);
    expect((service as any).parseValue('living', descriptor)).toBe(false);
    expect(() => (service as any).parseValue('possibly', descriptor))
      .toThrow(BadRequestException);
  });

  test('accepts common relative title spellings against catalog options', () => {
    const relativeTitle = resolveBiodataField('relatives[0].title');
    expect((service as any).parseValue('Shri.', relativeTitle)).toBe('Shri. ');
    expect((service as any).parseValue('Smt.', relativeTitle)).toBe('Smt. ');
    expect((service as any).parseValue('Late', relativeTitle)).toBe('Late.');
    expect((service as any).parseValue('Chi.', relativeTitle)).toBe('Chi.');
    expect(() => (service as any).parseValue('Captain', relativeTitle))
      .toThrow(/supported value for Relative title/i);
  });

  test('enforces the PDF page limit', async () => {
    const pdf = await PDFDocument.create();
    for (let index = 0; index < 6; index += 1) pdf.addPage();
    const bytes = Buffer.from(await pdf.save());
    await expect((service as any).validateFile(bytes, 'application/pdf'))
      .rejects.toThrow('PDF_PAGE_LIMIT');
  });

  test('forces Late titles when deceased is selected', () => {
    const scalars: Record<string, unknown> = { fatherIsDeceased: true };
    const rows = new Map([
      ['siblings', new Map([[0, { isDeceased: true, spouseIsDeceased: true }]])],
    ]);
    (service as any).enforceDeceasedTitles(scalars, rows);
    expect(scalars.fatherTitle).toBe('Late.');
    expect(rows.get('siblings')?.get(0)).toMatchObject({
      title: 'Late.',
      spouseTitle: 'Late.',
    });
  });

  test('deduplicates repeatable rows by their form identity', () => {
    expect((service as any).sameCollectionRow(
      'educations',
      { degreeType: 'MBA', fieldOfStudy: 'Finance', collegeName: 'Pune University' },
      { degreeType: 'MBA', fieldOfStudy: 'Finance', collegeName: 'Pune University', cgpa: '8.4' },
    )).toBe(true);
    expect((service as any).sameCollectionRow(
      'siblings',
      { type: 'BROTHER', name: 'Amit' },
      { type: 'SISTER', name: 'Anita' },
    )).toBe(false);
    expect((service as any).sameCollectionRow(
      'relatives',
      { category: 'CUSTOM', name: 'Sanjay Dattatray Bhamre' },
      { category: 'KAKA', name: 'Sanjay Dattatray Bhamre' },
    )).toBe(false);
  });

  test('requires names and resolved categories for imported family rows', () => {
    expect(() => (service as any).validateFamilyRows(new Map([
      ['relatives', new Map([[0, { name: 'Rajesh Patil' }]])],
    ]))).toThrow('Choose Kaka, Mama, Fuva, Mavsa, or Other');

    expect(() => (service as any).validateFamilyRows(new Map([
      ['relatives', new Map([[0, { name: 'Rajesh Patil', category: 'CUSTOM' }]])],
    ]))).toThrow('Describe the relationship');

    expect(() => (service as any).validateFamilyRows(new Map([
      ['siblings', new Map([[0, { name: 'Anita', type: 'SISTER', spouseName: 'Amit' }]])],
    ]))).toThrow('Confirm that Sibling 1 is married');
  });

  test('rejects candidate and duplicate family phone ownership', () => {
    expect(() => (service as any).validateFamilyPhones(
      { fatherMobile: '+919876543210' },
      new Map(),
      '+919876543210',
    )).toThrow('candidate mobile number');

    expect(() => (service as any).validateFamilyPhones(
      { fatherMobile: '+919876543210' },
      new Map([
        ['relatives', new Map([[0, { mobile: '+919876543210' }]])],
      ]),
      '+919111111111',
    )).toThrow('same mobile number');
  });

  test('filters unsupported, Devanagari, and unbounded model proposals', () => {
    const gemini = new GeminiBiodataService();
    const cleaned = (gemini as any).cleanProposals([
      {
        path: 'candidateFullName',
        value: 'Atharva Patil',
        confidence: 0.95,
        sourceText: 'अथर्व पाटील',
        warning: null,
      },
      {
        path: 'candidateFullName',
        value: 'अथर्व पाटील',
        confidence: 0.99,
        sourceText: 'अथर्व पाटील',
        warning: null,
      },
      {
        path: 'educations[99].degreeType',
        value: 'B.E.',
        confidence: 0.9,
        sourceText: 'B.E.',
        warning: null,
      },
      {
        path: 'about',
        value: 'Calm and family-oriented',
        confidence: 1,
        sourceText: 'Calm and family-oriented',
        warning: null,
      },
    ], 'अथर्व पाटील');
    expect(cleaned).toHaveLength(1);
    expect(cleaned[0]).toMatchObject({
      path: 'about',
      value: 'Calm and family-oriented',
      confidence: 0.55,
    });
  });

  test('keeps Devanagari digits for phone normalization while rejecting Marathi profile text', () => {
    const gemini = new GeminiBiodataService();
    const cleaned = (gemini as any).cleanProposals([
      {
        path: 'fatherMobile',
        value: '९८७६५४३२१०',
        confidence: 0.95,
        sourceText: 'वडिलांचे नाव (९८७६५४३२१०)',
      },
      {
        path: 'fatherName',
        value: 'सुधीर भामरे',
        confidence: 0.95,
        sourceText: 'वडिलांचे नाव : सुधीर भामरे',
      },
    ]);
    expect(cleaned).toEqual([
      expect.objectContaining({ path: 'fatherMobile', value: '९८७६५४३२१०' }),
    ]);
  });

  test('accepts an anonymized mixed Marathi-English extraction fixture as English values', () => {
    const fixture = JSON.parse(readFileSync(
      join(__dirname, 'fixtures', 'biodata', 'mixed-marathi-english.json'),
      'utf8',
    ));
    const gemini = new GeminiBiodataService();
    const cleaned = (gemini as any).cleanProposals(
      fixture.modelProposals,
      fixture.ocrText,
    );
    expect(cleaned).toHaveLength(fixture.modelProposals.length);
    expect(cleaned.every((proposal: { value: string }) => !/[\u0900-\u097F]/.test(proposal.value)))
      .toBe(true);
    expect(cleaned.every((proposal: { path: string }) => resolveBiodataField(proposal.path)))
      .toBe(true);
  });

  test('rejects access when the actor no longer owns the profile', async () => {
    const prisma = {
      biodataImport: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'import-1',
          uploadedByUserId: 'owner-user',
          profile: {
            createdByUserId: 'owner-user',
            candidateUserId: null,
          },
        }),
      },
    };
    const ownedService = new BiodataImportService(
      prisma as never,
      { isConfigured: () => true } as never,
      { assertClean: async () => undefined } as never,
    );
    await expect(ownedService.getStatus(
      { userId: 'other-user', role: 'CANDIDATE' } as never,
      'import-1',
    )).rejects.toBeInstanceOf(ForbiddenException);
  });

  test('applies selected scalar fields inside one transaction', async () => {
    const tx = {
      biodataImport: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        update: jest.fn().mockResolvedValue({}),
      },
      profile: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'profile-1',
          about: 'Old text',
          educations: [],
          employments: [],
          businesses: [],
          siblings: [],
          relatives: [],
          addresses: [],
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      profileEducation: { createMany: jest.fn() },
      profileEmployment: { createMany: jest.fn() },
      profileBusiness: { createMany: jest.fn() },
      profileSibling: { createMany: jest.fn() },
      profileRelative: { createMany: jest.fn() },
      profileAddress: { createMany: jest.fn() },
    };
    const prisma = {
      $transaction: jest.fn(async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx)),
    };
    const applyService = new BiodataImportService(
      prisma as never,
      { isConfigured: () => true } as never,
      { assertClean: async () => undefined } as never,
    );
    jest.spyOn(applyService as any, 'getOwnedImport').mockResolvedValue({
      id: 'import-1',
      profileId: 'profile-1',
      status: 'READY_FOR_REVIEW',
      proposedData: {
        detectedLanguages: ['en'],
        proposals: [{
          path: 'about',
          value: 'New profile introduction',
          confidence: 0.95,
          sourceText: 'New profile introduction',
        }],
      },
    });

    const result = await applyService.apply(
      { userId: 'owner-user', role: 'CANDIDATE' } as never,
      'import-1',
      { selectedPaths: ['about'] },
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.profile.update).toHaveBeenCalledWith({
      where: { id: 'profile-1' },
      data: { about: 'New profile introduction' },
    });
    expect(result).toMatchObject({ status: 'APPLIED', appliedFieldCount: 1 });
  });

  test('purges expired drafts without retaining extracted values', async () => {
    const prisma = {
      biodataImport: {
        findMany: jest.fn().mockResolvedValue([{ id: 'expired-1', storageKey: null }]),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      biodataImportEvent: {
        create: jest.fn().mockResolvedValue({}),
      },
    };
    const purgeService = new BiodataImportService(
      prisma as never,
      { isConfigured: () => true } as never,
      { assertClean: async () => undefined } as never,
    );
    await purgeService.purgeExpired();
    expect(prisma.biodataImport.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'PURGED',
        detectedLanguages: [],
      }),
    }));
  });
});

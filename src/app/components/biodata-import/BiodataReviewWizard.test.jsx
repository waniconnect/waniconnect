import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import {
  BiodataReviewSummary,
  BiodataReviewWizard,
} from './BiodataReviewWizard';

const proposals = [
  {
    path: 'community',
    label: 'Community',
    section: 1,
    group: 'Culture and residence',
    control: 'select',
    valueType: 'string',
    options: ['Ladshakhiya Wani'],
    value: 'Ladshakhiya Wani',
    currentValue: '',
    confidence: 0.98,
    sourceText: 'Community: Ladshakhiya Wani',
  },
  {
    path: 'educations[0].degreeType',
    label: 'Degree name',
    section: 3,
    group: 'Education',
    control: 'select',
    valueType: 'string',
    options: ['B.Com', 'MBA', 'Other'],
    value: 'MBA',
    currentValue: null,
    confidence: 0.92,
    sourceText: 'Education: MBA',
  },
];

describe('BiodataReviewWizard', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (node) => act(() => root.render(node));
  const text = (value) => [...container.querySelectorAll('*')]
    .some((element) => element.textContent === value);

  it('shows one section at a time and edits detected values inline', () => {
    const onChange = jest.fn();
    render(
      <BiodataReviewWizard
        proposals={proposals}
        existingRows={{}}
        selected={new Set(['community'])}
        values={{ community: 'Ladshakhiya Wani' }}
        step={1}
        onStepChange={jest.fn()}
        onToggle={jest.fn()}
        onChange={onChange}
      />,
    );

    expect(text('Culture & Birth')).toBe(true);
    expect(text('Degree name')).toBe(false);
    const select = container.querySelector('select[aria-label="Community"]');
    act(() => {
      select.value = '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith('community', '');
  });

  it('renders repeatable education as a coherent card with existing rows', () => {
    render(
      <BiodataReviewWizard
        proposals={proposals}
        existingRows={{ educations: [{ id: 'edu-1', degreeType: 'B.Com', collegeName: 'Pune University' }] }}
        selected={new Set(['educations[0].degreeType'])}
        values={{ 'educations[0].degreeType': 'MBA' }}
        step={3}
        onStepChange={jest.fn()}
        onToggle={jest.fn()}
        onChange={jest.fn()}
      />,
    );
    expect(text('Education 1')).toBe(true);
    expect(text('Already in your profile')).toBe(true);
    expect(text('B.Com')).toBe(true);
  });

  it('requires an unresolved relative relationship to be corrected visibly', () => {
    const family = [
      {
        path: 'relatives[0].category',
        label: 'Relationship category',
        section: 4,
        group: 'Extended family',
        control: 'select',
        valueType: 'string',
        options: ['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM'],
        value: 'CUSTOM',
        confidence: 0.55,
        sourceText: 'Family contact',
        warning: 'Relationship category unresolved',
      },
      {
        path: 'relatives[0].customRelation',
        label: 'Other relationship',
        section: 4,
        group: 'Extended family',
        control: 'text',
        valueType: 'string',
        value: '',
        confidence: 0,
        warning: 'Describe the relationship',
      },
      {
        path: 'relatives[0].name',
        label: 'Relative name',
        section: 4,
        group: 'Extended family',
        control: 'text',
        valueType: 'string',
        value: 'Rajesh Patil',
        confidence: 0.55,
        warning: 'Relationship category unresolved',
      },
    ];
    render(
      <BiodataReviewWizard
        proposals={family}
        existingRows={{}}
        selected={new Set()}
        values={{
          'relatives[0].category': 'CUSTOM',
          'relatives[0].customRelation': '',
          'relatives[0].name': 'Rajesh Patil',
        }}
        step={4}
        onStepChange={jest.fn()}
        onToggle={jest.fn()}
        onChange={jest.fn()}
      />,
    );

    expect(container.textContent).toContain('Other Relatives');
    expect(container.textContent).toContain('Relationship needs confirmation');
    expect(container.querySelector('select[aria-label="Relationship category"]')).not.toBeNull();
    expect(container.querySelector('input[aria-label="Other relationship"]')).not.toBeNull();
  });

  it('groups multiple Kakas under one Kaka heading in edit-form order', () => {
    const family = [
      {
        path: 'fatherName',
        label: 'Father name',
        section: 4,
        group: 'Parents',
        control: 'text',
        valueType: 'string',
        value: 'Bhushan Shirude',
        confidence: 0.9,
      },
      {
        path: 'paternalGrandName',
        label: 'Paternal grandfather name',
        section: 4,
        group: 'Grandfathers',
        control: 'text',
        valueType: 'string',
        value: 'Appasaheb',
        confidence: 0.9,
      },
      {
        path: 'relatives[0].category',
        label: 'Relationship category',
        section: 4,
        group: 'Extended family',
        control: 'select',
        valueType: 'string',
        options: ['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM'],
        value: 'KAKA',
        confidence: 0.9,
      },
      {
        path: 'relatives[0].name',
        label: 'Relative name',
        section: 4,
        group: 'Extended family',
        control: 'text',
        valueType: 'string',
        value: 'Prabhakar Shirude',
        confidence: 0.9,
      },
      {
        path: 'relatives[1].category',
        label: 'Relationship category',
        section: 4,
        group: 'Extended family',
        control: 'select',
        valueType: 'string',
        options: ['KAKA', 'MAMA', 'FUVA', 'MAVSA', 'CUSTOM'],
        value: 'KAKA',
        confidence: 0.9,
      },
      {
        path: 'relatives[1].name',
        label: 'Relative name',
        section: 4,
        group: 'Extended family',
        control: 'text',
        valueType: 'string',
        value: 'Another Kaka',
        confidence: 0.9,
      },
    ];
    render(
      <BiodataReviewWizard
        proposals={family}
        existingRows={{}}
        selected={new Set(family.map((item) => item.path))}
        values={Object.fromEntries(family.map((item) => [item.path, item.value]))}
        step={4}
        onStepChange={jest.fn()}
        onToggle={jest.fn()}
        onChange={jest.fn()}
      />,
    );

    const textContent = container.textContent;
    expect(textContent).toContain("Father's Details");
    expect(textContent).toContain('Paternal Grandfather');
    expect(textContent).toContain('Kaka (Paternal Uncle)');
    expect(textContent).not.toContain('Family Overview');
    expect(textContent).toContain('2 people');
    expect(textContent).toContain('Prabhakar Shirude');
    expect(textContent).toContain('Another Kaka');
    expect(textContent).not.toContain('Extended family 1');
    expect(textContent.indexOf("Father's Details")).toBeLessThan(textContent.indexOf('Paternal Grandfather'));
    expect(textContent.indexOf('Paternal Grandfather')).toBeLessThan(textContent.indexOf('Kaka (Paternal Uncle)'));
    // Full Edit Profile field set for parents even when OCR only returned a name.
    expect(textContent).toContain('City');
    expect(textContent).toContain('Occupation');
    expect(textContent).toContain('Mobile');
  });

  it('shows blank mother city and sibling education matching Edit Profile', () => {
    const family = [
      {
        path: 'motherName',
        label: 'Mother name',
        section: 4,
        group: 'Parents',
        control: 'text',
        valueType: 'string',
        value: 'Usha Shirude',
        confidence: 0.9,
      },
      {
        path: 'motherOccupation',
        label: 'Mother occupation',
        section: 4,
        group: 'Parents',
        control: 'text',
        valueType: 'string',
        value: 'B.Sc. DMLT',
        confidence: 0.9,
      },
      {
        path: 'siblings[0].type',
        label: 'Sibling type',
        section: 4,
        group: 'Siblings',
        control: 'button-group',
        valueType: 'string',
        options: ['BROTHER', 'SISTER'],
        value: 'SISTER',
        confidence: 0.9,
      },
      {
        path: 'siblings[0].name',
        label: 'Sibling name',
        section: 4,
        group: 'Siblings',
        control: 'text',
        valueType: 'string',
        value: 'Priyanka',
        confidence: 0.9,
        sourceText: '1) सौ. प्रियंका M. E. (E & TC)',
      },
      {
        path: 'siblings[0].city',
        label: 'Sibling city',
        section: 4,
        group: 'Siblings',
        control: 'text',
        valueType: 'string',
        value: 'E & TC',
        confidence: 0.9,
        sourceText: '1) सौ. प्रियंका M. E. (E & TC)',
      },
      {
        path: 'siblings[0].isMarried',
        label: 'Sibling is married',
        section: 4,
        group: 'Siblings',
        control: 'toggle',
        valueType: 'boolean',
        value: 'true',
        confidence: 0.9,
      },
    ];
    render(
      <BiodataReviewWizard
        proposals={family}
        existingRows={{}}
        selected={new Set(['motherName', 'siblings[0].name'])}
        values={Object.fromEntries(family.map((item) => [item.path, item.value]))}
        step={4}
        onStepChange={jest.fn()}
        onToggle={jest.fn()}
        onChange={jest.fn()}
      />,
    );

    expect(container.textContent).toContain("Mother's Details");
    expect(container.querySelector('input[aria-label="Mother city"]')).not.toBeNull();
    expect(container.querySelector('input[aria-label="Sibling education"]')?.value || container.textContent).toBeTruthy();
    const educationInput = [...container.querySelectorAll('input')].find((input) => (
      input.getAttribute('aria-label') === 'Sibling education'
    ));
    expect(educationInput).toBeTruthy();
    expect(educationInput.value).toMatch(/E\s*&\s*TC/i);
    const cityInput = [...container.querySelectorAll('input')].find((input) => (
      input.getAttribute('aria-label') === 'Sibling city'
    ));
    expect(cityInput).toBeTruthy();
    expect(cityInput.value).toBe('');
    expect(container.querySelector('input[aria-label="Spouse education"]')).not.toBeNull();
  });

  it('summarizes only confirmed details before apply', () => {
    render(
      <BiodataReviewSummary
        proposals={proposals}
        selected={new Set(['community'])}
        values={{ community: 'Ladshakhiya Wani' }}
      />,
    );
    expect(text('Ready to update your profile')).toBe(true);
    expect(container.textContent).toContain('Community: Ladshakhiya Wani');
    expect((container.textContent.match(/0 confirmed details/g) || [])).toHaveLength(3);
  });
});

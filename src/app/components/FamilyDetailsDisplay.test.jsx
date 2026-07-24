import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import { RelativeDetailsCards, SiblingDetailsCards } from './FamilyDetailsDisplay';

describe('FamilyDetailsDisplay', () => {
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

  it('preserves sibling structure and renders father-in-law independently', () => {
    act(() => root.render(
      <SiblingDetailsCards siblings={[{
        id: 'sibling-1',
        type: 'SISTER',
        name: 'Nikita',
        filName: 'Mahesh Joshi',
        filCity: 'Nashik',
      }]} />,
    ));

    expect(container.textContent).toContain('Sister');
    expect(container.textContent).toContain('Nikita');
    expect(container.textContent).toContain('Father-in-law');
    expect(container.textContent).toContain('Mahesh Joshi');
    expect(container.textContent).toContain('Occupation');
    expect(container.textContent).toContain('Mobile');
  });

  it('uses the same categorized relative cards for partial imported data', () => {
    act(() => root.render(
      <RelativeDetailsCards relatives={[{
        id: 'relative-1',
        category: 'MAVSA',
        name: 'Gajanan Pitrubhakt',
        city: 'Panvel',
      }]} />,
    ));

    expect(container.textContent).toContain("Mavsa (Maternal Aunt's Husband)");
    expect(container.textContent).toContain('Gajanan Pitrubhakt');
    expect(container.textContent).toContain('Occupation');
    expect(container.textContent).toContain('—');
  });
});

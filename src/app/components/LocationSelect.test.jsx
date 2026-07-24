import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import { LocationSelect } from './LocationSelect';

describe('LocationSelect manual Other entry', () => {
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

  it('offers manual city, state and country fields when autocomplete has no match', () => {
    const onChange = jest.fn();
    act(() => root.render(
      <LocationSelect prefix="current" values={{}} onChange={onChange} />,
    ));

    const manualButton = [...container.querySelectorAll('button')]
      .find((button) => button.textContent.includes('Enter it manually'));
    act(() => manualButton.click());

    expect(container.querySelector('[aria-label="Other current city"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Other current state"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Other current country"]')).not.toBeNull();
    expect(onChange).toHaveBeenCalledWith('currentCity', 'Other');
    expect(onChange).toHaveBeenCalledWith('currentCountry', 'Other');
  });
});

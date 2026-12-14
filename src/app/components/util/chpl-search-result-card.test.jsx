import React from 'react';
import { render } from '@testing-library/react';

import ChplSearchResultCard from './chpl-search-result-card';

// Field and title values can be any node, so the card must not wrap them in a
// <p>: block content such as the <dl> the API documentation page passes would
// be invalid there, and React logs a DOM nesting error for it.

const isNestingError = (args) => args.some((arg) => typeof arg === 'string'
  && /validateDOMNesting|cannot (appear as|be) a descendant of/.test(arg));

describe('the search result card', () => {
  let consoleError;

  beforeEach(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('renders block content in field and title values without invalid nesting', () => {
    const { container } = render(
      <ChplSearchResultCard
        cardTitle="Listing"
        cardTitleValue={<div>Block title</div>}
        fieldGroups={[
          [
            {
              label: 'API Documentation',
              value: (
                <dl>
                  <dt>170.315 (g)(10)</dt>
                  <dd>https://example.com</dd>
                </dl>
              ),
            },
            { label: 'Product', value: 'A product' },
          ],
        ]}
      />,
    );

    expect(container.querySelector('dl')).not.toBeNull();
    expect(container.querySelectorAll('p dl, p div, p p')).toHaveLength(0);
    expect(consoleError.mock.calls.filter(isNestingError)).toHaveLength(0);
  });

  it('still falls back when a field has no value', () => {
    const { getByText } = render(
      <ChplSearchResultCard
        fieldGroups={[[
          { label: 'Missing', value: undefined, fallback: 'None' },
          { label: 'Also missing' },
        ]]}
      />,
    );

    expect(getByText('None')).toBeInTheDocument();
    expect(getByText('N/A')).toBeInTheDocument();
  });

  // The accessibility standard, QMS standard and UCD process cards show only a title
  it('renders a card with only a title, without a prop type warning', () => {
    const { getByText } = render(<ChplSearchResultCard cardTitle="Name" cardTitleValue="WCAG" />);

    expect(getByText('WCAG')).toBeInTheDocument();
    expect(consoleError.mock.calls.filter((args) => args.some((arg) => typeof arg === 'string' && arg.includes('fieldGroups')))).toHaveLength(0);
  });

  // The search pages keep the card exactly as it was; only pages that opt in
  // with actionsBelow (System Maintenance, Jobs) get the new actions layout.
  describe('actions layout', () => {
    const renderCard = (actionsBelow = false) => {
      const { getByTestId } = render(
        <ChplSearchResultCard
          cardTitle="Name"
          cardTitleValue="Value"
          actions={<button type="button" data-testid="action">Act</button>}
          actionsBelow={actionsBelow}
        />,
      );
      const actionsBox = getByTestId('action').parentElement;
      return {
        actions: window.getComputedStyle(actionsBox),
        content: window.getComputedStyle(actionsBox.parentElement),
      };
    };

    it('keeps the default layout: a right-aligned column with no divider', () => {
      const { actions } = renderCard();

      expect(actions.flexDirection).toBe('column');
      expect(actions.alignItems).toBe('flex-end');
      expect(actions.justifyContent).toBe('space-between');
      expect(actions.borderTopStyle).not.toBe('solid');
    });

    it('lays the actions out below the details, in a bordered row, with actionsBelow', () => {
      const { actions } = renderCard(true);

      expect(actions.flexDirection).toBe('row');
      expect(actions.justifyContent).toBe('flex-end');
      expect(actions.alignItems).toBe('center');
      expect(actions.borderTopStyle).toBe('solid');
    });

    it('renders no actions row, so no divider, when actionsBelow has no actions', () => {
      const { container } = render(
        <ChplSearchResultCard cardTitle="Name" cardTitleValue="Value" actionsBelow />,
      );

      const cardContent = container.querySelector('.MuiCardContent-root');
      expect(cardContent.children).toHaveLength(1);
    });

    it('renders no actions row, so no divider strip, on any card without actions', () => {
      const { container } = render(
        <ChplSearchResultCard cardTitle="Name" cardTitleValue="Value" />,
      );

      const cardContent = container.querySelector('.MuiCardContent-root');
      expect(cardContent.children).toHaveLength(1);
    });

    it('does not change the card content layout by default', () => {
      expect(renderCard().content.flexDirection).toBe('column');
    });
  });
});

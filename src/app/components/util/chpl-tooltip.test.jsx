import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplTooltip from './chpl-tooltip';

describe('ChplTooltip', () => {
  it('shows its title in the black, centered tooltip style', () => {
    render(
      <ChplTooltip title="Helpful words" open>
        <button type="button">Target</button>
      </ChplTooltip>,
    );

    const tooltip = screen.getByRole('tooltip').querySelector('.MuiTooltip-tooltip');
    expect(tooltip).toHaveTextContent('Helpful words');
    expect(tooltip).toHaveStyle({ textAlign: 'center', fontSize: '12px' });
  });

  it('draws an arrow', () => {
    render(
      <ChplTooltip title="Helpful words" open>
        <button type="button">Target</button>
      </ChplTooltip>,
    );

    expect(screen.getByRole('tooltip').querySelector('.MuiTooltip-arrow')).toBeInTheDocument();
  });

  it("keeps a caller's tooltip and arrow props next to its own styles", () => {
    render(
      <ChplTooltip
        title="Helpful words"
        open
        slotProps={{
          tooltip: { 'data-testid': 'the-tooltip' },
          arrow: { 'data-testid': 'the-arrow' },
        }}
      >
        <button type="button">Target</button>
      </ChplTooltip>,
    );

    expect(screen.getByTestId('the-tooltip')).toHaveStyle({ textAlign: 'center' });
    expect(screen.getByTestId('the-arrow')).toBeInTheDocument();
  });

  it("keeps a caller's other slot props, such as the popper", () => {
    render(
      <ChplTooltip title="Helpful words" open slotProps={{ popper: { 'data-testid': 'the-popper' } }}>
        <button type="button">Target</button>
      </ChplTooltip>,
    );

    expect(screen.getByTestId('the-popper')).toBeInTheDocument();
  });
});

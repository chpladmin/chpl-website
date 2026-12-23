import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import ChplFilterChips from './filter-chips';

import { FilterProvider, defaultFilter } from 'components/filter';
import pageStateReducer from 'components/page-state/pageState.slice';

const filters = [{
  ...defaultFilter,
  key: 'currentStatusNames',
  display: 'Change Request Status',
  values: [{ value: 'Accepted', default: true }],
}];

const renderChips = (isLoading) => render(
  <Provider store={configureStore({ reducer: { pageState: pageStateReducer } })}>
    <FilterProvider filters={filters} storageKey="test-filterChips" isLoading={isLoading}>
      <ChplFilterChips />
    </FilterProvider>
  </Provider>,
);

describe('the filter chips', () => {
  describe('while the filters load', () => {
    it('shows "Filters Applied:" as real text in a real card, with the filters as shapes', () => {
      const { container } = renderChips(true);
      expect(screen.getByText('Filters Applied:')).toBeInTheDocument();
      expect(container.querySelector('.MuiCard-root')).not.toBeNull();
      expect(container.querySelectorAll('[aria-hidden="true"] .MuiSkeleton-root').length).toBeGreaterThan(0);
      expect(screen.queryByText('Change Request Status')).not.toBeInTheDocument();
    });

    it('announces only that filters are loading', () => {
      renderChips(true);
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading filters$/);
    });
  });

  describe('once the filters load', () => {
    it('shows the selected filters, with no status or shapes', () => {
      const { container } = renderChips(false);
      expect(screen.getByText('Filters Applied:')).toBeInTheDocument();
      expect(screen.getByText('Change Request Status')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(container.querySelector('.MuiSkeleton-root')).toBeNull();
    });
  });
});

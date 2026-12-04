import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import ChplSearchResultControls from './chpl-search-result-controls';

import { useFilterContext } from 'components/filter/filter-context';

jest.mock('components/filter/filter-context', () => ({ useFilterContext: jest.fn() }));

const store = configureStore({ reducer: { widget: () => ({ open: null }) } });

const renderControls = ({ showEmptyState = false }) => render(
  <Provider store={store}>
    <ChplSearchResultControls
      recordCount={0}
      pageStart={0}
      pageEnd={0}
      sticky={false}
      showEmptyState={showEmptyState}
    >
      <button type="button">Add</button>
    </ChplSearchResultControls>
  </Provider>,
);

beforeEach(() => {
  useFilterContext.mockReturnValue(undefined);
});

describe('the search result controls with no results', () => {
  it('hides the actions by default', () => {
    renderControls({});

    expect(screen.queryByText('Add')).toBeNull();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });

  it('keeps the actions when the empty state is shown', () => {
    renderControls({ showEmptyState: true });

    expect(screen.getByText('Add')).toBeInTheDocument();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });
});

describe('the search result controls when filters leave no results', () => {
  const setSearchTerm = jest.fn();
  const dispatch = jest.fn();
  const withContext = (searchTerm, selected) => useFilterContext.mockReturnValue({
    dispatch,
    filters: [{ values: [{ selected }] }],
    searchTerm,
    setSearchTerm,
  });

  beforeEach(() => {
    dispatch.mockClear();
    setSearchTerm.mockClear();
  });

  it('offers no reset when nothing is filtered', () => {
    withContext('', false);
    renderControls({ showEmptyState: true });

    expect(screen.getByText('No results found')).toBeInTheDocument();
    expect(screen.queryByText('Reset All Filters')).toBeNull();
  });

  it('explains the empty result and resets to the default filters, keeping the search term', () => {
    withContext('abc', true);
    renderControls({ showEmptyState: true });

    expect(screen.getByText(/Try clearing your filters or search term/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Reset All Filters'));

    expect(dispatch).toHaveBeenCalledWith('resetAll');
    expect(setSearchTerm).not.toHaveBeenCalled();
  });
});

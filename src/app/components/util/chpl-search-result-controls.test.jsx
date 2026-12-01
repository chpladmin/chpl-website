import React from 'react';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

import ChplSearchResultControls from './chpl-search-result-controls';

const store = configureStore({ reducer: { widget: () => ({ open: null }) } });

const renderControls = ({ showActionsWhenEmpty = false, showEmptyState = false }) => render(
  <Provider store={store}>
    <ChplSearchResultControls
      recordCount={0}
      pageStart={0}
      pageEnd={0}
      sticky={false}
      showActionsWhenEmpty={showActionsWhenEmpty}
      showEmptyState={showEmptyState}
    >
      <button type="button">Add</button>
    </ChplSearchResultControls>
  </Provider>,
);

describe('the search result controls with no results', () => {
  it('hides the actions by default', () => {
    renderControls({});

    expect(screen.queryByText('Add')).toBeNull();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });

  it('keeps the actions when showActionsWhenEmpty is set', () => {
    renderControls({ showActionsWhenEmpty: true, showEmptyState: true });

    expect(screen.getByText('Add')).toBeInTheDocument();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });
});

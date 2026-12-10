import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import ChplDecisionSupportInterventionsSearchView from './decision-support-interventions-view';

import { useFetchListings } from 'api/search';
import pageStateReducer from 'components/page-state/pageState.slice';
import { FlagContext } from 'shared/contexts';

jest.mock('api/search', () => ({ useFetchListings: jest.fn() }));
jest.mock('components/action-widget/action-button', () => () => null);
jest.mock('components/certification-status/certification-status', () => () => null);
jest.mock('components/download-listings/download-listings', () => () => null);
jest.mock('components/filter', () => ({
  ChplFilterLayout: ({ children }) => children,
  ChplFilterSearchBar: () => null,
  useFilterContext: () => ({ queryString: () => '' }),
}));

const listing = {
  id: 1,
  chplProductNumber: '15.04.04.1234.Prod.01.00.1.240101',
  certificationDate: 1704067200000,
  certificationStatus: { name: 'Active' },
  developer: { id: 2, name: 'Developer' },
  product: { name: 'Acme EHR' },
  version: { name: '1.0' },
  riskManagementSummaryInformation: { value: 'https://example.com/risk' },
};

const renderView = () => {
  useFetchListings.mockReturnValue({
    data: { results: [listing], recordCount: 1 },
    isError: false,
    isFetching: false,
    isLoading: false,
    isPreviousData: false,
  });
  const store = configureStore({
    reducer: { pageState: pageStateReducer, widget: () => ({ open: null }) },
  });
  render(
    <Provider store={store}>
      <FlagContext.Provider value={{ hti5ErdIsOn: true }}>
        <ChplDecisionSupportInterventionsSearchView />
      </FlagContext.Provider>
    </Provider>,
  );
};

describe('the Decision Support Interventions results with hti5ErdIsOn', () => {
  it('describes risk management practices without pointing to the URLs', () => {
    renderView();

    expect(screen.getByText(/apply intervention risk management practices, including risk analysis/)).toBeInTheDocument();
    expect(screen.queryByText(/URLs listed in the Risk Management Summary Information column/)).not.toBeInTheDocument();
  });

  it('does not show Risk Management Summary Information on the results', () => {
    renderView();

    expect(screen.getByText('Acme EHR')).toBeInTheDocument();
    expect(screen.queryByText('Risk Management Summary Information')).not.toBeInTheDocument();
    expect(screen.queryByText(/does not currently supply a Predictive DSI/)).not.toBeInTheDocument();
  });
});

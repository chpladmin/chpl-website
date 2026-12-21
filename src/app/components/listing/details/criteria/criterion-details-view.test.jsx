import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import ChplCriterionDetailsView from './criterion-details-view';

import { FlagContext, ListingContext } from 'shared/contexts';

jest.mock('./code-set-indicator/code-set-indicator', () => () => null);

const criterion = {
  success: true,
  riskManagementSummaryInformation: 'https://example.com/risk',
  criterion: {
    id: 210,
    number: '170.315 (b)(11)',
    certificationEdition: null,
    attributes: { riskManagementSummaryInformation: true },
  },
};

const renderView = () => {
  const store = configureStore({
    reducer: { userInfo: () => ({ user: null }) },
  });
  render(
    <Provider store={store}>
      <FlagContext.Provider value={{ hti5ErdIsOn: true }}>
        <ListingContext.Provider value={{ listing: { chplProductNumber: '15.04.04.1234.Prod.01.00.1.240101', product: { name: 'Product' } } }}>
          <ChplCriterionDetailsView criterion={criterion} />
        </ListingContext.Provider>
      </FlagContext.Provider>
    </Provider>,
  );
};

describe('the criterion details with hti5ErdIsOn', () => {
  it('does not show Risk Management Summary Information', () => {
    renderView();

    expect(screen.queryByText('Risk Management Summary Information')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /example\.com\/risk/ })).not.toBeInTheDocument();
  });
});

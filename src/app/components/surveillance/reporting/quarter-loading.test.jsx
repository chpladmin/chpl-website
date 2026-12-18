import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import { Provider } from 'react-redux';

import ChplQuarterEdit from './quarter-edit';
import ChplQuarterEditListingSurveillanceData from './quarter-edit-listing-surveillance-data';
import ChplQuarterView from './quarter-view';

import {
  useFetchCapStatuses,
  useFetchSurveillanceGroundsForInitiating,
  useFetchSurveillanceOutcomes,
  useFetchSurveillanceProcessTypes,
} from 'api/data';
import {
  useDeleteQuarterly,
  useFetchRelevantListings,
  usePutQuarterly,
  usePutRelevantSurveillance,
} from 'api/surveillance';
import actionBarReducer from 'components/action-bar/actionBar.slice';

jest.mock('api/data', () => ({
  useFetchCapStatuses: jest.fn(),
  useFetchSurveillanceGroundsForInitiating: jest.fn(),
  useFetchSurveillanceOutcomes: jest.fn(),
  useFetchSurveillanceProcessTypes: jest.fn(),
}));
jest.mock('api/surveillance', () => ({
  useDeleteQuarterly: jest.fn(),
  useFetchRelevantListings: jest.fn(),
  usePutQuarterly: jest.fn(),
  usePutRelevantSurveillance: jest.fn(),
}));
jest.mock('components/surveillance/complaints/complaints', () => function ChplComplaints() {
  return null;
});

const report = {
  id: 1,
  acb: { name: 'Drummond Group' },
  year: 2026,
  quarter: 'Q1',
  startDay: '2026-01-01',
  endDay: '2026-03-31',
};
const listing = {
  id: 2,
  chplProductNumber: '15.04.04.1234.Prod.01.00.1.240101',
  certificationDay: '2024-01-01',
  surveillances: [],
};

const loaded = (data) => ({ data, isLoading: false, isSuccess: true });
const loading = { data: undefined, isLoading: true, isSuccess: false };

const renderWith = (ui) => render(
  <Provider store={configureStore({ reducer: { actionBar: actionBarReducer } })}>
    <SnackbarProvider>
      { ui }
    </SnackbarProvider>
  </Provider>,
);

const openListingsTab = () => fireEvent.click(screen.getByRole('button', { name: 'Listings with relevant surveillance' }));

beforeEach(() => {
  useDeleteQuarterly.mockReturnValue({ mutate: jest.fn() });
  usePutQuarterly.mockReturnValue({ mutate: jest.fn() });
  usePutRelevantSurveillance.mockReturnValue({ mutate: jest.fn() });
  useFetchCapStatuses.mockReturnValue(loaded([]));
  useFetchSurveillanceGroundsForInitiating.mockReturnValue(loaded([]));
  useFetchSurveillanceOutcomes.mockReturnValue(loaded([]));
  useFetchSurveillanceProcessTypes.mockReturnValue(loaded([]));
});

describe.each([
  ['view', ChplQuarterView],
  ['edit', ChplQuarterEdit],
])('the listings tab of the quarter %s screen', (_screen, Quarter) => {
  it('shows the real card title and a skeleton of the rows while the listings load', () => {
    useFetchRelevantListings.mockReturnValue(loading);
    renderWith(<Quarter report={report} dispatch={jest.fn()} />);
    openListingsTab();

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading listings with relevant surveillance$/);
    expect(screen.getAllByText('Listings with relevant surveillance').length).toBeGreaterThan(0);
    expect(screen.queryByText('No listings with relevant surveillance apply')).not.toBeInTheDocument();
  });

  it('shows the listings once they arrive', () => {
    useFetchRelevantListings.mockReturnValue(loaded([listing]));
    renderWith(<Quarter report={report} dispatch={jest.fn()} />);
    openListingsTab();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText(listing.chplProductNumber)).toBeInTheDocument();
  });
});

describe('the listings tab of the quarter edit screen', () => {
  it('says there are no listings only once they have loaded and there are none', () => {
    useFetchRelevantListings.mockReturnValue(loaded([]));
    renderWith(<ChplQuarterEdit report={report} dispatch={jest.fn()} />);
    openListingsTab();

    expect(screen.getByText('No listings with relevant surveillance apply')).toBeInTheDocument();
  });
});

describe('the surveillance data form', () => {
  const surveillance = { id: 3, k1Reviewed: true };

  it('shows a skeleton, with the real k1 switch set to its value, while its lists load', () => {
    useFetchSurveillanceOutcomes.mockReturnValue(loading);
    renderWith(<ChplQuarterEditListingSurveillanceData surveillance={surveillance} reportId={1} dispatch={jest.fn()} />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading surveillance data form$/);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    const k1 = screen.getByRole('checkbox', { name: '§170.523(k)(1) Reviewed: Yes' });
    expect(k1).toBeChecked();
    expect(k1).toBeDisabled();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows the form once its lists arrive', () => {
    renderWith(<ChplQuarterEditListingSurveillanceData surveillance={surveillance} reportId={1} dispatch={jest.fn()} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: '§170.523(k)(1) Reviewed: Yes' })).toBeEnabled();
  });
});

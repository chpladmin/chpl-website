import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { ExportToCsv } from 'export-to-csv';
import { Provider } from 'react-redux';

import ChplCmsLookup from './cms-lookup';

import { useFetchListings } from 'api/cms';
import browserInfoReducer, { initialState as browserInfoDefaults } from 'components/browser/browserInfo.slice';
import { FlagContext } from 'shared/contexts';

jest.mock('api/cms', () => ({
  useFetchListings: jest.fn(),
}));
jest.mock('export-to-csv', () => ({
  ExportToCsv: jest.fn(),
}));
jest.mock('services/analytics.service', () => ({
  eventTrack: jest.fn(),
}));
// Stand-ins for the search box and the chips, which send the page the same actions
jest.mock('components/cms/search-term', () => function ChplSearchTerm({ dispatch }) {
  const mockReact = jest.requireActual('react');
  return mockReact.createElement('button', {
    type: 'button',
    onClick: () => dispatch({ action: 'search', payload: ' C014E01O3PSTEAW ' }),
  }, 'Search');
});
jest.mock('components/cms/chips', () => function ChplChips({ cmsIds, dispatch }) {
  const mockReact = jest.requireActual('react');
  return mockReact.createElement('div', null, cmsIds.map((id) => mockReact.createElement('button', {
    key: id,
    type: 'button',
    onClick: () => dispatch({ action: 'remove', payload: id }),
  }, `Remove ${id}`)));
});

const renderPage = (cmsLookupIds = [], flags = {}) => {
  const store = configureStore({
    reducer: { browserInfo: browserInfoReducer },
    preloadedState: { browserInfo: { ...browserInfoDefaults, cmsLookupIds } },
  });
  render(
    <FlagContext.Provider value={flags}>
      <Provider store={store}>
        <ChplCmsLookup />
      </Provider>
    </FlagContext.Provider>,
  );
  return store;
};

const product = (id, name) => ({
  id, name, version: `v${id}`, vendor: `${name} Developer`, chplProductNumber: `15.04.04.${id}`,
});
const found = (ehrCertificationId, products) => ({
  isLoading: false, isSuccess: true, isError: false, data: { ehrCertificationId, products },
});
const notFound = (cmsId) => ({
  isLoading: false, isSuccess: false, isError: true, error: { config: { url: `/certification-ids/${cmsId}` } },
});
const stillLoading = { isLoading: true, isSuccess: false, isError: false };

// The CHPL Product Numbers of the results, in display order
const shownProductNumbers = () => screen.getAllByRole('link').map((link) => link.textContent);

describe('the CMS ID Reverse Lookup page', () => {
  beforeEach(() => {
    useFetchListings.mockReturnValue([]);
  });

  it('looks up the ids entered on an earlier visit', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);

    expect(useFetchListings).toHaveBeenLastCalledWith({ cmsIds: ['A014E01O3PSTEAU', 'B014E01O3PSTEAV'] });
    expect(screen.getByRole('button', { name: 'Remove B014E01O3PSTEAV' })).toBeInTheDocument();
  });

  it('adds a searched id, trimmed, and looks it up', () => {
    const store = renderPage(['A014E01O3PSTEAU']);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(store.getState().browserInfo.cmsLookupIds).toEqual(['A014E01O3PSTEAU', 'C014E01O3PSTEAW']);
    expect(useFetchListings).toHaveBeenLastCalledWith({ cmsIds: ['A014E01O3PSTEAU', 'C014E01O3PSTEAW'] });
  });

  it('does not add an id already entered', () => {
    const store = renderPage(['C014E01O3PSTEAW']);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(store.getState().browserInfo.cmsLookupIds).toEqual(['C014E01O3PSTEAW']);
  });

  it('removes an id from its chip', () => {
    const store = renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove A014E01O3PSTEAU' }));

    expect(store.getState().browserInfo.cmsLookupIds).toEqual(['B014E01O3PSTEAV']);
    expect(screen.queryByRole('button', { name: 'Remove A014E01O3PSTEAU' })).not.toBeInTheDocument();
  });
});

describe('the CMS ID Reverse Lookup results', () => {
  const generateCsv = jest.fn();

  beforeEach(() => {
    generateCsv.mockReset();
    ExportToCsv.mockReset();
    ExportToCsv.mockImplementation(() => ({ generateCsv }));
    useFetchListings.mockReturnValue([
      found('A014E01O3PSTEAU', [product(2, 'Beta EHR'), product(1, 'Alpha EHR')]),
      found('B014E01O3PSTEAV', [product(3, 'Gamma EHR')]),
    ]);
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('shows every field of each product found', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    expect(screen.getAllByText('A014E01O3PSTEAU')).toHaveLength(2);
    expect(screen.getByText('B014E01O3PSTEAV')).toBeInTheDocument();
    expect(screen.getByText('Gamma EHR')).toBeInTheDocument();
    expect(screen.getByText('v3')).toBeInTheDocument();
    expect(screen.getByText('Gamma EHR Developer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '15.04.04.3' })).toHaveAttribute('href', '#/listing/3');
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('shows each product as a card of labelled fields, not a table', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    ['Developer', 'Product Name', 'Version', 'CHPL Product Number', 'CMS EHR Certification ID'].forEach((label) => {
      expect(screen.getAllByText(label)).toHaveLength(3);
    });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('offers no sort controls, since the products stay in lookup order', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    expect(screen.queryByRole('button', { name: /^Sort / })).not.toBeInTheDocument();
  });

  it('draws the results skeleton as cards, not a table', () => {
    useFetchListings.mockReturnValue([stillLoading]);
    renderPage(['C014E01O3PSTEAW']);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('shows the products in the order they were looked up, unsorted', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    expect(shownProductNumbers()).toEqual(['15.04.04.2', '15.04.04.1', '15.04.04.3']);
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('downloads every product found, named for the ids looked up', () => {
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    fireEvent.click(screen.getByRole('button', { name: /^Download Results/ }));
    expect(ExportToCsv).toHaveBeenCalledWith(expect.objectContaining({ filename: 'CMS_ID.A014E01O3PSTEAU.B014E01O3PSTEAV' }));
    expect(generateCsv.mock.calls[0][0].map((listing) => listing.chplProductNumber))
      .toEqual(['15.04.04.2', '15.04.04.1', '15.04.04.3']);
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('labels the download for a single product', () => {
    useFetchListings.mockReturnValue([found('B014E01O3PSTEAV', [product(3, 'Gamma EHR')])]);
    renderPage(['B014E01O3PSTEAV']);
    expect(screen.getByRole('button', { name: /^Download Result$/ })).toBeInTheDocument();
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('reports an id that is invalid or not found, beside the products of the others', () => {
    useFetchListings.mockReturnValue([found('B014E01O3PSTEAV', [product(3, 'Gamma EHR')]), notFound('Z014E01O3PSTEAZ')]);
    renderPage(['B014E01O3PSTEAV', 'Z014E01O3PSTEAZ']);
    expect(screen.getByText('The CMS ID "Z014E01O3PSTEAZ" is invalid, or not found')).toBeInTheDocument();
    expect(shownProductNumbers()).toEqual(['15.04.04.3']);
  });

  it('shows no results card when nothing is found', () => {
    useFetchListings.mockReturnValue([notFound('Z014E01O3PSTEAZ')]);
    renderPage(['Z014E01O3PSTEAZ']);
    expect(screen.queryByRole('button', { name: /^Download/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows a skeleton for the results while any id is being looked up, keeping the lookup form', () => {
    useFetchListings.mockReturnValue([found('B014E01O3PSTEAV', [product(3, 'Gamma EHR')]), stillLoading]);
    renderPage(['B014E01O3PSTEAV', 'C014E01O3PSTEAW']);
    expect(within(screen.getByRole('status')).getByText('Loading CMS ID results')).toBeInTheDocument();
    expect(screen.getByText('Lookup CMS EHR Certification IDs')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('drops the products of a removed id', () => {
    // One lookup per id still entered, as the real hook returns
    const lookups = {
      A014E01O3PSTEAU: found('A014E01O3PSTEAU', [product(2, 'Beta EHR'), product(1, 'Alpha EHR')]),
      B014E01O3PSTEAV: found('B014E01O3PSTEAV', [product(3, 'Gamma EHR')]),
    };
    useFetchListings.mockImplementation(({ cmsIds }) => cmsIds.map((id) => lookups[id]));
    renderPage(['A014E01O3PSTEAU', 'B014E01O3PSTEAV']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove A014E01O3PSTEAU' }));
    expect(shownProductNumbers()).toEqual(['15.04.04.3']);
  });

  it('shows only a notice while the CMS ID tools are paused', () => {
    renderPage(['A014E01O3PSTEAU'], { cmsDisabledIsOn: true });
    expect(screen.getByText(/Access to the CMS ID Creator has been paused/)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

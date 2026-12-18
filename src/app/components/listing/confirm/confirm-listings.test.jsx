import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ChplConfirmListings from './confirm-listings';

import { useFetchPendingListing, useFetchPendingListings, useRejectPendingListing } from 'api/pending-listings';

jest.mock('api/pending-listings', () => ({
  useFetchPendingListing: jest.fn(),
  useFetchPendingListings: jest.fn(),
  useRejectPendingListing: jest.fn(),
}));
jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: jest.fn() }),
}));

const listingWithErrors = {
  id: 1,
  chplProductNumber: '15.04.04.1111.AAAA.01.00.1.240101',
  developer: 'Developer A',
  product: 'Product A',
  version: '1',
  certificationDate: 1704067200000,
  status: 'UPLOAD_SUCCESS',
  // stored when the upload was validated, so it can differ from the messages the details load
  errorCount: 5,
  warningCount: 0,
};
const listingWithoutMessages = {
  ...listingWithErrors,
  id: 2,
  chplProductNumber: '15.04.04.2222.BBBB.01.00.1.240101',
  developer: 'Developer B',
  errorCount: 0,
};
const queue = [listingWithErrors, listingWithoutMessages];

// react-query keeps each result's reference stable between renders, and the
// page's effects depend on that, so each id gets one result object
const loaded = (data) => ({ data, isError: false });
const notYetLoaded = loaded(undefined);
const noListing = loaded({});
const failed = { data: undefined, isError: true };

const renderPage = (detailsById) => {
  useFetchPendingListings.mockReturnValue({ data: queue, isLoading: false });
  useFetchPendingListing.mockImplementation(({ id }) => (id ? detailsById[id] : noListing));
  useRejectPendingListing.mockReturnValue({ mutate: jest.fn() });
  return render(<ChplConfirmListings onProcess={() => {}} />);
};

describe('the View Products in the process of upload page', () => {
  it('shows no "See messages" button before a listing\'s messages have loaded', () => {
    renderPage({ 1: notYetLoaded, 2: notYetLoaded });

    expect(screen.getByText('Developer A')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /See messages/ })).not.toBeInTheDocument();
  });

  it('shows "See messages" only for the listings whose loaded messages include an error or warning', () => {
    renderPage({
      1: loaded({ id: 1, errorMessages: ['Error one', 'Error two'], warningMessages: [] }),
      2: loaded({ id: 2, errorMessages: [], warningMessages: [] }),
    });

    expect(screen.getAllByRole('button', { name: /See messages/ })).toHaveLength(1);
  });

  it('opens the messages drawer from "See messages", leaves no badges once it is closed, and opens it again on the next click', () => {
    const { container } = renderPage({
      1: loaded({ id: 1, errorMessages: ['Error one', 'Error two'], warningMessages: [] }),
      2: loaded({ id: 2, errorMessages: [], warningMessages: [] }),
    });

    fireEvent.click(screen.getByRole('button', { name: /See messages/ }));
    expect(screen.getByText('Error one')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close widget' }));
    expect(screen.queryByText('Error one')).not.toBeInTheDocument();
    expect(container.querySelector('#action-bar-messages-toggle-errors')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /See messages/ }));
    expect(screen.getByText('Error one')).toBeInTheDocument();
  });

  it('says a listing\'s messages are not available when its details fail to load, and goes on to load the next listing', () => {
    renderPage({
      1: failed,
      2: loaded({ id: 2, errorMessages: [], warningMessages: ['A warning'] }),
    });

    expect(screen.getByText('Messages not available')).toBeInTheDocument();
    expect(screen.queryByText(/5 errors/)).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /See messages/ })).toHaveLength(1);
  });

  it('draws a skeleton in place of the counts until a listing\'s messages load', () => {
    renderPage({ 1: notYetLoaded, 2: notYetLoaded });

    expect(screen.getAllByText('Loading error and warning counts')).toHaveLength(2);
    expect(screen.queryByText(/\d+ errors?/)).not.toBeInTheDocument();
  });

  it('counts the different errors and warnings in the loaded messages, not the queue\'s stored counts', () => {
    renderPage({
      1: loaded({ id: 1, errorMessages: ['Error one', 'Error two', 'Error two'], warningMessages: ['A warning'] }),
      2: loaded({ id: 2, errorMessages: [], warningMessages: [] }),
    });

    expect(screen.queryByText('Loading error and warning counts')).not.toBeInTheDocument();
    expect(screen.getByText(/2 errors/)).toHaveTextContent('2 errors1 warning');
    expect(screen.getByText(/0 errors/)).toHaveTextContent('0 errors0 warnings');
    expect(screen.queryByText(/5 errors/)).not.toBeInTheDocument();
  });

  it('says nothing about unavailable messages when every listing\'s details load', () => {
    renderPage({
      1: loaded({ id: 1, errorMessages: ['Error one'], warningMessages: [] }),
      2: loaded({ id: 2, errorMessages: [], warningMessages: [] }),
    });

    expect(screen.queryByText('Messages not available')).not.toBeInTheDocument();
  });
});

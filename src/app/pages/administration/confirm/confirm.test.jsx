import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import mockMutation from '../../../../../test/mock-mutation';

import ChplConfirm from './confirm';

import {
  useConfirmPendingListing,
  useFetchPendingListing,
  useRejectPendingListing,
} from 'api/pending-listings';

jest.mock('api/pending-listings', () => ({
  useConfirmPendingListing: jest.fn(),
  useFetchPendingListing: jest.fn(),
  useRejectPendingListing: jest.fn(),
}));
// Confirm stands in for the action bar's button, without its disabled state, so
// a second click reaches the page the way one can before isLoading arrives
jest.mock('components/action-bar', () => ({
  // eslint-disable-next-line react/prop-types
  ChplActionBar: ({ dispatch }) => <button type="button" onClick={() => dispatch('confirm')}>Confirm</button>,
  // eslint-disable-next-line react/prop-types
  ChplActionBarLoading: ({ buttons, messageToggles }) => <div>{`Action bar skeleton with ${buttons} buttons${messageToggles ? ' and message toggles' : ''}`}</div>,
  useActionBar: () => () => {},
}));
// The steps have their own tests; here they only need to be told apart
jest.mock('components/listing/confirm', () => ({
  ...jest.requireActual('components/listing/confirm'),
  ChplConfirmDeveloper: () => <div>Developer step</div>,
  ChplConfirmListing: () => <div>Listing step</div>,
  ChplConfirmProduct: () => null,
  // eslint-disable-next-line react/prop-types
  ChplConfirmProgress: ({ dispatch }) => <button type="button" onClick={() => dispatch('next')}>Next</button>,
  ChplConfirmVersion: () => null,
}));
jest.mock('notistack', () => ({
  useSnackbar: () => ({ closeSnackbar: jest.fn(), enqueueSnackbar: jest.fn() }),
}));

const pendingListing = {
  id: 1,
  chplProductNumber: '15.04.04.1234.ABCD.01.00.1.240101',
  developer: { id: 2, name: 'A Developer' },
  errorMessages: [],
  warningMessages: [],
};

describe('confirming a pending listing', () => {
  beforeEach(() => {
    useConfirmPendingListing.mockReturnValue({ mutate: jest.fn() });
    useRejectPendingListing.mockReturnValue({ mutate: jest.fn() });
  });

  it('shows the skeleton while the pending listing loads', () => {
    useFetchPendingListing.mockReturnValue({ data: undefined, isLoading: true, isSuccess: false });
    render(<ChplConfirm id={1} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading pending listing');
    expect(screen.queryByText('Developer step')).not.toBeInTheDocument();
  });

  it('shows the real page header, heading and Developer step choices while it loads', () => {
    useFetchPendingListing.mockReturnValue({ data: undefined, isLoading: true, isSuccess: false });
    render(<ChplConfirm id={1} />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByText('Confirm Pending Listing')).toBeInTheDocument();
    expect(screen.getByText('Inspecting Listing:')).toBeInTheDocument();
    expect(screen.getByText('Choose A Developer To Use')).toBeInTheDocument();
    expect(screen.getByText('Existing Developers')).toBeInTheDocument();
  });

  it('covers the footer with an action bar skeleton of three buttons and the message toggles while it loads', () => {
    useFetchPendingListing.mockReturnValue({ data: undefined, isLoading: true, isSuccess: false });
    render(<ChplConfirm id={1} />);
    expect(screen.getByText('Action bar skeleton with 3 buttons and message toggles')).toBeInTheDocument();
  });

  it('opens on the developer step once the pending listing arrives', () => {
    useFetchPendingListing.mockReturnValue({ data: pendingListing, isLoading: false, isSuccess: true });
    render(<ChplConfirm id={1} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText(`Inspecting Listing: ${pendingListing.chplProductNumber}`)).toBeInTheDocument();
    expect(screen.getByText('Developer step')).toBeInTheDocument();
  });
});

describe('confirming the listing at the last step', () => {
  let confirmRequest;

  beforeEach(() => {
    confirmRequest = mockMutation();
    useConfirmPendingListing.mockImplementation(confirmRequest.useMutation);
    useRejectPendingListing.mockImplementation(mockMutation().useMutation);
    useFetchPendingListing.mockReturnValue({ data: pendingListing, isLoading: false, isSuccess: true });
  });

  const goToListingStep = () => {
    render(<ChplConfirm id={1} />);
    ['product', 'version', 'listing'].forEach(() => fireEvent.click(screen.getByRole('button', { name: 'Next' })));
    expect(screen.getByText('Listing step')).toBeInTheDocument();
  };

  it('sends the confirmation once when Confirm is clicked twice', () => {
    goToListingStep();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(confirmRequest.mutate).toHaveBeenCalledTimes(1);
  });

  it('lets the user confirm again after a failure', () => {
    goToListingStep();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    confirmRequest.fail({ response: { data: { errorMessages: ['A problem'], warningMessages: [] } } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(confirmRequest.mutate).toHaveBeenCalledTimes(2);
  });
});

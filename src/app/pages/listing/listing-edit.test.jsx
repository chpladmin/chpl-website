import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { arrayOf, func, string } from 'prop-types';

import mockMutation from '../../../../test/mock-mutation';

import ChplListingEditPage from './listing-edit';

import { usePutListing } from 'api/listing';
import { eventTrack } from 'services/analytics.service';
import { ListingContext } from 'shared/contexts';

jest.mock('api/listing', () => ({ usePutListing: jest.fn() }));
jest.mock('services/analytics.service', () => ({ eventTrack: jest.fn() }));
jest.mock('shared/contexts', () => ({
  ...jest.requireActual('shared/contexts'),
  useAnalyticsContext: () => ({ analytics: {} }),
}));

// Save stands in for the action bar's button, without its disabled state, so a
// second click reaches the page the way one can before isLoading arrives
function MockEdit({ dispatch, errors }) {
  return (
    <>
      <button type="button" onClick={() => dispatch({ action: 'save', payload: { listing: { id: 1 } } })}>Save</button>
      { errors.map((error) => <div key={error}>{error}</div>) }
    </>
  );
}

MockEdit.propTypes = {
  dispatch: func.isRequired,
  errors: arrayOf(string).isRequired,
};

jest.mock('components/listing/listing-edit', () => MockEdit);
jest.mock('components/listing/listing-edit-upload', () => MockEdit);

const listing = { id: 1, product: { name: 'A Product' } };

const renderPage = (dispatch = jest.fn()) => render(
  <ListingContext.Provider value={{ listing }}>
    <ChplListingEditPage dispatch={dispatch} />
  </ListingContext.Provider>,
);

describe('saving an edited listing', () => {
  let put;

  beforeEach(() => {
    put = mockMutation();
    usePutListing.mockImplementation(put.useMutation);
    eventTrack.mockClear();
  });

  it('sends the listing, and logs the save, once when Save is clicked twice', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(eventTrack).toHaveBeenCalledTimes(1);
  });

  it('sends the listing again after a failed save', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    put.fail({ response: { data: { errorMessages: ['Save failed'] } } });
    expect(screen.getByText('Save failed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(put.mutate).toHaveBeenCalledTimes(2);
  });

  it('leaves the edit page when the save succeeds', () => {
    const dispatch = jest.fn();
    renderPage(dispatch);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    put.succeed({ status: 200 });

    expect(dispatch).toHaveBeenCalledWith({ action: 'cancel' });
  });
});

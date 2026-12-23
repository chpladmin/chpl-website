import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import { func } from 'prop-types';

import mockMutation from '../../../../test/mock-mutation';

import ChplChangeRequest from './change-request';

import { useFetchChangeRequest, useFetchChangeRequestStatusTypes, usePutChangeRequest } from 'api/change-requests';
import { eventTrack } from 'services/analytics.service';
import { UserContext } from 'shared/contexts';

jest.mock('api/change-requests', () => ({
  useFetchChangeRequest: jest.fn(),
  useFetchChangeRequestStatusTypes: jest.fn(),
  usePutChangeRequest: jest.fn(),
}));
jest.mock('services/analytics.service', () => ({ eventTrack: jest.fn() }));
jest.mock('shared/contexts', () => ({
  ...jest.requireActual('shared/contexts'),
  useAnalyticsContext: () => ({ analytics: {} }),
}));

// The buttons stand in for the action bar's, without their disabled state, so a
// second click reaches the page the way one can before isLoading arrives
function MockActionBar({ dispatch }) {
  return (
    <>
      <button type="button" onClick={() => dispatch('edit')}>Edit</button>
      <button type="button" onClick={() => dispatch('save')}>Save</button>
      <button type="button" onClick={() => dispatch('withdraw')}>Withdraw</button>
    </>
  );
}

MockActionBar.propTypes = {
  dispatch: func.isRequired,
};

jest.mock('components/action-bar', () => ({
  ChplActionBar: MockActionBar,
  useActionBar: () => () => {},
}));
jest.mock('./change-request-history', () => ({
  __esModule: true,
  default: () => null,
  ChplChangeRequestHistoryLoading: () => null,
}));

const changeRequest = {
  id: 1,
  changeRequestType: { name: 'Other Change Request' },
  developer: { id: 7, name: 'Some Developer' },
  submittedDateTime: 1700000000000,
  currentStatus: {
    changeRequestStatusType: { id: 1, name: 'Pending ONC-ACB Action' },
    statusChangeDateTime: '2023-11-14T22:13:20Z',
  },
  certificationBodies: [],
  details: {},
  statuses: [],
};

const statusTypes = [
  { id: 1, name: 'Pending ONC-ACB Action' },
  { id: 5, name: 'Cancelled by Requester' },
];

const renderAsDeveloper = async () => {
  render(
    <SnackbarProvider>
      <UserContext.Provider value={{ hasAnyRole: (roles) => roles.includes('chpl-developer') }}>
        <ChplChangeRequest changeRequest={changeRequest} dispatch={jest.fn()} />
      </UserContext.Provider>
    </SnackbarProvider>,
  );
  await act(async () => {});
};

describe('saving a change request', () => {
  let put;

  beforeEach(() => {
    put = mockMutation();
    usePutChangeRequest.mockImplementation(put.useMutation);
    eventTrack.mockClear();
    useFetchChangeRequest.mockReturnValue({ data: changeRequest, isLoading: false, isSuccess: true });
    useFetchChangeRequestStatusTypes.mockReturnValue({ data: statusTypes, isLoading: false, isSuccess: true });
  });

  it('sends the change request once when Save is clicked twice', async () => {
    await renderAsDeveloper();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await act(async () => {});

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    await act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));
    expect(put.mutate).toHaveBeenCalledTimes(1);
  });

  it('sends the change request again after a failed save', async () => {
    await renderAsDeveloper();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { error: 'Save failed' } } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(2));
  });

  it('sends the withdrawal, and logs it, once when Withdraw is clicked twice', async () => {
    await renderAsDeveloper();
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));
    fireEvent.click(screen.getByRole('button', { name: 'Withdraw' }));

    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(put.mutate.mock.calls[0][0].changeRequest.currentStatus.changeRequestStatusType.name).toBe('Cancelled by Requester');
    expect(eventTrack.mock.calls.filter(([data]) => data.event === 'Withdraw Change Request')).toHaveLength(1);
  });
});

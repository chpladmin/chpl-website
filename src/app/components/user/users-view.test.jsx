import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';

import mockMutation from '../../../../test/mock-mutation';

import ChplUsersView from './users-view';

import { usePutUser } from 'api/users';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/users', () => ({ usePutUser: jest.fn() }));
jest.mock('services/analytics.service', () => ({ eventTrack: jest.fn() }));
jest.mock('shared/contexts', () => ({
  ...jest.requireActual('shared/contexts'),
  useAnalyticsContext: () => ({ analytics: {} }),
}));

const user = {
  cognitoId: 'abc-123',
  fullName: 'Pat Example',
  email: 'pat@example.com',
  accountEnabled: true,
  status: 'CONFIRMED',
  organizations: [{ id: 5, name: 'Test ONC-ACB' }],
};

const saveButton = () => document.getElementById('action-bar-save');
const fullNameField = () => screen.queryByLabelText(/^Full Name/);
const nextTasks = () => act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));

const renderAndEdit = async (dispatch = jest.fn()) => {
  render(
    <Provider store={configureStore({ reducer: { actionBar: actionBarReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => true }}>
        <ChplUsersView
          dispatch={dispatch}
          groupNames={['chpl-onc-acb']}
          users={[user]}
          organizationId={5}
        />
      </UserContext.Provider>
    </Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Edit Pat Example' }));
  await act(async () => {});
};

describe('editing a user', () => {
  let put;

  beforeEach(() => {
    put = mockMutation();
    usePutUser.mockImplementation(put.useMutation);
  });

  it('sends the user once when Save is clicked twice', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await nextTasks();
    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('shows the error and enables Save again when the save fails', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { error: 'Save failed' } } });

    expect(saveButton()).toBeEnabled();
    expect(fullNameField()).toBeInTheDocument();
    expect(screen.getByText('Save failed')).toBeInTheDocument();
  });

  it('shows every message when the API sends a list of errors', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { errorMessages: ['First problem', 'Second problem'] } } });

    expect(screen.getByText('First problem')).toBeInTheDocument();
    expect(screen.getByText('Second problem')).toBeInTheDocument();
  });

  it('closes the form when the save succeeds', async () => {
    const dispatch = jest.fn();
    await renderAndEdit(dispatch);
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.succeed();

    expect(fullNameField()).not.toBeInTheDocument();
    expect(dispatch).toHaveBeenCalledWith('refresh');
  });

  it('drops the last save error after Cancel and Edit', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    put.fail({ response: { data: { error: 'Save failed' } } });
    expect(screen.getByText('Save failed')).toBeInTheDocument();

    fireEvent.click(document.getElementById('action-bar-cancel'));
    fireEvent.click(document.getElementById('action-confirmation-yes'));
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Edit Pat Example' }));
    await act(async () => {});

    expect(fullNameField()).toBeInTheDocument();
    expect(screen.queryByText('Save failed')).not.toBeInTheDocument();
  });
});

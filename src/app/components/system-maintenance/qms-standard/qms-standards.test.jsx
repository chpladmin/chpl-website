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

import mockMutation from '../../../../../test/mock-mutation';

import ChplQmsStandards from './qms-standards';

import {
  useDeleteQmsStandard,
  useFetchQmsStandards,
  usePostQmsStandard,
  usePutQmsStandard,
} from 'api/standards';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/standards', () => ({
  useDeleteQmsStandard: jest.fn(),
  useFetchQmsStandards: jest.fn(),
  usePostQmsStandard: jest.fn(),
  usePutQmsStandard: jest.fn(),
}));
jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: jest.fn() }),
}));

const qmsStandard = { id: 3, name: 'ISO 9001' };

const saveButton = () => document.getElementById('action-bar-save');
const nameField = () => screen.queryByLabelText(/^Name/);
const nextTasks = () => act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));

const renderAndEdit = async () => {
  render(
    <Provider store={configureStore({ reducer: { actionBar: actionBarReducer, widget: widgetReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => true }}>
        <ChplQmsStandards />
      </UserContext.Provider>
    </Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  await act(async () => {});
};

describe('editing a QMS standard', () => {
  let put;

  beforeEach(() => {
    put = mockMutation();
    usePutQmsStandard.mockImplementation(put.useMutation);
    usePostQmsStandard.mockImplementation(mockMutation().useMutation);
    useDeleteQmsStandard.mockImplementation(mockMutation().useMutation);
    useFetchQmsStandards.mockReturnValue({ data: [qmsStandard], isLoading: false, isSuccess: true });
  });

  it('sends the standard once when Save is clicked twice, and keeps Save and Cancel disabled while it saves', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    await nextTasks();
    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
    expect(document.getElementById('action-bar-cancel')).toBeDisabled();
  });

  it('enables Save again and shows the errors when the save fails', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { errorMessages: ['Name already exists'] } } });

    expect(saveButton()).toBeEnabled();
    expect(nameField()).toBeInTheDocument();
    expect(screen.getByText('Name already exists')).toBeInTheDocument();
  });

  it('returns to the list when the save succeeds', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.succeed();

    expect(nameField()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });
});

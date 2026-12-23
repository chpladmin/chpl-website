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

import ChplAnnouncements from './announcements';

import {
  useDeleteAnnouncement,
  useFetchAnnouncements,
  usePostAnnouncement,
  usePutAnnouncement,
} from 'api/announcements';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

const mockEnqueueSnackbar = jest.fn();

jest.mock('api/announcements', () => ({
  useDeleteAnnouncement: jest.fn(),
  useFetchAnnouncements: jest.fn(),
  usePostAnnouncement: jest.fn(),
  usePutAnnouncement: jest.fn(),
}));
jest.mock('components/activity/system-maintenance-activity', () => () => null);
jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueueSnackbar }),
}));

const announcement = {
  id: 7,
  title: 'Planned outage',
  text: 'CHPL will be down',
  startDateTime: '2026-12-01T09:00',
  endDateTime: '2026-12-02T09:00',
  isPublic: true,
};

const saveButton = () => document.getElementById('action-bar-save');
const deleteButton = () => document.getElementById('action-bar-delete');
const titleField = () => screen.queryByLabelText(/^Title/);
const nextTasks = () => act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));

const renderAndEdit = async () => {
  render(
    <Provider store={configureStore({ reducer: { actionBar: actionBarReducer, widget: widgetReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => true }}>
        <ChplAnnouncements />
      </UserContext.Provider>
    </Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  await act(async () => {});
};

describe('editing an announcement', () => {
  let put;
  let remove;

  beforeEach(() => {
    put = mockMutation();
    remove = mockMutation();
    mockEnqueueSnackbar.mockClear();
    useFetchAnnouncements.mockReturnValue({ data: [announcement], isLoading: false, isSuccess: true });
    usePutAnnouncement.mockImplementation(put.useMutation);
    usePostAnnouncement.mockImplementation(mockMutation().useMutation);
    useDeleteAnnouncement.mockImplementation(remove.useMutation);
  });

  it('sends the announcement once when Save is clicked twice, and keeps the form open while it saves', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await nextTasks();
    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
    expect(titleField()).toBeInTheDocument();
  });

  it('keeps the form and the changes, and enables Save again, when the save fails', async () => {
    await renderAndEdit();
    fireEvent.change(titleField(), { target: { value: 'Changed title' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { error: 'Save failed' } } });

    expect(saveButton()).toBeEnabled();
    expect(titleField()).toHaveValue('Changed title');
    expect(mockEnqueueSnackbar).toHaveBeenCalledWith('Save failed', { variant: 'error' });
  });

  it('closes the form when the save succeeds', async () => {
    await renderAndEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.succeed();

    expect(titleField()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it('disables Save and Delete while a delete is running, and closes the form once it succeeds', async () => {
    await renderAndEdit();
    fireEvent.click(deleteButton());
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    expect(remove.mutate).toHaveBeenCalledTimes(1);
    await nextTasks();
    expect(saveButton()).toBeDisabled();
    expect(deleteButton()).toBeDisabled();

    remove.succeed();

    expect(titleField()).not.toBeInTheDocument();
  });
});

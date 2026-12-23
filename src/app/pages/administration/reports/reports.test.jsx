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

import ChplReports from './reports';

import { useFetchAcbs } from 'api/acbs';
import {
  useDeleteTrigger,
  useFetchJobTypes,
  useFetchUserTriggers,
  usePostTrigger,
  usePutJob,
  usePutTrigger,
} from 'api/jobs';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/acbs', () => ({
  useFetchAcbs: jest.fn(),
}));
jest.mock('api/jobs', () => ({
  useDeleteTrigger: jest.fn(),
  useFetchJobTypes: jest.fn(),
  useFetchUserTriggers: jest.fn(),
  usePostTrigger: jest.fn(),
  usePutJob: jest.fn(),
  usePutTrigger: jest.fn(),
}));
const mockEnqueueSnackbar = jest.fn();

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueueSnackbar }),
}));

const loading = { data: undefined, isLoading: true, isSuccess: false };
const loaded = (data) => ({ data, isLoading: false, isSuccess: true });

const jobType = {
  name: 'Summary Statistics',
  description: 'Statistics about the CHPL',
  group: 'chplJobs',
  jobDataMap: {},
};

const editableJobType = {
  name: 'Inheritance Error Report',
  description: 'Listings with inheritance errors',
  group: 'chplJobs',
  jobDataMap: { editableJobFields: true, email: 'reports@example.com' },
};

const renderReports = () => render(
  <Provider store={configureStore({ reducer: { actionBar: actionBarReducer, widget: widgetReducer } })}>
    <UserContext.Provider value={{ hasAnyRole: () => true }}>
      <ChplReports />
    </UserContext.Provider>
  </Provider>,
);

describe('the scheduled reports page', () => {
  beforeEach(() => {
    [useDeleteTrigger, usePostTrigger, usePutJob, usePutTrigger].forEach((hook) => hook.mockReturnValue({ mutate: jest.fn() }));
    useFetchAcbs.mockReturnValue(loaded({ acbs: [] }));
    useFetchJobTypes.mockReturnValue(loaded([jobType]));
    useFetchUserTriggers.mockReturnValue(loaded([]));
  });

  it('shows one skeleton for both cards while either is loading', () => {
    useFetchUserTriggers.mockReturnValue(loading);
    renderReports();
    expect(screen.getByRole('status')).toHaveTextContent('Loading scheduled reports');
    expect(screen.queryByText('Summary Statistics')).not.toBeInTheDocument();
  });

  it('shows both card headers while loading, since they are static text', () => {
    useFetchUserTriggers.mockReturnValue(loading);
    renderReports();
    expect(screen.getByText('Currently Scheduled Reports')).toBeInTheDocument();
    expect(screen.getByText('Types of Reports')).toBeInTheDocument();
    expect(screen.queryByText(/^No results found/)).not.toBeInTheDocument();
  });

  it('waits for the report types as well', () => {
    useFetchJobTypes.mockReturnValue(loading);
    renderReports();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('Summary Statistics')).not.toBeInTheDocument();
    expect(screen.queryByText(/^No results found/)).not.toBeInTheDocument();
  });

  it('shows both cards once everything has arrived', () => {
    renderReports();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Currently Scheduled Reports')).toBeInTheDocument();
    expect(screen.getByText('Types of Reports')).toBeInTheDocument();
    expect(screen.getByText('Summary Statistics')).toBeInTheDocument();
  });
});

describe('saving a report from the scheduled reports page', () => {
  let putJob;
  const saveButton = () => document.getElementById('action-bar-save');

  const openEditableJob = async () => {
    renderReports();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Report Inheritance Error Report' }));
    await act(async () => {});
  };

  beforeEach(() => {
    putJob = mockMutation();
    mockEnqueueSnackbar.mockClear();
    [useDeleteTrigger, usePostTrigger, usePutTrigger].forEach((hook) => hook.mockReturnValue({ mutate: jest.fn() }));
    usePutJob.mockImplementation(putJob.useMutation);
    useFetchAcbs.mockReturnValue(loaded({ acbs: [] }));
    useFetchJobTypes.mockReturnValue(loaded([editableJobType]));
    useFetchUserTriggers.mockReturnValue(loaded([]));
  });

  it('sends the report once when Save is clicked twice', async () => {
    await openEditableJob();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(putJob.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));
    expect(putJob.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('keeps the form open and enables Save again when the save fails', async () => {
    await openEditableJob();
    fireEvent.click(saveButton());
    await waitFor(() => expect(putJob.mutate).toHaveBeenCalledTimes(1));

    putJob.fail({ response: { data: { error: 'Save failed' } } });

    expect(saveButton()).toBeEnabled();
    expect(mockEnqueueSnackbar).toHaveBeenCalledWith('Save failed', { variant: 'error' });
  });

  it('closes the form when the save succeeds', async () => {
    await openEditableJob();
    fireEvent.click(saveButton());
    await waitFor(() => expect(putJob.mutate).toHaveBeenCalledTimes(1));

    putJob.succeed();

    expect(saveButton()).not.toBeInTheDocument();
    expect(mockEnqueueSnackbar).toHaveBeenCalledWith('Report updated', { variant: 'success' });
  });
});

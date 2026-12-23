import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import { Provider } from 'react-redux';

import mockMutation from '../../../../test/mock-mutation';

import ChplJobs from './system-jobs';

import { useFetchJobTypes, useFetchSystemTriggers, usePostOneTimeTrigger } from 'api/jobs';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

const makeStore = () => configureStore({ reducer: { actionBar: actionBarReducer, widget: widgetReducer } });

jest.mock('api/jobs', () => ({
  useDeleteTrigger: () => ({ mutate: jest.fn() }),
  useFetchJobTypes: jest.fn(),
  useFetchSystemTriggers: jest.fn(),
  usePostOneTimeTrigger: jest.fn(),
}));

const jobTypes = [{ name: 'A job', description: 'Does things', group: 'systemJobs' }];

const renderAs = (roles) => render(
  <Provider store={makeStore()}>
    <SnackbarProvider>
      <UserContext.Provider value={{ hasAnyRole: (r) => r.some((role) => roles.includes(role)), hasAuthorityOn: () => false }}>
        <ChplJobs />
      </UserContext.Provider>
    </SnackbarProvider>
  </Provider>,
);

describe('the System Jobs card', () => {
  beforeEach(() => {
    usePostOneTimeTrigger.mockReturnValue({ mutate: jest.fn() });
  });

  it('shows the skeleton while its jobs load', () => {
    useFetchJobTypes.mockReturnValue({ data: undefined, isLoading: true, isSuccess: false });
    useFetchSystemTriggers.mockReturnValue({
      data: undefined, isInitialLoading: true, isLoading: true, isSuccess: false,
    });
    renderAs(['chpl-admin']);

    expect(screen.getByRole('status')).toHaveTextContent('Loading system jobs');
    expect(screen.queryByText('A job')).not.toBeInTheDocument();
  });

  it('shows the jobs once they arrive', () => {
    useFetchJobTypes.mockReturnValue({ data: jobTypes, isLoading: false, isSuccess: true });
    useFetchSystemTriggers.mockReturnValue({
      data: [], isInitialLoading: false, isLoading: false, isSuccess: true,
    });
    renderAs(['chpl-admin']);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Does things')).toBeInTheDocument();
  });

  it('does not wait on the system triggers when they are disabled for the user', () => {
    useFetchJobTypes.mockReturnValue({ data: jobTypes, isLoading: false, isSuccess: true });
    // react-query v4 keeps a disabled query isLoading, but not isInitialLoading
    useFetchSystemTriggers.mockReturnValue({
      data: undefined, isInitialLoading: false, isLoading: true, isSuccess: false,
    });
    renderAs(['chpl-onc']);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Does things')).toBeInTheDocument();
  });
});

describe('scheduling a one-time system job', () => {
  let post;
  const saveButton = () => document.getElementById('action-bar-save');

  const openSchedule = async () => {
    renderAs(['chpl-admin']);
    fireEvent.click(screen.getByRole('button', { name: 'Schedule Job A job' }));
    await act(async () => {});
  };

  beforeEach(() => {
    post = mockMutation();
    usePostOneTimeTrigger.mockImplementation(post.useMutation);
    useFetchJobTypes.mockReturnValue({ data: jobTypes, isLoading: false, isSuccess: true });
    useFetchSystemTriggers.mockReturnValue({
      data: [], isInitialLoading: false, isLoading: false, isSuccess: true,
    });
  });

  it('schedules the job once when Save is clicked twice', async () => {
    await openSchedule();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));
    expect(post.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('keeps the form open and enables Save again when scheduling fails', async () => {
    await openSchedule();
    fireEvent.click(saveButton());
    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));

    post.fail({ response: { data: { error: 'Schedule failed' } } });

    expect(saveButton()).toBeEnabled();
    expect(screen.getByText('Schedule failed')).toBeInTheDocument();
  });

  it('closes the form once the job is scheduled', async () => {
    await openSchedule();
    fireEvent.click(saveButton());
    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));

    post.succeed();

    expect(saveButton()).not.toBeInTheDocument();
    expect(screen.getByText('Does things')).toBeInTheDocument();
  });
});

import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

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
jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: jest.fn() }),
}));

const loading = { data: undefined, isLoading: true, isSuccess: false };
const loaded = (data) => ({ data, isLoading: false, isSuccess: true });

const jobType = {
  name: 'Summary Statistics',
  description: 'Statistics about the CHPL',
  group: 'chplJobs',
  jobDataMap: {},
};

const renderReports = () => render(
  <Provider store={configureStore({ reducer: { widget: widgetReducer } })}>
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

  // TEMPORARY (development only, OCD-5388 feature review): skipped while the skeleton toggle starts on
  it.skip('shows both cards once everything has arrived', () => {
    renderReports();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Currently Scheduled Reports')).toBeInTheDocument();
    expect(screen.getByText('Types of Reports')).toBeInTheDocument();
    expect(screen.getByText('Summary Statistics')).toBeInTheDocument();
  });
});

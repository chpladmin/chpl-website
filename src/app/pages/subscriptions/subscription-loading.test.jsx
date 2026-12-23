import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplConfirmSubscription from './confirm-subscription';
import ChplManageSubscription from './manage-subscription';
import ChplUnsubscribeAll from './unsubscribe-all';

import {
  useDeleteObjectSubscription,
  useDeleteSubscriber,
  useDeleteSubscription,
  useFetchRoles,
  useFetchSubscriber,
  useFetchSubscriptions,
  usePutSubscriber,
} from 'api/subscriptions';

jest.mock('api/subscriptions', () => ({
  useDeleteObjectSubscription: jest.fn(),
  useDeleteSubscriber: jest.fn(),
  useDeleteSubscription: jest.fn(),
  useFetchRoles: jest.fn(),
  useFetchSubscriber: jest.fn(),
  useFetchSubscriptions: jest.fn(),
  usePutSubscriber: jest.fn(),
}));

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: jest.fn() }),
}));

// react-query v4: a query that has not fetched yet is isLoading, and stays so
// while it is disabled; isInitialLoading is only true while it is fetching
const query = (state) => ({
  data: undefined,
  isInitialLoading: false,
  isLoading: false,
  isSuccess: false,
  ...state,
});

const intro = /^To complete the subscription process/;
const roleLabel = /I'm interested because I'm a\.\.\./;

const subscriber = { id: 'hash', email: 'user@example.com', role: { name: 'Developer' } };

describe('managing subscriptions', () => {
  beforeEach(() => {
    useDeleteSubscription.mockReturnValue({ mutate: jest.fn() });
    useDeleteObjectSubscription.mockReturnValue({ mutate: jest.fn() });
  });

  it('shows the skeleton, not "no current subscriptions", while they load', () => {
    useFetchSubscriber.mockReturnValue(query({ isInitialLoading: true, isLoading: true }));
    useFetchSubscriptions.mockReturnValue(query({ isInitialLoading: true, isLoading: true }));
    const { container } = render(<ChplManageSubscription hash="hash" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading your subscriptions');
    expect(screen.queryByText('You have no current subscriptions')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'My Subscriptions' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Welcome to your subscription page!' })).toBeInTheDocument();
    expect(screen.getByText('Here, you can easily view and manage your subscriptions.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Total Subscriptions' })).toBeInTheDocument();
    expect(container.querySelectorAll('a, button, input, [tabindex]')).toHaveLength(0);
  });

  it('does not wait forever on queries that are disabled', () => {
    useFetchSubscriber.mockReturnValue(query({ isLoading: true }));
    useFetchSubscriptions.mockReturnValue(query({ isLoading: true }));
    render(<ChplManageSubscription hash="hash" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('My Subscriptions')).toBeInTheDocument();
  });

  it('shows the page once the subscriptions arrive', () => {
    useFetchSubscriber.mockReturnValue(query({ data: subscriber, isSuccess: true }));
    useFetchSubscriptions.mockReturnValue(query({ data: [], isSuccess: true }));
    render(<ChplManageSubscription hash="hash" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('You have no current subscriptions')).toBeInTheDocument();
  });
});

describe('unsubscribing from everything', () => {
  it('shows the skeleton rather than a blank page until the request answers', () => {
    useDeleteSubscriber.mockReturnValue({ mutate: jest.fn() });
    render(<ChplUnsubscribeAll hash="hash" />);
    expect(screen.getByRole('status')).toHaveTextContent('Unsubscribing');
    expect(screen.getByRole('heading', { name: 'Unsubscribe' })).toBeInTheDocument();
  });

  it('shows the result once the request answers', () => {
    useDeleteSubscriber.mockReturnValue({ mutate: (_payload, { onSuccess }) => onSuccess() });
    render(<ChplUnsubscribeAll hash="hash" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('You have been unsubscribed from all CHPL notifications')).toBeInTheDocument();
  });
});

describe('confirming a subscription', () => {
  beforeEach(() => {
    usePutSubscriber.mockReturnValue({ mutate: jest.fn() });
  });

  it('shows the real header, intro, role field and a disabled Confirm button while the roles load', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    useFetchRoles.mockReturnValue(query({ isLoading: true }));
    render(<ChplConfirmSubscription hash="hash" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading subscription options');
    expect(screen.getByRole('heading', { name: 'Confirm Your Subscription' })).toBeInTheDocument();
    expect(screen.getByText(intro)).toBeInTheDocument();
    expect(screen.getByLabelText(roleLabel)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('shows the page, without the loading status, once the roles arrive', () => {
    useFetchRoles.mockReturnValue(query({ data: [{ id: 1, name: 'Developer', sortOrder: 1 }], isSuccess: true }));
    render(<ChplConfirmSubscription hash="hash" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Confirm Your Subscription' })).toBeInTheDocument();
    expect(screen.getByText(intro)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  });
});

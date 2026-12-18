import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import ChplSubscriptionsView from './subscriptions-view';

import { useFetchAllSubscriptions } from 'api/subscriptions';
import { useFilterContext } from 'components/filter';
import pageStateReducer from 'components/page-state/pageState.slice';
import widgetReducer from 'components/action-widget/widget.slice';

jest.mock('notistack', () => ({ useSnackbar: () => ({ enqueueSnackbar: jest.fn() }) }));
jest.mock('api/subscriptions', () => ({
  useFetchAllSubscriptions: jest.fn(),
  usePostGetDeliveredNotifications: () => ({ mutate: jest.fn() }),
}));
// Stand-ins for real components, which declare their own prop types
/* eslint-disable react/prop-types */
jest.mock('components/filter', () => ({
  ChplFilterLayout: ({ children }) => <div>{children}</div>,
  ChplFilterSearchBar: () => null,
  useFilterContext: jest.fn(),
}));
jest.mock('components/util', () => ({
  ChplLink: ({ text }) => <span>{text}</span>,
  ChplLoadingCards: () => null,
  ChplPagination: ({ setPage }) => (
    <button type="button" onClick={() => setPage(1)}>next page</button>
  ),
  ChplResultsUpdating: ({ children }) => <div>{children}</div>,
  ChplSearchResultCard: ({ cardTitleValue }) => <div>{cardTitleValue}</div>,
  ChplSearchResultControls: ({ children, recordCount }) => (
    <div>
      <span>{`${recordCount} results`}</span>
      {children}
    </div>
  ),
  ChplSkeletonGate: ({ children, isLoading, skeleton }) => {
    if (isLoading) { return skeleton; }
    return typeof children === 'function' ? children() : children;
  },
  ChplSortControls: () => <span>sort controls</span>,
  useResultsUpdating: () => false,
}));
/* eslint-enable react/prop-types */

const subscription = {
  subscriberId: 1,
  subscribedObjectId: 2,
  subscribedObjectName: 'A listing',
  subscriberEmail: 'a@b.c',
  subscriberRole: 'Consumer',
  creationDate: '2024-01-01',
  subscriptionSubjects: ['Certification'],
};

const analytics = { category: 'test' };

const renderView = (query, results = [subscription]) => {
  useFilterContext.mockReturnValue({ queryString: () => query });
  useFetchAllSubscriptions.mockReturnValue({
    data: { results, recordCount: results.length },
    isError: false,
    isFetching: false,
    isLoading: false,
    isPreviousData: false,
  });
  return (
    <Provider store={configureStore({ reducer: { pageState: pageStateReducer, widget: widgetReducer } })}>
      <ChplSubscriptionsView analytics={analytics} />
    </Provider>
  );
};

const lastPageNumber = () => useFetchAllSubscriptions.mock.calls.at(-1)[0].pageNumber;

describe('the subscriptions list paging', () => {
  it('keeps the page it was left on when it is shown again', () => {
    render(renderView('a'));
    fireEvent.click(screen.getByText('next page'));

    expect(lastPageNumber()).toBe(1);
  });

  it('starts again from the first page when the search changes', () => {
    const { rerender } = render(renderView('a'));
    fireEvent.click(screen.getByText('next page'));
    expect(lastPageNumber()).toBe(1);

    rerender(renderView('b'));

    expect(lastPageNumber()).toBe(0);
  });
});

describe('the subscriptions list with no results', () => {
  it('keeps the Get Delivered Notifications button and hides the sort controls', () => {
    render(renderView('zzz', []));

    expect(screen.getByText('0 results')).toBeInTheDocument();
    expect(screen.getByText('Get Delivered Notifications')).toBeInTheDocument();
    expect(screen.queryByText('sort controls')).toBeNull();
  });

  it('shows the sort controls when there are results', () => {
    render(renderView('a'));

    expect(screen.getByText('sort controls')).toBeInTheDocument();
  });
});

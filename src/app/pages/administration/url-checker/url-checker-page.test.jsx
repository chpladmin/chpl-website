import React from 'react';
import { act, render, screen } from '@testing-library/react';

import ChplUrlCheckerPage from './url-checker-page';

import { UserContext } from 'shared/contexts';

let dispatch;

jest.mock('components/url-checker/url-checker', () => ({
  __esModule: true,
  default: (props) => {
    ({ dispatch } = props);
    return null;
  },
}));

const renderAs = (roles) => render(
  <UserContext.Provider value={{ hasAnyRole: (r) => r.some((role) => roles.includes(role)) }}>
    <ChplUrlCheckerPage />
  </UserContext.Provider>,
);

const response = {
  passed: true,
  url: 'https://example.com',
  httpResponseAssertion: { actualValue: 200, passed: true },
  responseTimeAssertion: { actualValue: 120, passed: true },
  bodyNotEmptyAssertion: { actualValue: 'Some content', passed: true },
};

describe('the URL Checker page', () => {
  it('shows no results before a check', () => {
    renderAs(['chpl-onc']);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Results' })).not.toBeInTheDocument();
  });

  it('shows the real headings and labels while checking, with Assertions for ROLE_ADMIN and ROLE_ONC', () => {
    renderAs(['chpl-onc']);
    act(() => dispatch({ action: 'loading' }));
    expect(screen.getByRole('status')).toHaveTextContent('Checking URL');
    expect(screen.getByRole('heading', { name: 'Results' })).toBeInTheDocument();
    expect(screen.getByText('Status:')).toBeInTheDocument();
    expect(screen.getByText('URL:')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Assertions' })).toBeInTheDocument();
    expect(screen.getByText('HTTP Status Code:')).toBeInTheDocument();
    expect(screen.getByText('Response Time (in milliseconds):')).toBeInTheDocument();
    expect(screen.getByText('Body Content:')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Reference for HTTP Status Codes/ })).toBeInTheDocument();
  });

  it('leaves Assertions out of the skeleton for ROLE_ACB', () => {
    renderAs(['chpl-onc-acb']);
    act(() => dispatch({ action: 'loading' }));
    expect(screen.getByRole('heading', { name: 'Results' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Assertions' })).not.toBeInTheDocument();
  });

  it('replaces the skeleton with the results once the check answers', () => {
    renderAs(['chpl-onc']);
    act(() => dispatch({ action: 'loading' }));
    act(() => dispatch({ action: 'complete', payload: response }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Passed')).toBeInTheDocument();
    expect(screen.getByText('https://example.com')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
  });
});

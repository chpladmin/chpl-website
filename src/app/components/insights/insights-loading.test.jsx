import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplInsightsView, { ChplInsightsViewLoading } from './insights-view';

import { useFetchInsights } from 'api/developer';
import { UserContext } from 'shared/contexts';

jest.mock('api/developer', () => ({
  useFetchInsights: jest.fn(),
}));

const developer = { id: 1, name: 'Developer' };
const memberDeveloper = { hasAnyRole: (roles) => roles.includes('chpl-developer'), hasAuthorityOn: () => true };

describe('the Access Insights skeleton', () => {
  it('announces only its label, and shows the real title, intro and column headers', () => {
    render(<ChplInsightsViewLoading />);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading Access Insights');
    expect(screen.getByText('Access Insights')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Insights Guide/ })).toBeInTheDocument();
    expect(screen.getByText('Insights Period')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('announces nothing inside a page skeleton', () => {
    render(<ChplInsightsViewLoading announce={false} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders its links as text inside a skeleton that hides its content', () => {
    const { container } = render(<ChplInsightsViewLoading announce={false} canSubmit linksAsText />);

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.getByText(/Insights Guide/)).toBeInTheDocument();
    expect(screen.getByText(/The Insights Reporting System/)).toBeInTheDocument();
  });

  it('shows the submit line only when asked', () => {
    const { unmount } = render(<ChplInsightsViewLoading />);
    expect(screen.queryByText(/Submit Insights at/)).not.toBeInTheDocument();
    unmount();

    render(<ChplInsightsViewLoading canSubmit />);
    expect(screen.getByText(/Submit Insights at/)).toBeInTheDocument();
  });

  it('is what the panel shows while it loads, with the submit line for a member developer', () => {
    useFetchInsights.mockReturnValue({ data: undefined, isError: false, isLoading: true });
    render(
      <UserContext.Provider value={memberDeveloper}>
        <ChplInsightsView developer={developer} />
      </UserContext.Provider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading Access Insights');
    expect(screen.getByText(/Submit Insights at/)).toBeInTheDocument();
  });

  it('shows the loaded panel, with the same intro, once the insights arrive', () => {
    useFetchInsights.mockReturnValue({ data: [{ year: 2025, status: 'Submitted' }], isError: false, isLoading: false });
    render(
      <UserContext.Provider value={memberDeveloper}>
        <ChplInsightsView developer={developer} />
      </UserContext.Provider>,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Insights Guide/ })).toBeInTheDocument();
    expect(screen.getByText('Submitted')).toBeInTheDocument();
    expect(screen.getByText(/Submit Insights at/)).toBeInTheDocument();
  });
});

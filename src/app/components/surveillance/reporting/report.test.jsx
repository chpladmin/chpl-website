import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplReport, { ChplReportLoading } from './report';

import { useFetchAnnual, useFetchQuarterly, useFetchQuarters } from 'api/surveillance';

jest.mock('api/surveillance', () => ({
  useFetchAnnual: jest.fn(),
  useFetchQuarterly: jest.fn(),
  useFetchQuarters: jest.fn(),
}));
jest.mock('./annual', () => (function ChplAnnual() {
  const mockReact = jest.requireActual('react');
  return mockReact.createElement('div', { 'data-testid': 'annual' });
}));
jest.mock('./quarter', () => (function ChplQuarter({ quarter }) {
  const mockReact = jest.requireActual('react');
  return mockReact.createElement('div', { 'data-testid': 'quarter' }, quarter.name);
}));

const acb = { id: 1, name: 'ICSA Labs' };
const quarters = [{ id: 1, name: 'Q1' }, { id: 2, name: 'Q2' }, { id: 3, name: 'Q3' }, { id: 4, name: 'Q4' }];
const loaded = (data) => ({ data, isLoading: false, isSuccess: true });
const loading = { data: undefined, isLoading: true, isSuccess: false };

const renderReport = () => render(<ChplReport acb={acb} dispatch={() => {}} />);

describe('the surveillance report for an ONC-ACB', () => {
  beforeEach(() => {
    useFetchAnnual.mockReturnValue(loaded([{ acb, year: 2026 }]));
    useFetchQuarters.mockReturnValue(loaded(quarters));
    useFetchQuarterly.mockReturnValue(loaded([{ acb, year: 2026, quarter: 'Q1' }]));
  });

  it('shows the skeleton, and none of the report cards, while any part of it loads', () => {
    useFetchQuarterly.mockReturnValue(loading);
    renderReport();

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading surveillance reports$/);
    expect(screen.queryAllByTestId('quarter')).toHaveLength(0);
    expect(screen.queryByTestId('annual')).not.toBeInTheDocument();
  });

  it('shows the real ONC-ACB, year, quarter titles and Annual Summary in the skeleton', () => {
    const year = new Date().getFullYear();
    useFetchQuarterly.mockReturnValue(loading);
    renderReport();

    expect(screen.getByText('ICSA Labs')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Active Year/ })).toHaveAttribute('aria-disabled', 'true');
    ['Q1', 'Q2', 'Q3', 'Q4'].forEach((quarter) => expect(screen.getByText(`${quarter} ${year}`)).toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Annual Summary' })).toBeInTheDocument();
  });

  it('has a shape for the ONC-ACB name when the page skeleton stands in before one is chosen', () => {
    const { container } = render(<ChplReportLoading />);

    expect(container.querySelector('.MuiCardHeader-title .MuiSkeleton-root')).not.toBeNull();
  });

  it('shows the year, each quarter and the annual report once it has loaded', () => {
    renderReport();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('ICSA Labs')).toBeInTheDocument();
    expect(screen.getAllByTestId('quarter').map((q) => q.textContent)).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);
    expect(screen.getByTestId('annual')).toBeInTheDocument();
  });

  // A year with no reports yet still needs the cards, to start them from
  it('still shows the cards when no reports have been started', () => {
    useFetchAnnual.mockReturnValue(loaded([]));
    useFetchQuarterly.mockReturnValue(loaded([]));
    renderReport();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('quarter')).toHaveLength(4);
    expect(screen.getByTestId('annual')).toBeInTheDocument();
  });
});

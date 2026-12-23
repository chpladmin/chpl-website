import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplCodeSetIndicator from './code-set-indicator';

import { useFetchCodeSets } from 'api/standards';
import { CriterionContext, ListingContext, UserContext } from 'shared/contexts';

jest.mock('api/standards', () => ({
  useFetchCodeSets: jest.fn(),
}));

const criterion = {
  criterion: { id: 1, status: 'ACTIVE' },
  codeSets: [{ id: 10, codeSet: { id: 100, name: 'Code Set A' } }],
};

const listing = { certificationDay: '2024-01-01' };

const renderAs = (roles, item = criterion) => render(
  <UserContext.Provider value={{ hasAnyRole: (r) => r.some((role) => roles.includes(role)) }}>
    <ListingContext.Provider value={{ listing }}>
      <CriterionContext.Provider value={{ criterion: item }}>
        <ChplCodeSetIndicator criterion={item} />
      </CriterionContext.Provider>
    </ListingContext.Provider>
  </UserContext.Provider>,
);

describe('the code set indicator', () => {
  it('shows ONC staff the criterion\'s code sets while the code sets load', () => {
    useFetchCodeSets.mockReturnValue({ data: undefined, isError: false, isLoading: true });
    renderAs(['chpl-onc']);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Code Set A')).toBeInTheDocument();
  });

  it('shows ONC-ACB staff "None" for a criterion with no code sets, without waiting', () => {
    useFetchCodeSets.mockReturnValue({ data: undefined, isError: false, isLoading: true });
    renderAs(['chpl-onc-acb'], { ...criterion, codeSets: [] });
    expect(screen.getByText('None')).toBeInTheDocument();
  });

  it('shows everyone else the skeleton while the code sets load', () => {
    useFetchCodeSets.mockReturnValue({ data: undefined, isError: false, isLoading: true });
    renderAs([]);
    expect(screen.getByRole('status')).toHaveTextContent('Loading code sets');
    expect(screen.queryByText('Current')).not.toBeInTheDocument();
  });

  it('shows everyone else whether the criterion is current once the code sets arrive', () => {
    useFetchCodeSets.mockReturnValue({
      data: [{ id: 100, criteria: [{ id: 1 }], requiredDay: '2023-01-01' }],
      isError: false,
      isLoading: false,
    });
    renderAs([]);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
  });

  it('tells everyone else the status is not available, rather than loading forever, when the code sets fail to load', () => {
    useFetchCodeSets.mockReturnValue({ data: undefined, isError: true, isLoading: false });
    renderAs([]);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Not currently available')).toBeInTheDocument();
    expect(screen.queryByText('Current')).not.toBeInTheDocument();
    expect(screen.queryByText('Update Required')).not.toBeInTheDocument();
  });
});

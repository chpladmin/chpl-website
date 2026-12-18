import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplJoinDevelopers from './developer-join';

import { useFetchDevelopers } from 'api/developer';
import { DeveloperContext } from 'shared/contexts';

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: () => {} }),
}));
jest.mock('api/developer', () => ({
  useFetchDevelopers: jest.fn(),
  usePutJoinDevelopers: () => ({ mutate: () => {} }),
}));
jest.mock('components/action-bar', () => ({
  ChplActionBar: () => null,
  ChplActionBarLoading: () => null,
  useActionBar: () => {},
}));

const developer = {
  id: 1,
  name: 'Retained Developer',
  developerCode: '0001',
  statuses: [],
};

const renderPage = () => render(
  <DeveloperContext.Provider value={{ developer }}>
    <ChplJoinDevelopers dispatch={() => {}} />
  </DeveloperContext.Provider>,
);

describe('joining developers', () => {
  it('announces only that the developers are loading', () => {
    useFetchDevelopers.mockReturnValue({ data: undefined, isLoading: true });
    renderPage();

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading developers');
  });

  it('shows the real titles, a disabled selector, the table headers and the whole instructions card while the developers load', () => {
    useFetchDevelopers.mockReturnValue({ data: undefined, isLoading: true });
    renderPage();

    expect(screen.getByText('Select Developers joining Retained Developer', { selector: '.MuiCardHeader-title' })).toBeInTheDocument();
    expect(screen.getByLabelText('Select Developers joining Retained Developer')).toBeDisabled();
    ['Code', 'Name', 'Status'].forEach((header) => expect(screen.getByText(header)).toBeInTheDocument());
    expect(screen.getByText('Developers joining Retained Developer')).toBeInTheDocument();
    expect(screen.getByText('Instructions')).toBeInTheDocument();
    expect(screen.getByText(/this action cannot be undone/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add/ })).not.toBeInTheDocument();
  });

  it('shows a shape in place of the name if the retained developer is missing', () => {
    useFetchDevelopers.mockReturnValue({ data: undefined, isLoading: true });
    render(
      <DeveloperContext.Provider value={{ developer: undefined }}>
        <ChplJoinDevelopers dispatch={() => {}} />
      </DeveloperContext.Provider>,
    );

    expect(screen.getByText('Instructions')).toBeInTheDocument();
    expect(screen.queryByText(/Retained Developer/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Select Developers joining')).toBeDisabled();
  });

  it('shows the selector, without the retained developer, once they have loaded', () => {
    useFetchDevelopers.mockReturnValue({
      data: [developer, {
        id: 2,
        name: 'Other Developer',
        developerCode: '0002',
        statuses: [],
      }],
      isLoading: false,
    });
    renderPage();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Instructions')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Other Developer' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'Retained Developer' })).not.toBeInTheDocument();
  });
});

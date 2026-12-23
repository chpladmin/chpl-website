import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplSbulsView, { ChplSbulsViewLoading } from './sbuls-view';

import { useFetchSbuls } from 'api/developer';
import { FlagContext, UserContext } from 'shared/contexts';

jest.mock('api/developer', () => ({
  useFetchSbuls: jest.fn(),
}));

const developer = { id: 1, name: 'Developer' };

describe('the Service Base URL List skeleton', () => {
  it('announces only its label, and shows the real title, intro and column header', () => {
    render(<ChplSbulsViewLoading />);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading Service Base URL List');
    expect(screen.getByText('Service Base URL List')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /API Maintenance of Certification/ })).toBeInTheDocument();
    expect(screen.getByText('URL')).toBeInTheDocument();
  });

  it('announces nothing inside a page skeleton', () => {
    render(<ChplSbulsViewLoading announce={false} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('renders its links as text inside a skeleton that hides its content', () => {
    const { container } = render(<ChplSbulsViewLoading announce={false} linksAsText />);

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.getByText(/API Maintenance of Certification/)).toBeInTheDocument();
  });

  it('shows the submit button, disabled, only when asked', () => {
    const { unmount } = render(<ChplSbulsViewLoading />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    unmount();

    render(<ChplSbulsViewLoading canSubmit />);
    expect(screen.getByRole('button', { name: 'Submit Service Base URL List change' })).toBeDisabled();
  });

  it('is what the panel shows while it loads, with the submit button for a member developer', () => {
    useFetchSbuls.mockReturnValue({ data: undefined, isError: false, isLoading: true });
    render(
      <UserContext.Provider value={{ hasAnyRole: (roles) => roles.includes('chpl-developer'), hasAuthorityOn: () => true }}>
        <FlagContext.Provider value={{ sbulChangeRequestIsOn: true }}>
          <ChplSbulsView developer={developer} dispatch={() => {}} />
        </FlagContext.Provider>
      </UserContext.Provider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Loading Service Base URL List');
    expect(screen.getByRole('button', { name: 'Submit Service Base URL List change' })).toBeDisabled();
  });

  it('shows the loaded panel, with the same intro and an enabled submit button, once the list arrives', () => {
    useFetchSbuls.mockReturnValue({ data: [{ url: 'https://example.com/fhir' }], isError: false, isLoading: false });
    render(
      <UserContext.Provider value={{ hasAnyRole: (roles) => roles.includes('chpl-developer'), hasAuthorityOn: () => true }}>
        <FlagContext.Provider value={{ sbulChangeRequestIsOn: true }}>
          <ChplSbulsView developer={developer} dispatch={() => {}} />
        </FlagContext.Provider>
      </UserContext.Provider>,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /API Maintenance of Certification/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit Service Base URL List change' })).toBeEnabled();
  });

  it('shows the real panel with an error line, not the skeleton, when the list fails to load', () => {
    useFetchSbuls.mockReturnValue({ data: undefined, isError: true, isLoading: false });
    render(
      <UserContext.Provider value={{ hasAnyRole: (roles) => roles.includes('chpl-developer'), hasAuthorityOn: () => true }}>
        <FlagContext.Provider value={{ sbulChangeRequestIsOn: true }}>
          <ChplSbulsView developer={developer} dispatch={() => {}} />
        </FlagContext.Provider>
      </UserContext.Provider>,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Service Base URL List information is not currently available, please check back later')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit Service Base URL List change' })).toBeEnabled();
  });
});

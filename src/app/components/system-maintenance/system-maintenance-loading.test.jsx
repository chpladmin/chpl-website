import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import { SnackbarProvider } from 'notistack';
import { Provider } from 'react-redux';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';

import ChplAnnouncements from './announcement/announcements';
import ChplApiKeys from './api-key/api-keys';
import ChplCqms from './cqm/cqms';
import ChplStandards from './standard/standards';
import ChplSystemMaintenanceLoading from './system-maintenance-loading';

import { useFetchAnnouncements } from 'api/announcements';
import { useFetchApiKeys } from 'api/api-keys';
import {
  useFetchCqms,
  useFetchCriteriaForStandards,
  useFetchRules,
  useFetchStandards,
} from 'api/standards';
import widgetReducer from 'components/action-widget/widget.slice';
import pageStateReducer from 'components/page-state/pageState.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/activity', () => ({
  useFetchAnnouncementsActivity: () => ({ data: undefined, isLoading: true, isSuccess: false }),
  useFetchApiKeyActivity: () => ({ data: undefined, isLoading: true, isSuccess: false }),
  useFetchStandardsActivity: () => ({ data: undefined, isLoading: true, isSuccess: false }),
}));
jest.mock('api/announcements', () => ({
  useDeleteAnnouncement: () => ({ mutate: jest.fn() }),
  useFetchAnnouncements: jest.fn(),
  usePostAnnouncement: () => ({ mutate: jest.fn() }),
  usePutAnnouncement: () => ({ mutate: jest.fn() }),
}));
jest.mock('api/api-keys', () => ({
  useDeleteKey: () => ({ mutate: jest.fn() }),
  useFetchApiKeys: jest.fn(),
}));
jest.mock('api/standards', () => ({
  useDeleteStandard: () => ({ isLoading: false, mutate: jest.fn() }),
  useFetchCqms: jest.fn(),
  useFetchCriteriaForStandards: jest.fn(),
  useFetchRules: jest.fn(),
  useFetchStandards: jest.fn(),
  usePostStandard: () => ({ isLoading: false, mutate: jest.fn() }),
  usePutStandard: () => ({ isLoading: false, mutate: jest.fn() }),
}));

const loading = { data: undefined, isLoading: true, isSuccess: false };
const loaded = (data) => ({ data, isLoading: false, isSuccess: true });

const makeStore = () => configureStore({ reducer: { pageState: pageStateReducer, widget: widgetReducer } });

const renderAs = (ui, roles = []) => render(
  <Provider store={makeStore()}>
    <SnackbarProvider>
      <UserContext.Provider value={{ hasAnyRole: (r) => r.some((role) => roles.includes(role)), hasAuthorityOn: () => false }}>
        { ui }
      </UserContext.Provider>
    </SnackbarProvider>
  </Provider>,
);

// The rectangular shapes stand for the search bar, controls and buttons
const rectangles = (container) => container.querySelectorAll('.MuiSkeleton-rectangular').length;

const Skeleton = (props) => <ChplSystemMaintenanceLoading icon={SpeedOutlinedIcon} title="CQMs" {...props} />; // eslint-disable-line react/jsx-props-no-spreading

describe('the System Maintenance skeleton', () => {
  it('announces only its label, and hides its shapes', () => {
    const { container } = renderAs(<Skeleton label="Loading things" />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading things$/);
    container.querySelectorAll('.MuiSkeleton-root').forEach((shape) => {
      expect(shape.closest('[aria-hidden="true"]')).not.toBeNull();
    });
  });

  it('shows the real card and its title, with the shapes inside', () => {
    const { container } = renderAs(<Skeleton />);

    expect(container.querySelector('.MuiCardHeader-root')).toHaveTextContent('CQMs');
    expect(container.querySelectorAll('.MuiCardContent-root .MuiSkeleton-root').length).toBeGreaterThan(0);
  });

  it('draws the Add and Edit buttons only for the users who see them', () => {
    const cards = 3;
    const { container: admin } = renderAs(<Skeleton editable cards={cards} />, ['chpl-admin']);
    const { container: acb } = renderAs(<Skeleton editable cards={cards} />, ['chpl-onc-acb']);

    // one Add control, and one Edit button per card
    expect(rectangles(admin) - rectangles(acb)).toBe(1 + cards);
  });

  it('draws a search bar, and the real filters toggle with a shape for its count, for a card with filters', () => {
    const { container: plain } = renderAs(<Skeleton />);
    const { container: filtered } = renderAs(<Skeleton filter />);

    // jsdom has no media queries, so the sidebar takes its mobile form
    expect(rectangles(filtered) - rectangles(plain)).toBe(1);
    expect(screen.getByText('Filters Applied')).toBeInTheDocument();
    // one status for each of the two skeletons; the sidebar adds none of its own
    expect(screen.getAllByRole('status')).toHaveLength(2);
  });
});

describe('a System Maintenance list', () => {
  it('shows the skeleton while it loads, and its content once it arrives', () => {
    useFetchCqms.mockReturnValue(loading);
    const { rerender } = renderAs(<ChplCqms />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading CQMs');
    expect(screen.getByText('CQMs')).toBeInTheDocument();
    expect(screen.queryByText('A measure')).not.toBeInTheDocument();

    useFetchCqms.mockReturnValue(loaded([{
      id: 1, cmsId: 'CMS2', title: 'A measure', description: 'About it', versions: ['v1'],
    }]));
    rerender(
      <Provider store={makeStore()}>
        <SnackbarProvider>
          <ChplCqms />
        </SnackbarProvider>
      </Provider>,
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('A measure')).toBeInTheDocument();
  });
});

describe('the API Keys list', () => {
  it('shows the skeleton while it loads', () => {
    useFetchApiKeys.mockReturnValue(loading);
    renderAs(<ChplApiKeys />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading API keys');
  });

  it('shows the empty list, rather than loading forever, when there are no keys', () => {
    useFetchApiKeys.mockReturnValue(loaded([]));
    renderAs(<ChplApiKeys />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });
});

describe('the Announcements list', () => {
  it('shows the skeleton while it loads, not "No results found"', () => {
    useFetchAnnouncements.mockReturnValue(loading);
    renderAs(<ChplAnnouncements />, ['chpl-admin']);

    expect(screen.getByRole('status')).toHaveTextContent('Loading announcements');
    expect(screen.queryByText('No results found')).not.toBeInTheDocument();
  });

  it('still says "No results found" once it has loaded with none', () => {
    useFetchAnnouncements.mockReturnValue(loaded([]));
    renderAs(<ChplAnnouncements />, ['chpl-admin']);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });
});

describe('the Standards list', () => {
  const standard = {
    id: 1, value: 'A standard', regulatoryTextCitation: '170.315', criteria: [], retired: false,
  };

  beforeEach(() => {
    useFetchRules.mockReturnValue(loaded([]));
    useFetchStandards.mockReturnValue(loaded([standard]));
  });

  it('keeps the skeleton, with no real search bar, until the filter options arrive', () => {
    useFetchCriteriaForStandards.mockReturnValue(loading);
    renderAs(<ChplStandards />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading standards');
    expect(screen.queryByText('A standard')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Search by Value/)).not.toBeInTheDocument();
  });

  it('shows the search bar and the list together once everything has arrived', () => {
    useFetchCriteriaForStandards.mockReturnValue(loaded([]));
    renderAs(<ChplStandards />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search by Value/)).toBeInTheDocument();
    expect(screen.getByText('A standard')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplDeveloperLoading from './developer-loading';

import { FlagContext, UserContext } from 'shared/contexts';

const DEVELOPER_ID = 7;

const userWith = (role, organizationIds = []) => ({
  hasAnyRole: (roles) => roles.includes(role),
  hasAuthorityOn: (organization) => organizationIds.includes(organization.id),
});

const anonymous = userWith(undefined);
const admin = userWith('chpl-admin');
const onc = userWith('chpl-onc');
const acb = userWith('chpl-onc-acb');
const memberDeveloper = userWith('chpl-developer', [DEVELOPER_ID]);
const otherDeveloper = userWith('chpl-developer', [DEVELOPER_ID + 1]);

const flagsOff = {
  demographicChangeRequestIsOn: false,
  insightsDisplayIsOn: false,
  sbulChangeRequestIsOn: false,
};
const flagsOn = {
  demographicChangeRequestIsOn: true,
  insightsDisplayIsOn: true,
  sbulChangeRequestIsOn: true,
};

// The page's id comes from the url, so it arrives as a string
const renderSkeleton = (user, flags = flagsOff) => render(
  <UserContext.Provider value={user}>
    <FlagContext.Provider value={flags}>
      <ChplDeveloperLoading id={`${DEVELOPER_ID}`} />
    </FlagContext.Provider>
  </UserContext.Provider>,
);

const cardTitles = [
  'Attestations',
  'Real World Testing',
  'Service Base URL List',
  'Direct Review Activities',
  'Products',
];

describe('the developer page skeleton', () => {
  it.each([
    ['anonymous', anonymous, flagsOff],
    ['ADMIN', admin, flagsOn],
    ['a member developer', memberDeveloper, flagsOn],
  ])('announces only the page loading, for %s', (_name, user, flags) => {
    renderSkeleton(user, flags);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading developer');
  });

  it('shows the fixed card titles, developer labels and intro text to everyone', () => {
    renderSkeleton(anonymous);

    cardTitles.forEach((title) => expect(screen.getByText(title)).toBeInTheDocument());
    ['Developer code', 'Self-developer', 'Contact', 'Address', 'Website'].forEach((label) => {
      expect(screen.getByText(label)).toBeInTheDocument();
    });
    expect(screen.getByText('Search Results:')).toBeInTheDocument();
    expect(screen.getAllByText('Show Details')).toHaveLength(4);
    expect(screen.getByText(/Attestations Resource Guide/)).toBeInTheDocument();
    expect(screen.getByText(/API Resource Guide/)).toBeInTheDocument();
  });

  // ChplLoadingPage hides its body from assistive technology, so nothing in it
  // can be something to tab to
  it('has no links, even for a member developer with every flag on', () => {
    const { container } = renderSkeleton(memberDeveloper, flagsOn);

    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('assumes an active developer, so shows no Status', () => {
    renderSkeleton(admin);

    expect(screen.queryByText('Status', { selector: 'strong' })).not.toBeInTheDocument();
  });

  it('shows anonymous users no buttons, change requests or users', () => {
    renderSkeleton(anonymous);

    expect(screen.queryByRole('button', { hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByText('Change Requests')).not.toBeInTheDocument();
    expect(screen.queryByText('Manage Users')).not.toBeInTheDocument();
  });

  it.each([
    ['ADMIN', admin],
    ['ONC', onc],
  ])('shows %s the edit, split and join buttons, disabled, and the users card', (_name, user) => {
    renderSkeleton(user);

    expect(screen.getByRole('button', { name: 'Edit developer information', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Split developer', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Join developer', hidden: true })).toBeDisabled();
    expect(screen.getByText('Manage Users')).toBeInTheDocument();
    expect(screen.queryByText('Change Requests')).not.toBeInTheDocument();
  });

  it('shows ONC-ACB users edit and split, but not join', () => {
    renderSkeleton(acb);

    expect(screen.getByRole('button', { name: 'Edit developer information', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Split developer', hidden: true })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Join developer', hidden: true })).not.toBeInTheDocument();
    expect(screen.getByText('Manage Users')).toBeInTheDocument();
  });

  it('shows a member developer the change requests, users and submit buttons, disabled, when the flags are on', () => {
    renderSkeleton(memberDeveloper, flagsOn);

    expect(screen.getByRole('button', { name: 'Submit Demographics Change', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Submit Attestations', hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Submit Service Base URL List change', hidden: true })).toBeDisabled();
    expect(screen.getByText(/Submit Insights at/)).toBeInTheDocument();
    expect(screen.getByText('Change Requests')).toBeInTheDocument();
    expect(screen.getByText('Manage Users')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit developer information', hidden: true })).not.toBeInTheDocument();
  });

  it('leaves out the flagged buttons for a member developer when the flags are off', () => {
    renderSkeleton(memberDeveloper);

    expect(screen.queryByRole('button', { name: 'Submit Demographics Change', hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit Service Base URL List change', hidden: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit Attestations', hidden: true })).toBeDisabled();
  });

  it('treats a developer user without authority on this developer like anonymous', () => {
    renderSkeleton(otherDeveloper, flagsOn);

    expect(screen.queryByRole('button', { hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByText('Change Requests')).not.toBeInTheDocument();
    expect(screen.queryByText('Manage Users')).not.toBeInTheDocument();
    expect(screen.queryByText(/Submit Insights at/)).not.toBeInTheDocument();
  });

  it('shows Access Insights only when its flag is on', () => {
    const { unmount } = renderSkeleton(anonymous);
    expect(screen.queryByText('Access Insights')).not.toBeInTheDocument();
    unmount();

    renderSkeleton(anonymous, flagsOn);
    expect(screen.getByText('Access Insights')).toBeInTheDocument();
  });
});

import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { node } from 'prop-types';
import { Provider } from 'react-redux';

import ChplReportJobTypesView from './report-job-types-view';

import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

// The shared results header reads the store; one store per render, kept across rerenders
const makeWrapper = () => {
  const store = configureStore({ reducer: { widget: widgetReducer } });
  function Wrapper({ children }) {
    return <Provider store={store}>{ children }</Provider>;
  }
  Wrapper.propTypes = { children: node.isRequired };
  return { wrapper: Wrapper };
};

// Frozen, so any in-place sort of the props throws
const jobTypes = Object.freeze([
  Object.freeze({ name: 'beta report', description: 'B', jobDataMap: Object.freeze({ acbSpecific: false }) }),
  Object.freeze({ name: 'Alpha report', description: 'A', jobDataMap: Object.freeze({ acbSpecific: true }) }),
  Object.freeze({ name: 'Gamma report', description: 'G', jobDataMap: Object.freeze({ acbSpecific: false }) }),
]);

// Each card's title value, in display order
const cardNames = () => screen.getAllByText(/ report$/).map((el) => el.textContent);

const sortBy = (current, option) => {
  fireEvent.click(screen.getByRole('button', { name: current }));
  fireEvent.click(within(screen.getByRole('menu')).getByText(option));
};

describe('the report types list', () => {
  it('starts sorted by name, ignoring case', () => {
    render(<ChplReportJobTypesView jobTypes={jobTypes} dispatch={jest.fn()} />, makeWrapper());
    expect(cardNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
  });

  it('re-sorts when the direction is toggled, without reordering the props', () => {
    render(<ChplReportJobTypesView jobTypes={jobTypes} dispatch={jest.fn()} />, makeWrapper());
    fireEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    expect(cardNames()).toEqual(['Gamma report', 'beta report', 'Alpha report']);
    fireEvent.click(screen.getByRole('button', { name: 'Sort ascending' }));
    expect(cardNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
    expect(jobTypes.map((j) => j.name)).toEqual(['beta report', 'Alpha report', 'Gamma report']);
  });

  it('shows a saved edit when the reports are fetched again, keeping the chosen sort', () => {
    const editable = (description, email) => Object.freeze({
      name: 'Delta report', description, jobDataMap: Object.freeze({ editableJobFields: true, email }),
    });
    const dispatch = jest.fn();
    const { rerender } = render(<ChplReportJobTypesView jobTypes={[...jobTypes, editable('D', 'old@example.com')]} dispatch={dispatch} />, makeWrapper());
    fireEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    rerender(<ChplReportJobTypesView jobTypes={[...jobTypes, editable('D, edited', 'new@example.com')]} dispatch={dispatch} />);

    expect(cardNames()).toEqual(['Gamma report', 'Delta report', 'beta report', 'Alpha report']);
    expect(screen.getByText('D, edited')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Report Delta report' }));
    expect(dispatch).toHaveBeenCalledWith({
      action: 'edit',
      payload: expect.objectContaining({ jobDataMap: expect.objectContaining({ email: 'new@example.com' }) }),
    });
  });
});

const asRole = (role) => ({
  hasAnyRole: (roles) => roles.includes(role),
  hasAuthorityOn: () => false,
});

const renderAs = (role, types = jobTypes, dispatch = jest.fn()) => render(
  <UserContext.Provider value={asRole(role)}>
    <ChplReportJobTypesView jobTypes={types} dispatch={dispatch} />
  </UserContext.Provider>,
  makeWrapper(),
);

describe('the report types fields', () => {
  it('shows how many reports there are', () => {
    renderAs('chpl-admin');
    expect(screen.getByText('(1-3 of 3 Results)')).toBeInTheDocument();
  });

  it('shows the name and description of every report', () => {
    renderAs('chpl-onc-acb');
    jobTypes.forEach((job) => {
      expect(screen.getByText(job.name)).toBeInTheDocument();
      expect(screen.getByText(job.description)).toBeInTheDocument();
    });
  });

  it.each(['chpl-admin', 'chpl-onc'])('shows whether each report is ONC-ACB specific to %s', (role) => {
    renderAs(role);
    expect(screen.getAllByText('ONC-ACB Specific')).toHaveLength(3);
    expect(screen.getAllByText('Yes')).toHaveLength(1);
    expect(screen.getAllByText('No')).toHaveLength(2);
  });

  it.each(['chpl-onc-acb', 'chpl-developer'])('hides whether each report is ONC-ACB specific from %s', (role) => {
    renderAs(role);
    expect(screen.queryByText('ONC-ACB Specific')).not.toBeInTheDocument();
    expect(screen.queryByText('Yes')).not.toBeInTheDocument();
    expect(screen.queryByText('No')).not.toBeInTheDocument();
  });
});

describe('the report types sorting', () => {
  it('sorts by ONC-ACB specific in both directions, keeping ties in their incoming order', () => {
    renderAs('chpl-admin');
    sortBy('Report Name', 'ONC-ACB Specific');
    expect(cardNames()).toEqual(['beta report', 'Gamma report', 'Alpha report']);
    fireEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    expect(cardNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
  });

  it('returns to sorting by name', () => {
    renderAs('chpl-onc');
    sortBy('Report Name', 'ONC-ACB Specific');
    sortBy('ONC-ACB Specific', 'Report Name');
    expect(cardNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
  });

  it.each(['chpl-onc-acb', 'chpl-developer'])('offers only the name sort to %s', (role) => {
    renderAs(role);
    fireEvent.click(screen.getByRole('button', { name: 'Report Name' }));
    expect(within(screen.getByRole('menu')).getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Report Name']);
  });
});

describe('the report types actions', () => {
  const editable = Object.freeze({
    name: 'Editable report', description: 'E', jobDataMap: Object.freeze({ editableJobFields: true }),
  });
  const schedulable = Object.freeze({
    name: 'Schedulable report', description: 'S', group: 'chplJobs', jobDataMap: Object.freeze({}),
  });
  const neither = Object.freeze({
    name: 'Fixed report', description: 'F', group: 'systemJobs', jobDataMap: Object.freeze({}),
  });

  it('opens an editable report for editing', () => {
    const dispatch = jest.fn();
    renderAs('chpl-admin', [editable, schedulable, neither], dispatch);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Report Editable report' }));
    expect(dispatch).toHaveBeenCalledWith({ action: 'edit', payload: expect.objectContaining({ name: 'Editable report' }) });
  });

  it('opens a CHPL job report for scheduling', () => {
    const dispatch = jest.fn();
    renderAs('chpl-admin', [editable, schedulable, neither], dispatch);
    fireEvent.click(screen.getByRole('button', { name: 'Schedule Report Schedulable report' }));
    expect(dispatch).toHaveBeenCalledWith({ action: 'schedule', payload: expect.objectContaining({ name: 'Schedulable report' }) });
  });

  it('offers editing rather than scheduling when a report allows both', () => {
    renderAs('chpl-admin', [{ ...editable, group: 'chplJobs' }]);
    expect(screen.getByRole('button', { name: 'Edit Report Editable report' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Schedule Report/ })).not.toBeInTheDocument();
  });

  it('offers no action on a report that is neither editable nor a CHPL job', () => {
    renderAs('chpl-admin', [neither]);
    expect(screen.queryByRole('button', { name: /Report Fixed report$/ })).not.toBeInTheDocument();
  });
});

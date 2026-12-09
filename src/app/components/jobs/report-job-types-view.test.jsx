import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import ChplReportJobTypesView from './report-job-types-view';

import widgetReducer from 'components/action-widget/widget.slice';
import { UserContext } from 'shared/contexts';

// Frozen, so any in-place sort of the props throws
const jobTypes = Object.freeze([
  Object.freeze({ name: 'beta report', description: 'B', jobDataMap: Object.freeze({ acbSpecific: false }) }),
  Object.freeze({ name: 'Alpha report', description: 'A', jobDataMap: Object.freeze({ acbSpecific: true }) }),
  Object.freeze({ name: 'Gamma report', description: 'G', jobDataMap: Object.freeze({ acbSpecific: false }) }),
]);

const renderView = (types, dispatch = jest.fn(), roles = true) => {
  const ui = (list) => (
    <Provider store={configureStore({ reducer: { widget: widgetReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => roles }}>
        <ChplReportJobTypesView jobTypes={list} dispatch={dispatch} />
      </UserContext.Provider>
    </Provider>
  );
  const result = render(ui(types));
  return { ...result, rerenderWith: (list) => result.rerender(ui(list)) };
};

const rowNames = () => screen.getAllByText(/ report$/).map((el) => el.textContent);

const sortBy = (option) => {
  fireEvent.click(screen.getByRole('button', { name: 'Report Name' }));
  fireEvent.click(screen.getByRole('menuitem', { name: option }));
};

describe('the report types list', () => {
  it('starts sorted by name, ignoring case', () => {
    renderView(jobTypes);
    expect(rowNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
  });

  it('re-sorts when the direction is toggled, without reordering the props', () => {
    renderView(jobTypes);
    fireEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    expect(rowNames()).toEqual(['Gamma report', 'beta report', 'Alpha report']);
    fireEvent.click(screen.getByRole('button', { name: 'Sort ascending' }));
    expect(rowNames()).toEqual(['Alpha report', 'beta report', 'Gamma report']);
    expect(jobTypes.map((j) => j.name)).toEqual(['beta report', 'Alpha report', 'Gamma report']);
  });

  it('shows a saved edit when the reports are fetched again, keeping the chosen sort', () => {
    const editable = (description, email) => Object.freeze({
      name: 'Delta report', description, jobDataMap: Object.freeze({ editableJobFields: true, email }),
    });
    const dispatch = jest.fn();
    const { rerenderWith } = renderView([...jobTypes, editable('D', 'old@example.com')], dispatch);
    fireEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    rerenderWith([...jobTypes, editable('D, edited', 'new@example.com')]);

    expect(rowNames()).toEqual(['Gamma report', 'Delta report', 'beta report', 'Alpha report']);
    expect(screen.getByText('D, edited')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Report Delta report' }));
    expect(dispatch).toHaveBeenCalledWith({
      action: 'edit',
      payload: expect.objectContaining({ jobDataMap: expect.objectContaining({ email: 'new@example.com' }) }),
    });
  });

  it('shows a labelled Edit or Schedule button, and none on a report that has neither', () => {
    const none = Object.freeze({ name: 'Omega report', description: 'O', jobDataMap: Object.freeze({}) });
    const schedulable = Object.freeze({
      name: 'Sigma report', description: 'S', group: 'chplJobs', jobDataMap: Object.freeze({}),
    });
    const editable = Object.freeze({ name: 'Delta report', description: 'D', jobDataMap: Object.freeze({ editableJobFields: true }) });
    const dispatch = jest.fn();
    renderView([none, schedulable, editable], dispatch);

    expect(screen.getByRole('button', { name: 'Edit Report Delta report' })).toHaveTextContent('Edit');
    fireEvent.click(screen.getByRole('button', { name: 'Schedule Report Sigma report' }));
    expect(dispatch).toHaveBeenCalledWith({ action: 'schedule', payload: expect.objectContaining({ name: 'Sigma report' }) });
    expect(screen.getAllByRole('button', { name: /^(Edit|Schedule) Report / })).toHaveLength(2);
  });

  it('only offers the ONC-ACB Specific sort and field to roles that can see it', () => {
    renderView(jobTypes, jest.fn(), false);
    fireEvent.click(screen.getByRole('button', { name: 'Report Name' }));

    expect(screen.queryByRole('menuitem', { name: 'ONC-ACB Specific' })).toBeNull();
    expect(screen.queryByText('ONC-ACB Specific')).toBeNull();
  });

  it('sorts by ONC-ACB Specific when chosen', () => {
    renderView(jobTypes);
    sortBy('ONC-ACB Specific');

    expect(rowNames()[2]).toBe('Alpha report');
  });
});

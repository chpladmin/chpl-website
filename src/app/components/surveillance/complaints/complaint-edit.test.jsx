import React from 'react';
import { configureStore } from '@reduxjs/toolkit';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';

import mockMutation from '../../../../../test/mock-mutation';

import ChplComplaintEdit from './complaint-edit';

import { useFetchAcbs } from 'api/acbs';
import { useDeleteComplaint, usePostComplaint, usePutComplaint } from 'api/complaints';
import { useFetchComplainantTypes, useFetchComplaintTypes } from 'api/data';
import { useFetchListings as useFetchListingsBasic } from 'api/listing';
import { useFetchListings } from 'api/search';
import { useFetchCriteria } from 'api/standards';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/acbs', () => ({ useFetchAcbs: jest.fn() }));
jest.mock('api/complaints', () => ({
  useDeleteComplaint: jest.fn(),
  usePostComplaint: jest.fn(),
  usePutComplaint: jest.fn(),
}));
jest.mock('api/data', () => ({
  useFetchComplainantTypes: jest.fn(),
  useFetchComplaintTypes: jest.fn(),
}));
jest.mock('api/listing', () => ({ useFetchListings: jest.fn() }));
jest.mock('api/search', () => ({ useFetchListings: jest.fn() }));
jest.mock('api/standards', () => ({ useFetchCriteria: jest.fn() }));

const loaded = (data) => ({ data, isLoading: false, isSuccess: true });

const acb = { id: 1, name: 'Test ONC-ACB' };
const complainantType = { id: 3, name: 'Developer' };
const complaintType = { id: 4, name: 'Billing' };

const complaint = {
  id: 10,
  certificationBody: acb,
  receivedDate: '2026-01-05',
  acbComplaintId: 'ACB-10',
  complainantType,
  complaintTypes: [complaintType],
  summary: 'A summary',
  criteria: [],
  listings: [],
  surveillances: [],
};

const saveButton = () => document.getElementById('action-bar-save');
const nextTasks = () => act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));
const deleteButton = () => document.getElementById('action-bar-delete');

// Formik validates on mount and after the loaded types are set, so let that settle
const renderEdit = async (dispatch = jest.fn()) => {
  render(
    <Provider store={configureStore({ reducer: { actionBar: actionBarReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => true }}>
        <ChplComplaintEdit complaint={complaint} dispatch={dispatch} />
      </UserContext.Provider>
    </Provider>,
  );
  await act(async () => {});
};

describe('editing a complaint', () => {
  let put;
  let remove;

  beforeEach(() => {
    put = mockMutation();
    remove = mockMutation();
    usePutComplaint.mockImplementation(put.useMutation);
    usePostComplaint.mockImplementation(mockMutation().useMutation);
    useDeleteComplaint.mockImplementation(remove.useMutation);
    useFetchAcbs.mockReturnValue(loaded({ acbs: [acb] }));
    useFetchComplainantTypes.mockReturnValue(loaded([complainantType]));
    useFetchComplaintTypes.mockReturnValue(loaded([complaintType]));
    useFetchCriteria.mockReturnValue(loaded([]));
    useFetchListings.mockReturnValue(loaded({ results: [] }));
    useFetchListingsBasic.mockReturnValue([]);
  });

  it('enables Save before anything is sent', async () => {
    await renderEdit();
    expect(saveButton()).toBeEnabled();
  });

  it('sends the complaint once when Save is clicked twice', async () => {
    await renderEdit();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await nextTasks();
    expect(put.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('enables Save again and shows the error when the save fails', async () => {
    await renderEdit();
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.fail({ response: { data: { error: 'Save failed' } } });

    expect(saveButton()).toBeEnabled();
    expect(screen.getByText('Save failed')).toBeInTheDocument();
  });

  it('closes the form when the save succeeds', async () => {
    const dispatch = jest.fn();
    await renderEdit(dispatch);
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));

    put.succeed();

    expect(dispatch).toHaveBeenCalledWith({ action: 'refresh', payload: undefined });
  });

  it('disables Save and Delete while a delete is running, and enables them if it fails', async () => {
    await renderEdit();
    fireEvent.click(deleteButton());
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

    expect(remove.mutate).toHaveBeenCalledTimes(1);
    await nextTasks();
    expect(saveButton()).toBeDisabled();
    expect(deleteButton()).toBeDisabled();

    remove.fail({ response: { data: { errorMessages: ['Delete failed'] } } });

    expect(saveButton()).toBeEnabled();
    expect(deleteButton()).toBeEnabled();
    expect(screen.getByText('Delete failed')).toBeInTheDocument();
  });
});

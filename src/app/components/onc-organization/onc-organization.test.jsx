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

import mockMutation from '../../../../test/mock-mutation';

import ChplOncOrganization from './onc-organization';

import { usePostAcb, usePutAcb } from 'api/acbs';
import { usePostAtl, usePutAtl } from 'api/atls';
import actionBarReducer from 'components/action-bar/actionBar.slice';
import { UserContext } from 'shared/contexts';

jest.mock('api/acbs', () => ({
  usePostAcb: jest.fn(),
  usePutAcb: jest.fn(),
}));
jest.mock('api/atls', () => ({
  usePostAtl: jest.fn(),
  usePutAtl: jest.fn(),
}));
jest.mock('components/activity/organization-activity', () => () => null);

const organization = {
  name: 'New ONC-ACB',
  retired: false,
  website: 'https://www.example.com',
  address: {
    line1: '1 Main Street',
    city: 'Springfield',
    state: 'MD',
    zipcode: '20001',
    country: 'USA',
  },
};

const saveButton = () => document.getElementById('action-bar-save');

const renderCreate = async (dispatch = jest.fn()) => {
  render(
    <Provider store={configureStore({ reducer: { actionBar: actionBarReducer } })}>
      <UserContext.Provider value={{ hasAnyRole: () => true }}>
        <ChplOncOrganization
          dispatch={dispatch}
          organization={organization}
          orgType="acb"
          isCreating
        />
      </UserContext.Provider>
    </Provider>,
  );
  await act(async () => {});
};

describe('creating an ONC-ACB', () => {
  let post;

  beforeEach(() => {
    post = mockMutation();
    usePostAcb.mockImplementation(post.useMutation);
    [usePutAcb, usePostAtl, usePutAtl].forEach((hook) => hook.mockImplementation(mockMutation().useMutation));
  });

  it('sends the organization once when Save is clicked twice', async () => {
    await renderCreate();
    fireEvent.click(saveButton());
    fireEvent.click(saveButton());

    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeDisabled();

    await act(() => new Promise((resolve) => { setTimeout(resolve, 10); }));
    expect(post.mutate).toHaveBeenCalledTimes(1);
    expect(saveButton()).toBeDisabled();
  });

  it('shows the error and enables Save again when the save fails', async () => {
    await renderCreate();
    fireEvent.click(saveButton());
    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));

    post.fail({ response: { data: { error: 'Name already exists' } } });

    expect(saveButton()).toBeEnabled();
    expect(screen.getByText('Name already exists')).toBeInTheDocument();
  });

  it('shows a general message when the failure has no details', async () => {
    await renderCreate();
    fireEvent.click(saveButton());
    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));

    post.fail({});

    expect(saveButton()).toBeEnabled();
    expect(screen.getByText('An error occurred. Please check your input and try again')).toBeInTheDocument();
  });

  it('tells the page to stop editing when the save succeeds', async () => {
    const dispatch = jest.fn();
    await renderCreate(dispatch);
    fireEvent.click(saveButton());
    await waitFor(() => expect(post.mutate).toHaveBeenCalledTimes(1));

    post.succeed();

    expect(dispatch).toHaveBeenCalledWith('edit', '');
  });
});

describe('editing an existing ONC-ACB', () => {
  let put;

  beforeEach(() => {
    put = mockMutation();
    usePutAcb.mockImplementation(put.useMutation);
    [usePostAcb, usePostAtl, usePutAtl].forEach((hook) => hook.mockImplementation(mockMutation().useMutation));
  });

  it('drops the last save error after Cancel and Edit', async () => {
    render(
      <Provider store={configureStore({ reducer: { actionBar: actionBarReducer } })}>
        <UserContext.Provider value={{ hasAnyRole: () => true }}>
          <ChplOncOrganization
            dispatch={jest.fn()}
            organization={{ ...organization, id: 3 }}
            orgType="acb"
          />
        </UserContext.Provider>
      </Provider>,
    );
    fireEvent.click(document.getElementById('organization-component-edit'));
    await act(async () => {});
    fireEvent.click(saveButton());
    await waitFor(() => expect(put.mutate).toHaveBeenCalledTimes(1));
    put.fail({ response: { data: { error: 'Name already exists' } } });
    expect(screen.getByText('Name already exists')).toBeInTheDocument();

    fireEvent.click(document.getElementById('action-bar-cancel'));
    fireEvent.click(document.getElementById('action-confirmation-yes'));
    await act(async () => {});
    fireEvent.click(document.getElementById('organization-component-edit'));
    await act(async () => {});

    expect(saveButton()).toBeInTheDocument();
    expect(screen.queryByText('Name already exists')).not.toBeInTheDocument();
  });
});

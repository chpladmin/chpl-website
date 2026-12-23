import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { func } from 'prop-types';

import mockMutation from '../../../../../../test/mock-mutation';

import ChplDeveloperSplit from './developer-split';

import { usePostDeveloperSplit } from 'api/developer';
import { DeveloperContext } from 'shared/contexts';

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: () => {} }),
}));
jest.mock('api/developer', () => ({ usePostDeveloperSplit: jest.fn() }));
jest.mock('services/analytics.service', () => ({ eventTrack: jest.fn() }));
jest.mock('shared/contexts', () => ({
  ...jest.requireActual('shared/contexts'),
  useAnalyticsContext: () => ({ analytics: {} }),
}));

// Save stands in for the action bar's button, without its disabled state, so a
// second click reaches the page the way one can before isLoading arrives
function MockEditor({ dispatch }) {
  return dispatch
    ? <button type="button" onClick={() => dispatch('save', { id: 99 })}>Save</button>
    : null;
}

MockEditor.propTypes = {
  dispatch: func,
};

jest.mock('components/developer/developer', () => MockEditor);

const developer = { id: 1, name: 'A Developer', products: [{ id: 11, name: 'A Product' }] };

const renderPage = () => render(
  <DeveloperContext.Provider value={{ developer }}>
    <ChplDeveloperSplit dispatch={() => {}} />
  </DeveloperContext.Provider>,
);

describe('saving developer splits', () => {
  let save;

  beforeEach(() => {
    save = mockMutation();
    usePostDeveloperSplit.mockImplementation(save.useMutation);
  });

  it('sends the developer split once when Save is clicked twice', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save.mutate).toHaveBeenCalledTimes(1);
  });

  it('sends the developer split again after a failed save', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    save.fail({ response: { data: { error: 'Save failed' } } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save.mutate).toHaveBeenCalledTimes(2);
  });
});

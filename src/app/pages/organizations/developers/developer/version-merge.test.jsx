import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { func } from 'prop-types';

import mockMutation from '../../../../../../test/mock-mutation';

import ChplVersionMerge from './version-merge';

import { usePutVersion } from 'api/version';

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: () => {} }),
}));
jest.mock('api/version', () => ({ usePutVersion: jest.fn() }));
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

jest.mock('components/version/version', () => MockEditor);

const version = { id: 21, version: '1.0' };
const product = { id: 11, name: 'A Product', versions: [version, { id: 22, version: '2.0' }] };

const renderPage = () => render(<ChplVersionMerge dispatch={() => {}} product={product} version={version} />);

describe('saving version merges', () => {
  let save;

  beforeEach(() => {
    save = mockMutation();
    usePutVersion.mockImplementation(save.useMutation);
  });

  it('sends the version merge once when Save is clicked twice', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save.mutate).toHaveBeenCalledTimes(1);
  });

  it('sends the version merge again after a failed save', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    save.fail({ response: { data: { error: 'Save failed' } } });

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(save.mutate).toHaveBeenCalledTimes(2);
  });
});

import { renderHook } from '@testing-library/react';

import useLoginLanding from './use-login-landing';

import { goToState } from 'services/navigation.service';

const mockEnqueueSnackbar = jest.fn();

jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: mockEnqueueSnackbar }),
}));
jest.mock('services/navigation.service', () => ({
  goToState: jest.fn(),
}));

const flush = () => new Promise((resolve) => { setTimeout(resolve, 0); });

describe('the login landing hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends an ONC user to the Compliance Dashboard and welcomes them once there', async () => {
    goToState.mockResolvedValue({});
    const { result } = renderHook(() => useLoginLanding());

    result.current({ role: 'chpl-onc' });

    expect(goToState).toHaveBeenCalledWith('compliance-dashboard');
    expect(mockEnqueueSnackbar).not.toHaveBeenCalled();
    await flush();
    expect(mockEnqueueSnackbar).toHaveBeenCalledTimes(1);
    expect(mockEnqueueSnackbar.mock.calls[0][0]).toMatch(/ONC-ACB/);
    expect(mockEnqueueSnackbar.mock.calls[0][1]).toEqual({ variant: 'info' });
  });

  it('does not welcome the user when the transition does not complete', async () => {
    goToState.mockRejectedValue(new Error('superseded'));
    const { result } = renderHook(() => useLoginLanding());

    result.current({ role: 'chpl-onc' });
    await flush();

    expect(mockEnqueueSnackbar).not.toHaveBeenCalled();
  });

  it.each(['chpl-admin', 'chpl-onc-acb', 'chpl-developer'])('leaves a %s user where they are, with no welcome', async (role) => {
    const { result } = renderHook(() => useLoginLanding());

    result.current({ role });
    await flush();

    expect(goToState).not.toHaveBeenCalled();
    expect(mockEnqueueSnackbar).not.toHaveBeenCalled();
  });
});

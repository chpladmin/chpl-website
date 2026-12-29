import React from 'react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { useSnackbar } from 'notistack';

import SnackbarWrapper from './snackbar-wrapper';

import { palette } from 'themes';

function Trigger() {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <>
      <button type="button" onClick={() => enqueueSnackbar('It worked', { variant: 'success' })}>success</button>
      <button type="button" onClick={() => enqueueSnackbar('It broke', { variant: 'error' })}>error</button>
    </>
  );
}

const renderWrapper = () => render(
  <SnackbarWrapper>
    <Trigger />
  </SnackbarWrapper>,
);

describe('the snackbar wrapper', () => {
  it('shows a message with a Dismiss button, tagged with its variant class', () => {
    renderWrapper();
    fireEvent.click(screen.getByText('success'));
    expect(screen.getByText('It worked')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /dismiss/i })).toBeInTheDocument();
    expect(document.querySelector('.notistack-MuiContent-success')).not.toBeNull();
  });

  it('colors each variant with its own palette color', () => {
    renderWrapper();
    fireEvent.click(screen.getByText('success'));
    fireEvent.click(screen.getByText('error'));
    expect(document.querySelector('.notistack-MuiContent-success')).toHaveStyle({ backgroundColor: palette.success });
    expect(document.querySelector('.notistack-MuiContent-error')).toHaveStyle({ backgroundColor: palette.error });
  });

  it('stacks messages of different variants', () => {
    renderWrapper();
    fireEvent.click(screen.getByText('success'));
    fireEvent.click(screen.getByText('error'));
    expect(screen.getByText('It worked')).toBeInTheDocument();
    expect(screen.getByText('It broke')).toBeInTheDocument();
    expect(document.querySelector('.notistack-MuiContent-error')).not.toBeNull();
  });

  it('closes a message when its Dismiss button is clicked', async () => {
    renderWrapper();
    fireEvent.click(screen.getByText('success'));
    fireEvent.click(screen.getByRole('button', { name: /dismiss/i }));
    await waitFor(() => expect(screen.queryByText('It worked')).not.toBeInTheDocument(), { timeout: 3000 });
  });
});

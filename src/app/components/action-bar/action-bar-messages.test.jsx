import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ChplActionBarMessages from './action-bar-messages';

describe('the action bar messages drawer', () => {
  it('opens when it has messages, and leaves the badges to reopen it once closed', () => {
    const { container } = render(<ChplActionBarMessages errors={['An error']} warnings={['A warning']} />);

    expect(screen.getByText('An error')).toBeInTheDocument();
    expect(container.querySelector('#action-bar-messages-toggle-errors')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Close widget' }));
    expect(container.querySelector('#action-bar-messages-toggle-errors')).not.toBeNull();
    expect(container.querySelector('#action-bar-messages-toggle-warnings')).not.toBeNull();
  });

  it('calls onClose when it closes, and not when it opens', () => {
    const onClose = jest.fn();
    const { container } = render(<ChplActionBarMessages errors={['An error']} warnings={[]} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Close widget' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(container.querySelector('#action-bar-messages-toggle-errors'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

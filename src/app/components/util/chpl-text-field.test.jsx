import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplTextField from './chpl-text-field';

describe('ChplTextField', () => {
  it('leaves the label of an empty text field unshrunk', () => {
    render(<ChplTextField label="Name" />);

    expect(screen.getByText('Name', { selector: 'label' })).toHaveAttribute('data-shrink', 'false');
  });

  it.each(['date', 'datetime-local', 'month', 'time', 'week'])('keeps the label of an empty %s field shrunk', (type) => {
    render(<ChplTextField label="When" type={type} />);

    expect(screen.getByText('When', { selector: 'label' })).toHaveAttribute('data-shrink', 'true');
  });

  it("lets a caller's inputLabel props through, next to the defaults", () => {
    render(<ChplTextField label="Name" slotProps={{ inputLabel: { 'data-custom': 'yes' } }} />);

    expect(screen.getByText('Name', { selector: 'label' })).toHaveAttribute('data-custom', 'yes');
  });

  it("lets a caller's inputLabel props win over the picker shrink", () => {
    render(<ChplTextField label="When" type="date" slotProps={{ inputLabel: { shrink: false } }} />);

    expect(screen.getByText('When', { selector: 'label' })).toHaveAttribute('data-shrink', 'false');
  });

  it("keeps a caller's input props when the label props are merged", () => {
    render(<ChplTextField label="Name" slotProps={{ input: { inputProps: { 'data-testid': 'the-input' } } }} />);

    expect(screen.getByTestId('the-input')).toBeInTheDocument();
  });

  it('fills the width and uses the small outlined style by default', () => {
    render(<ChplTextField label="Name" />);

    expect(screen.getByRole('textbox').closest('.MuiTextField-root')).toHaveClass('MuiFormControl-fullWidth');
    expect(screen.getByRole('textbox').closest('.MuiInputBase-root')).toHaveClass('MuiInputBase-sizeSmall');
  });
});

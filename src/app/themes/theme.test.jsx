import React from 'react';
import {
  Button,
  Chip,
  TextField,
  ThemeProvider,
} from '@mui/material';
import { render, screen } from '@testing-library/react';

import paletteColors from './palette';
import theme from './theme';

const renderThemed = (ui) => render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);

// These style keys were renamed or removed in later MUI versions, which makes a theme
// override stop applying without any error, so each is pinned by what it renders
describe('the theme palette', () => {
  it('makes secondary the dark blue of the navigation bars, and leaves the near-white card background alone', () => {
    expect(theme.palette.secondary.main).toBe(paletteColors.navBackground);
    expect(paletteColors.secondary).toBe('#f5f9fd');
  });
});

describe('the theme overrides', () => {
  describe('buttons', () => {
    it('shows a contained primary button in the primary color', () => {
      renderThemed(<Button variant="contained" color="primary">Save</Button>);
      expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({ backgroundColor: paletteColors.primary });
    });

    it('keeps the grey for a contained button that has no color of its own', () => {
      renderThemed(<Button variant="contained" color="inherit">Cancel</Button>);
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveStyle({ backgroundColor: '#eeeeee' });
    });

    it('shows a contained secondary button in the dark blue of the navigation bars, with white text', () => {
      renderThemed(<Button variant="contained" color="secondary">Other</Button>);
      const button = screen.getByRole('button', { name: 'Other' });
      expect(button).toHaveStyle({ backgroundColor: paletteColors.navBackground });
      // jsdom cannot resolve MUI's color variables, so the text color is read from the variable
      expect(getComputedStyle(button).getPropertyValue('--variant-containedColor')).toBe(paletteColors.white);
    });

    it('shows an outlined secondary button with a dark blue border and text', () => {
      renderThemed(<Button variant="outlined" color="secondary">Outline</Button>);
      const button = screen.getByRole('button', { name: 'Outline' });
      expect(button).toHaveStyle({ borderColor: paletteColors.navBackground });
      expect(getComputedStyle(button).getPropertyValue('--variant-outlinedColor')).toBe(paletteColors.navBackground);
    });

    it('sizes contained buttons by their size', () => {
      renderThemed(
        <>
          <Button variant="contained" size="small">Small</Button>
          <Button variant="contained" size="large">Large</Button>
        </>,
      );
      expect(screen.getByRole('button', { name: 'Small' })).toHaveStyle({ fontSize: '0.875em' });
      expect(screen.getByRole('button', { name: 'Large' })).toHaveStyle({ fontSize: '1.125em' });
    });

    it('gives an outlined primary button a soft primary border, and any other outlined button a black one', () => {
      renderThemed(
        <>
          <Button variant="outlined" color="primary">Soft</Button>
          <Button variant="outlined" color="inherit">Black</Button>
          <Button variant="outlined" color="error">Other</Button>
        </>,
      );
      expect(screen.getByRole('button', { name: 'Soft' })).toHaveStyle({ borderColor: 'rgba(21, 109, 172, 0.5)' });
      expect(screen.getByRole('button', { name: 'Black' })).toHaveStyle({ borderColor: paletteColors.black });
      expect(screen.getByRole('button', { name: 'Other' })).toHaveStyle({ borderColor: paletteColors.black });
    });
  });

  describe('chips', () => {
    it('shows an outlined primary chip on white', () => {
      renderThemed(<Chip variant="outlined" color="primary" label="Filter" />);
      expect(screen.getByText('Filter').closest('.MuiChip-root')).toHaveStyle({ backgroundColor: paletteColors.white });
    });
  });

  describe('text fields', () => {
    it('pads a regular input more than a small one', () => {
      renderThemed(
        <>
          <TextField label="Regular" />
          <TextField label="Small" size="small" />
        </>,
      );
      expect(screen.getByLabelText('Regular')).toHaveStyle({ paddingTop: '18.5px', paddingBottom: '14px' });
      expect(screen.getByLabelText('Small')).toHaveStyle({ paddingTop: '14.5px', paddingBottom: '10px' });
    });
  });
});

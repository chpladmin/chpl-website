import React from 'react';
import { render, screen } from '@testing-library/react';

import { ChplFilterSidebarLoading } from './filter-layout';

// Drives the `up('md')` media query the sidebar reads to tell desktop from mobile
const mockIsDesktopWidth = (matches) => {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  }));
};

describe('the filter sidebar while filters load', () => {
  describe('on desktop', () => {
    beforeEach(() => mockIsDesktopWidth(true));

    it('shows the real "Filters Applied:" card with shapes for the filters', () => {
      const { container } = render(<ChplFilterSidebarLoading />);
      expect(screen.getByText('Filters Applied:')).toBeInTheDocument();
      expect(container.querySelector('.MuiCard-root')).not.toBeNull();
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading filters$/);
    });
  });

  describe('on mobile', () => {
    beforeEach(() => mockIsDesktopWidth(false));

    it('shows the real "Filters Applied" toggle, with a shape for its count, that can\'t be used yet', () => {
      const { container } = render(<ChplFilterSidebarLoading />);
      expect(screen.getByText('Filters Applied')).toBeInTheDocument();
      expect(screen.queryByText('Filters Applied:')).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(container.querySelector('.MuiSkeleton-rounded')).not.toBeNull();
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading filters$/);
    });

    it('treats a mobile-only layout as mobile at any width', () => {
      mockIsDesktopWidth(true);
      render(<ChplFilterSidebarLoading mobileOnly />);
      expect(screen.getByText('Filters Applied')).toBeInTheDocument();
    });
  });

  it('has no status of its own when announce is false', () => {
    mockIsDesktopWidth(true);
    render(<ChplFilterSidebarLoading announce={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

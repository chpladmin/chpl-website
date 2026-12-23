import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplSkeletonGate from './chpl-skeleton-gate';
import { useSkeletonPreview } from './skeleton-preview';

jest.mock('./skeleton-preview', () => ({
  useSkeletonPreview: jest.fn(),
}));

const skeleton = <div>The skeleton</div>;
const content = <div>The content</div>;

describe('ChplSkeletonGate', () => {
  beforeEach(() => {
    useSkeletonPreview.mockReturnValue('off');
  });

  describe('with the preview off', () => {
    it('shows the skeleton while loading', () => {
      render(<ChplSkeletonGate isLoading skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The skeleton')).toBeInTheDocument();
      expect(screen.queryByText('The content')).toBeNull();
    });

    it('shows the content once loaded', () => {
      render(<ChplSkeletonGate isLoading={false} skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The content')).toBeInTheDocument();
      expect(screen.queryByText('The skeleton')).toBeNull();
    });

    it('builds content passed as a function only once loaded', () => {
      const build = jest.fn(() => content);
      const { rerender } = render(<ChplSkeletonGate isLoading skeleton={skeleton}>{ build }</ChplSkeletonGate>);
      expect(build).not.toHaveBeenCalled();

      rerender(<ChplSkeletonGate isLoading={false} skeleton={skeleton}>{ build }</ChplSkeletonGate>);

      expect(build).toHaveBeenCalled();
      expect(screen.getByText('The content')).toBeInTheDocument();
    });
  });

  describe('with the preview on', () => {
    it('keeps the skeleton on after loading', () => {
      useSkeletonPreview.mockReturnValue('skeleton');
      render(<ChplSkeletonGate isLoading={false} skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The skeleton')).toBeInTheDocument();
      expect(screen.queryByText('The content')).toBeNull();
    });

    it('draws the skeleton over the loaded content in overlay mode, hidden from screen readers', () => {
      useSkeletonPreview.mockReturnValue('overlay');
      render(<ChplSkeletonGate isLoading={false} skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The content')).toBeInTheDocument();
      expect(screen.getByText('The skeleton').closest('[aria-hidden="true"]')).not.toBeNull();
      expect(screen.getByText('The content').closest('[aria-hidden="true"]')).toBeNull();
    });

    it('shows only the skeleton in overlay mode while still loading', () => {
      useSkeletonPreview.mockReturnValue('overlay');
      render(<ChplSkeletonGate isLoading skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The skeleton')).toBeInTheDocument();
      expect(screen.queryByText('The content')).toBeNull();
    });

    it.each(['skeleton', 'overlay'])('ignores %s mode when told to ignore the preview', (previewMode) => {
      useSkeletonPreview.mockReturnValue(previewMode);
      render(<ChplSkeletonGate ignorePreview isLoading={false} skeleton={skeleton}>{ content }</ChplSkeletonGate>);

      expect(screen.getByText('The content')).toBeInTheDocument();
      expect(screen.queryByText('The skeleton')).toBeNull();
    });
  });
});

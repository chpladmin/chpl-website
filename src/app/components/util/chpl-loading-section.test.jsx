import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplLoadingSection from './chpl-loading-section';

const shapesOutsideHiddenArea = (container) => [...container.querySelectorAll('.MuiSkeleton-root')]
  .filter((shape) => !shape.closest('[aria-hidden="true"]'));

describe('ChplLoadingSection', () => {
  describe('without real text', () => {
    it('announces the label from its outer element, and hides its shapes', () => {
      const { container } = render(<ChplLoadingSection label="Loading things" />);
      expect(screen.getByRole('status')).toHaveTextContent('Loading things');
      expect(screen.getByRole('status')).toBe(container.firstChild);
      expect(shapesOutsideHiddenArea(container)).toHaveLength(0);
    });

    it('draws the title as a shape inside a skeleton card', () => {
      const { container } = render(<ChplLoadingSection />);
      expect(container.querySelector('.MuiCardHeader-root')).toBeNull();
      expect(container.querySelector('.MuiCard-root')).toBeNull();
    });

    it('draws each form field label as a shape', () => {
      const { container } = render(<ChplLoadingSection variant="form" rows={3} title={false} />);
      expect(container.querySelectorAll('.MuiSkeleton-text')).toHaveLength(3);
      expect(container.querySelectorAll('.MuiSkeleton-rectangular')).toHaveLength(3);
    });
  });

  describe('with a real title', () => {
    it('renders the real card and its header, with shapes inside', () => {
      const { container } = render(<ChplLoadingSection title="Real World Testing" label="Loading Real World Testing" />);
      expect(container.querySelector('.MuiCard-root')).not.toBeNull();
      expect(container.querySelector('.MuiCardHeader-root')).toHaveTextContent('Real World Testing');
      expect(container.querySelectorAll('.MuiCardContent-root .MuiSkeleton-root').length).toBeGreaterThan(0);
      expect(shapesOutsideHiddenArea(container)).toHaveLength(0);
    });

    it('announces only the label, not the title', () => {
      render(<ChplLoadingSection title="Real World Testing" label="Loading Real World Testing" />);
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading Real World Testing$/);
    });

    it('keeps a table without headers in a skeleton card inside the real card', () => {
      const { container } = render(<ChplLoadingSection title="Direct Review Activities" variant="table" columns={5} rows={3} />);
      expect(container.querySelectorAll('thead th')).toHaveLength(5);
      expect(container.querySelector('.MuiTableContainer-root.MuiPaper-root')).toBeNull();
    });
  });

  describe('with form field labels', () => {
    it('renders each label as real text over a shape for its input', () => {
      const { container } = render(<ChplLoadingSection variant="form" title="Edit" fields={['Reason', 'Date']} />);
      expect(screen.getByText('Reason')).toBeInTheDocument();
      expect(screen.getByText('Date')).toBeInTheDocument();
      expect(container.querySelectorAll('.MuiSkeleton-text')).toHaveLength(0);
      expect(container.querySelectorAll('.MuiSkeleton-rectangular')).toHaveLength(2);
    });

    it('announces only the label, even without a real title', () => {
      render(<ChplLoadingSection variant="form" title={false} fields={['Reason']} label="Loading form" />);
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading form$/);
    });
  });

  describe('with table headers', () => {
    it('renders the real column headers in a real Paper inside the real card', () => {
      const { container } = render(<ChplLoadingSection title="Access Insights" variant="table" headers={['Insights Period', 'Status']} rows={3} />);
      expect([...container.querySelectorAll('thead th')].map((cell) => cell.textContent)).toEqual(['Insights Period', 'Status']);
      expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
      expect(container.querySelector('.MuiTableContainer-root.MuiPaper-root')).not.toBeNull();
    });
  });

  it('has no status of its own when announce is false', () => {
    render(<ChplLoadingSection title="Users" announce={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

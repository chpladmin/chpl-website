import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplLoadingTable from './loading-table';

const headerCells = (container) => container.querySelectorAll('thead th');
const bodyRows = (container) => container.querySelectorAll('tbody tr');

describe('ChplLoadingTable', () => {
  describe('without column headers', () => {
    it('draws the header row as shapes, one per column', () => {
      const { container } = render(<ChplLoadingTable columns={3} rows={2} showControls={false} />);
      expect(headerCells(container)).toHaveLength(3);
      headerCells(container).forEach((cell) => {
        expect(cell).toHaveTextContent('');
        expect(cell.querySelector('.MuiSkeleton-root')).not.toBeNull();
      });
      expect(bodyRows(container)).toHaveLength(2);
    });

    it('frames the table in a skeleton card, not a real Paper', () => {
      const { container } = render(<ChplLoadingTable columns={3} showControls={false} />);
      expect(container.querySelector('.MuiPaper-root')).toBeNull();
    });
  });

  describe('with column headers', () => {
    const headers = ['Name', 'Status', ''];

    it('renders the column headers as real text, one column per header', () => {
      const { container } = render(<ChplLoadingTable headers={headers} rows={2} showControls={false} />);
      expect([...headerCells(container)].map((cell) => cell.textContent)).toEqual(headers);
      expect(screen.getByText('Name').querySelector('.MuiSkeleton-root')).toBeNull();
      bodyRows(container).forEach((row) => {
        expect(row.querySelectorAll('td')).toHaveLength(3);
        expect(row.querySelectorAll('.MuiSkeleton-root')).toHaveLength(3);
      });
    });

    it('keeps the real Paper around the table when framed', () => {
      const { container } = render(<ChplLoadingTable headers={headers} showControls={false} />);
      expect(container.querySelector('.MuiTableContainer-root.MuiPaper-root')).not.toBeNull();
    });

    it('draws icon columns as circles and the rest as text', () => {
      const { container } = render(<ChplLoadingTable headers={headers} cellVariants={['text', 'icon']} rows={2} showControls={false} />);
      bodyRows(container).forEach((row) => {
        const cells = row.querySelectorAll('td');
        expect(cells[0].querySelector('.MuiSkeleton-text')).not.toBeNull();
        expect(cells[1].querySelector('.MuiSkeleton-circular')).not.toBeNull();
        expect(cells[2].querySelector('.MuiSkeleton-text')).not.toBeNull();
      });
    });

    it('draws button and checkbox columns as rectangles and two-line columns as 2 text shapes', () => {
      const { container } = render(<ChplLoadingTable headers={headers} cellVariants={['button', 'twoLines', 'checkbox']} rows={2} showControls={false} />);
      bodyRows(container).forEach((row) => {
        const cells = row.querySelectorAll('td');
        expect(cells[0].querySelector('.MuiSkeleton-rectangular')).toHaveStyle({ width: '150px' });
        expect(cells[1].querySelectorAll('.MuiSkeleton-text')).toHaveLength(2);
        expect(cells[2].querySelector('.MuiSkeleton-rectangular')).toHaveStyle({ width: '18px' });
      });
    });

    it('has no frame when it sits inside another card', () => {
      const { container } = render(<ChplLoadingTable headers={headers} framed={false} showControls={false} />);
      expect(container.querySelector('.MuiPaper-root')).toBeNull();
    });
  });
});

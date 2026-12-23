import React from 'react';
import { render, screen } from '@testing-library/react';

import ChplIcsFamily from './ics-family';

import { useFetchIcsFamilyData } from 'api/listing';

jest.mock('react-cytoscapejs', () => ({
  __esModule: true,
  default: () => <div>ICS diagram</div>,
}));

jest.mock('api/listing', () => ({
  useFetchIcsFamilyData: jest.fn(),
}));

jest.mock('shared/contexts', () => ({
  useAnalyticsContext: () => ({ analytics: {} }),
}));

const query = (overrides) => ({
  data: undefined,
  isLoading: false,
  isSuccess: false,
  ...overrides,
});

const relative = {
  id: 2,
  chplProductNumber: '15.04.04.2002.Rel.01.00.1.200101',
  developer: { id: 3, name: 'Related Developer' },
  product: { name: 'Related Product' },
  version: { name: '1.0' },
  certificationStatus: { name: 'Active' },
  parents: [],
  children: [],
};

describe('the ICS relationships diagram', () => {
  it('draws nothing while the relationships load', () => {
    useFetchIcsFamilyData.mockReturnValue(query({ isLoading: true }));
    const { container } = render(<ChplIcsFamily id={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the diagram once the relationships arrive', () => {
    useFetchIcsFamilyData.mockReturnValue(query({ data: [relative], isSuccess: true }));
    render(<ChplIcsFamily id={1} />);
    expect(screen.getByText('ICS diagram')).toBeInTheDocument();
    expect(screen.getByText(/Select a Certified Product to the right/)).toBeInTheDocument();
  });

  it('says so when the relationships fail to load', () => {
    useFetchIcsFamilyData.mockReturnValue(query({}));
    render(<ChplIcsFamily id={1} />);
    expect(screen.getByText('Error')).toBeInTheDocument();
  });
});

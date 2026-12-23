import React from 'react';
import { render, screen, within } from '@testing-library/react';

import ChplListingLoading from './listing-loading';

import { ChplListingInformationLoading } from 'components/listing/details/listing-information/listing-information';

describe('the Listing page skeleton', () => {
  beforeEach(() => {
    render(<ChplListingLoading />);
  });

  it('announces only the page loading', () => {
    expect(screen.getAllByRole('status', { hidden: true })).toHaveLength(1);
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent(/^Loading listing/);
  });

  it('shows the real navigation, with SED and without G1/G2', () => {
    // The navigation items are drawn as presentation-only buttons, so nothing takes focus
    expect([...document.querySelectorAll('.MuiButton-root[role="presentation"]')].map((item) => item.textContent))
      .toEqual(['Listing Information', 'Certification Criteria', 'Clinical Quality Measures', 'Safety Enhanced Design (SED)', 'Compliance Activities', 'Additional Information']);
    expect(screen.queryByText('G1/G2 Measures')).not.toBeInTheDocument();
  });

  it('has nothing to press or type into', () => {
    expect(screen.queryAllByRole('button', { hidden: true }).filter((button) => !button.disabled)).toEqual([]);
    expect(screen.queryAllByRole('textbox', { hidden: true }).filter((input) => !input.disabled)).toEqual([]);
  });

  it('shows the real section titles and Listing Information labels', () => {
    expect(screen.getAllByRole('heading', { level: 2, hidden: true }).map((h) => h.textContent))
      .toEqual(['Listing Information', 'Certification Criteria', 'Clinical Quality Measures', 'Safety Enhanced Design (SED)', 'Compliance Activities', 'Additional Information']);
    expect(screen.getByText('CHPL Product Number:')).toBeInTheDocument();
    expect(screen.getByText('ONC-ACB Certification ID:')).toBeInTheDocument();
    expect(screen.queryByText('Previous CHPL Product Numbers:')).not.toBeInTheDocument();
    ['Developer:', 'Developer Website:', 'Self-Developer:', 'Address:', 'Contact:']
      .forEach((label) => expect(screen.getByText(label)).toBeInTheDocument());
    expect(screen.getByText('Conditions and Maintenance of Certification')).toBeInTheDocument();
  });

  it('shows the CQM note and table headers, without the (c)(4) column', () => {
    const cqms = screen.getByRole('heading', { level: 2, name: 'Clinical Quality Measures', hidden: true }).closest('.MuiCard-root');
    expect(within(cqms).getByText(/^Note 170.315 \(c\)\(3\) has two versions/)).toBeInTheDocument();
    expect(within(cqms).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent))
      .toEqual(['Version', 'Quality Measure', '170.315 (c)(1)', '170.315 (c)(2)', '170.315 (c)(3)']);
  });

  it('shows the SED table headers, as the section looks with hti-5-erd on', () => {
    const sed = screen.getByRole('heading', { level: 2, name: 'Safety Enhanced Design (SED)', hidden: true }).closest('.MuiCard-root');
    expect(within(sed).getAllByRole('columnheader', { hidden: true }).map((cell) => cell.textContent))
      .toEqual(['Certification Criteria', 'UCD Process']);
    expect(within(sed).getAllByRole('row', { hidden: true })).toHaveLength(2);
    expect(within(sed).queryByText('SED Summary')).not.toBeInTheDocument();
  });

  it('shows the three compliance activity titles', () => {
    ['Inherited Certified Status Surveillance Activities', 'Surveillance Activities', 'Direct Review Activities']
      .forEach((title) => expect(screen.getByText(title)).toBeInTheDocument());
  });

  it('shows the additional information cards, without an ICS family', () => {
    expect(screen.getByText('Certification History')).toBeInTheDocument();
    expect(screen.getByText('Inherited Certified Status (ICS):')).toBeInTheDocument();
    expect(screen.queryByText('Inherits From:')).not.toBeInTheDocument();
    expect(screen.getByText('Estimated Number of Promoting Interoperability Users')).toBeInTheDocument();
  });

  it('shows the subscribe card with its field and button disabled', () => {
    expect(screen.getByText('Want Updates?')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { hidden: true })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Subscribe', hidden: true })).toBeDisabled();
  });
});

describe('the Listing Information skeleton', () => {
  it('announces its own loading when used on its own', () => {
    render(<ChplListingInformationLoading />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading listing information$/);
    expect(within(screen.getByText('Developer').closest('.MuiCard-root')).getByText('Developer:')).toBeInTheDocument();
  });
});

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ChplCompareUploadedAndSystemDevelopers from './compare-uploaded-and-system-developers';
import ChplConfirmDeveloper from './confirm-developer';
import ChplConfirmListings from './confirm-listings';
import ChplConfirmProduct from './confirm-product';
import ChplConfirmStepLoading from './confirm-step-loading';

import { useFetchDevelopers } from 'api/developer';
import {
  useFetchPendingListing,
  useFetchPendingListings,
  useFetchUploadedDeveloper,
  useRejectPendingListing,
} from 'api/pending-listings';
import { useFetchProductsByDeveloper } from 'api/product';

jest.mock('api/developer', () => ({
  useFetchDevelopers: jest.fn(),
}));
jest.mock('api/pending-listings', () => ({
  useFetchPendingListing: jest.fn(),
  useFetchPendingListings: jest.fn(),
  useFetchUploadedDeveloper: jest.fn(),
  useRejectPendingListing: jest.fn(),
}));
jest.mock('api/product', () => ({
  useFetchProductsByDeveloper: jest.fn(),
}));
jest.mock('components/action-bar/action-bar-messages', () => () => null);
jest.mock('notistack', () => ({
  useSnackbar: () => ({ enqueueSnackbar: jest.fn() }),
}));

// react-query v4: a query that has not fetched yet is isLoading, and stays so
// while it is disabled; isInitialLoading is only true while it is fetching
const query = (state) => ({
  data: undefined,
  isInitialLoading: false,
  isLoading: false,
  isSuccess: false,
  ...state,
});

const pendingListing = {
  id: 1,
  chplProductNumber: '15.04.04.1234.ABCD.01.00.1.240101',
  developer: 'A Developer',
  product: 'A Product',
  version: '1.0',
  certificationDate: 1704067200000,
  status: 'UPLOAD_SUCCESS',
  errorCount: 0,
  warningCount: 0,
};

describe('the queue of listings to confirm', () => {
  beforeEach(() => {
    useFetchPendingListing.mockReturnValue(query({}));
    useRejectPendingListing.mockReturnValue({ mutate: jest.fn() });
  });

  it('shows the skeleton, not "No products currently in queue", while the queue loads', () => {
    useFetchPendingListings.mockReturnValue(query({ isLoading: true }));
    render(<ChplConfirmListings onProcess={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Loading products in the process of upload$/);
    expect(screen.queryByText('No products currently in queue')).not.toBeInTheDocument();
  });

  it('shows the real page header, Reject selected button and column headers in the skeleton', () => {
    useFetchPendingListings.mockReturnValue(query({ isLoading: true }));
    render(<ChplConfirmListings onProcess={jest.fn()} />);
    expect(screen.getByRole('heading', { name: 'View Products in the process of upload' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject selected' })).toBeDisabled();
    ['CHPL Product Number', 'Developer', 'Product', 'Version', 'Certification Date', 'Status']
      .forEach((header) => expect(screen.getByRole('columnheader', { name: header })).toBeInTheDocument());
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('still says the queue is empty once it loads with nothing in it', () => {
    useFetchPendingListings.mockReturnValue(query({ data: [], isSuccess: true }));
    render(<ChplConfirmListings onProcess={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('No products currently in queue')).toBeInTheDocument();
  });

  it('shows the queue once it arrives', () => {
    useFetchPendingListings.mockReturnValue(query({ data: [pendingListing], isSuccess: true }));
    render(<ChplConfirmListings onProcess={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText(pendingListing.chplProductNumber)).toBeInTheDocument();
  });
});

describe('the developer step', () => {
  const developer = { id: 2, name: 'Existing Developer' };

  it('shows the skeleton while the developers load', () => {
    useFetchDevelopers.mockReturnValue(query({ isLoading: true }));
    render(<ChplConfirmDeveloper developer={developer} listing={{}} dispatch={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading developers');
  });

  it('offers the developers once they arrive', () => {
    useFetchDevelopers.mockReturnValue(query({ data: [developer], isSuccess: true }));
    render(<ChplConfirmDeveloper developer={developer} listing={{}} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Existing Developers')).toBeInTheDocument();
  });

  it('does not stay on the skeleton when there are no developers', () => {
    useFetchDevelopers.mockReturnValue(query({ data: [], isSuccess: true }));
    render(<ChplConfirmDeveloper developer={{}} listing={{}} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Create A New Developer')).toBeInTheDocument();
  });

  it('does not stay on the skeleton when every developer is deleted', () => {
    useFetchDevelopers.mockReturnValue(query({ data: [{ ...developer, deleted: true }], isSuccess: true }));
    render(<ChplConfirmDeveloper developer={{}} listing={{}} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Create A New Developer')).toBeInTheDocument();
  });
});

describe('the product step', () => {
  it('shows the skeleton while the developer\'s products load', () => {
    useFetchProductsByDeveloper.mockReturnValue(query({ isInitialLoading: true, isLoading: true }));
    render(<ChplConfirmProduct developer={{ id: 2 }} product={{ id: 3, name: 'A Product' }} dispatch={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading products');
  });

  it('does not wait on the products of a developer that is new', () => {
    useFetchProductsByDeveloper.mockReturnValue(query({ isLoading: true }));
    render(<ChplConfirmProduct developer={{}} product={{ name: 'A Product' }} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Create A New Product')).toBeInTheDocument();
  });

  it('opens on the select once the products arrive', () => {
    const product = { id: 3, name: 'A Product' };
    useFetchProductsByDeveloper.mockReturnValue(query({ data: { products: [product] }, isSuccess: true }));
    render(<ChplConfirmProduct developer={{ id: 2 }} product={product} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Select An Existing Product')).toBeInTheDocument();
  });
});

describe('comparing the uploaded developer', () => {
  const listing = { id: 1, developer: { name: 'Existing Developer' } };

  it('shows the skeleton while the uploaded developer loads', () => {
    useFetchUploadedDeveloper.mockReturnValue(query({ isLoading: true }));
    render(<ChplCompareUploadedAndSystemDevelopers listing={listing} dispatch={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Loading uploaded developer$/);
  });

  it('shows the real card, headers and field names in the skeleton, with the close button disabled', () => {
    useFetchUploadedDeveloper.mockReturnValue(query({ isLoading: true }));
    render(<ChplCompareUploadedAndSystemDevelopers listing={listing} dispatch={jest.fn()} />);
    expect(screen.getByText('Compare Information')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Existing Developer' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Uploaded Developer' })).toBeInTheDocument();
    ['Developer Name', 'Website', 'Self-Developer', 'Line 1', 'Line 2', 'City', 'State', 'Zip', 'Country', 'Contact', 'Title', 'Email', 'Phone']
      .forEach((label) => expect(screen.getByRole('cell', { name: label })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Close the comparison' })).toBeDisabled();
  });

  it('shows the comparison once it arrives', () => {
    useFetchUploadedDeveloper.mockReturnValue(query({ data: { name: 'Uploaded Name' }, isSuccess: true }));
    render(<ChplCompareUploadedAndSystemDevelopers listing={listing} dispatch={jest.fn()} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Uploaded Name')).toBeInTheDocument();
  });

  it('shows each pair of values and highlights only the rows that differ', () => {
    const system = {
      name: 'Same Name',
      website: 'https://existing.example',
      selfDeveloper: true,
      address: { line1: '1 Main St', city: 'Springfield' },
      contact: { fullName: 'Contact Person', email: 'same@example.com' },
    };
    const uploaded = {
      name: 'Same Name',
      website: 'https://uploaded.example',
      selfDeveloper: null,
      address: { line1: '1 Main St', city: 'Shelbyville' },
      contact: { fullName: 'Contact Person', email: 'same@example.com' },
    };
    useFetchUploadedDeveloper.mockReturnValue(query({ data: uploaded, isSuccess: true }));
    render(<ChplCompareUploadedAndSystemDevelopers listing={{ id: 1, developer: system }} dispatch={jest.fn()} />);
    const row = (label) => screen.getByRole('cell', { name: label }).closest('tr');
    expect(row('Developer Name')).toHaveTextContent(/^Developer NameSame NameSame Name$/);
    expect(row('Self-Developer')).toHaveTextContent(/^Self-DeveloperYes$/);
    ['Developer Name', 'Line 1', 'Line 2', 'Contact', 'Email'].forEach((label) => {
      expect(row(label)).not.toHaveStyle({ backgroundColor: '#e6ea0b20' });
    });
    ['Website', 'Self-Developer', 'City'].forEach((label) => {
      expect(row(label)).toHaveStyle({ backgroundColor: '#e6ea0b20' });
    });
  });

  it('closes the comparison from its close button', () => {
    const dispatch = jest.fn();
    useFetchUploadedDeveloper.mockReturnValue(query({ data: { name: 'Uploaded Name' }, isSuccess: true }));
    render(<ChplCompareUploadedAndSystemDevelopers listing={listing} dispatch={dispatch} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close the comparison' }));
    expect(dispatch).toHaveBeenCalled();
  });
});

describe('the skeleton of a confirm step', () => {
  it('shows the real choices, card title and inputs, all disabled', () => {
    render(<ChplConfirmStepLoading entity="developer" label="Loading developers" />);
    expect(screen.getByRole('status')).toHaveTextContent(/^Loading developers$/);
    expect(screen.getByRole('button', { name: 'Choose A Developer To Use' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create a developer' })).toBeDisabled();
    expect(screen.getByText('Existing Developers')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Compare with uploaded information/ })).toBeDisabled();
  });

  it('keeps the Developer create form as shapes', () => {
    render(<ChplConfirmStepLoading entity="developer" isCreating />);
    expect(screen.getByText('Create A New Developer')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows the one-field create form of the Product step, disabled', () => {
    render(<ChplConfirmStepLoading entity="product" isCreating announce={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Create A New Product')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Product Name' })).toBeDisabled();
  });

  it('uses the Version step\'s own wording', () => {
    render(<ChplConfirmStepLoading entity="version" />);
    expect(screen.getByText('Choose A Version To Use')).toBeInTheDocument();
    expect(screen.getByText('Create A Version')).toBeInTheDocument();
    expect(screen.getByText('Existing Versions')).toBeInTheDocument();
  });

  it('draws the disabled select without a console error', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<ChplConfirmStepLoading entity="developer" />);
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });
});

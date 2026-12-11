import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';

import ChplDownloadListings from './download-listings';

import { FlagContext, UserContext } from 'shared/contexts';

jest.mock('api/standards', () => ({
  useFetchSvaps: () => ({ isLoading: true, isSuccess: false }),
}));

const renderDownload = () => {
  render(
    <FlagContext.Provider value={{ hti5ErdIsOn: true }}>
      <UserContext.Provider value={{ hasAnyRole: () => false }}>
        <ChplDownloadListings toggled={['riskManagementSummaryInformation']} />
      </UserContext.Provider>
    </FlagContext.Provider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /select columns to download/i }));
};

describe('the listings download with hti5ErdIsOn', () => {
  it('does not offer Risk Management Summary Information as a column', () => {
    renderDownload();

    expect(screen.getByRole('menuitem', { name: /Real World Testing/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Risk Management Summary Information/ })).not.toBeInTheDocument();
  });
});

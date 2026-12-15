import React from 'react';
import { render } from '@testing-library/react';

import ChplDecisionSupportInterventionsSearchPage from './decision-support-interventions';

import { FilterProvider } from 'components/filter';
import { FlagContext } from 'shared/contexts';

// A function declaration, so it is hoisted along with the jest.mock calls that use it
function mockLoading() {
  return { isLoading: true, isSuccess: false };
}
jest.mock('api/acbs', () => ({ useFetchAcbs: mockLoading }));
jest.mock('api/standards', () => ({ useFetchCriteria: mockLoading }));
jest.mock('./decision-support-interventions-view', () => () => null);
// Only the filters the page builds are under test, so the provider just records them
jest.mock('components/filter', () => ({
  ...jest.requireActual('components/filter'),
  FilterProvider: jest.fn(() => null),
}));

describe('the Decision Support Interventions filters with hti5ErdIsOn', () => {
  it('does not offer the Risk Management Summary Information filter', () => {
    render(
      <FlagContext.Provider value={{ hti5ErdIsOn: true }}>
        <ChplDecisionSupportInterventionsSearchPage />
      </FlagContext.Provider>,
    );
    const { filters } = FilterProvider.mock.calls[FilterProvider.mock.calls.length - 1][0];

    expect(filters.map((filter) => filter.key)).not.toContain('riskManagementSummaryInformationOptions');
    expect(filters.map((filter) => filter.key)).toContain('certificationStatuses');
  });
});

import React, { useContext } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import { number, oneOfType, string } from 'prop-types';

import { ChplAttestationsViewLoading } from 'components/attestation/attestations-view';
import { ChplChangeRequestsResultsLoading } from 'components/change-request/change-requests-view';
import { ChplDeveloperViewLoading } from 'components/developer/developer-view';
import { ChplDirectReviewsLoading } from 'components/direct-reviews/direct-reviews';
import { ChplFilterSearchBarLoading } from 'components/filter/filter-search-bar';
import { ChplInsightsViewLoading } from 'components/insights/insights-view';
import { ChplProductsViewLoading } from 'components/products/products-view';
import { ChplRealWorldTestingViewLoading } from 'components/real-world-testing/real-world-testing-view';
import { ChplSbulsViewLoading } from 'components/sbul/sbuls-view';
import { ChplUsersViewLoading } from 'components/user/users-view';
import { ChplLoadingPage } from 'components/util';
import { FlagContext, UserContext } from 'shared/contexts';
import { theme } from 'themes';

// Same layout as the loaded developer page (developer-view.jsx)
const loadingStyles = {
  mainContent: {
    display: 'flex',
    flexDirection: 'row',
    paddingTop: '16px',
    gap: '32px',
    minHeight: 'calc(100vh - 290px)',
    [theme.breakpoints.down('lg')]: {
      flexDirection: 'column',
    },
  },
  lefthandContainer: {
    width: '33%',
    minWidth: '33%',
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
    [theme.breakpoints.down('lg')]: {
      width: '100%',
      minWidth: '100%',
    },
  },
  righthandColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
    width: '100%',
  },
  changeRequests: {
    overflow: 'visible',
  },
};

// Shows each card to the users who see it on the loaded page, assuming an
// active developer, since its status isn't known until it loads. ChplLoadingPage
// hides its body from assistive technology, so the cards' links render as text
function ChplDeveloperLoading({ id }) {
  const { hasAnyRole, hasAuthorityOn } = useContext(UserContext);
  const { demographicChangeRequestIsOn, insightsDisplayIsOn, sbulChangeRequestIsOn } = useContext(FlagContext);
  const isAdminOrOnc = hasAnyRole(['chpl-admin', 'chpl-onc']);
  const isAcb = hasAnyRole(['chpl-onc-acb']);
  const isOwnDeveloper = hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: Number(id) });

  return (
    <ChplLoadingPage label="Loading developer">
      <Box sx={loadingStyles.mainContent}>
        <Box sx={loadingStyles.lefthandContainer}>
          <ChplDeveloperViewLoading
            canEdit={isAdminOrOnc || isAcb}
            canJoin={isAdminOrOnc}
            canSplit={isAdminOrOnc || isAcb}
            canSubmitDemographics={isOwnDeveloper && demographicChangeRequestIsOn}
          />
          <ChplAttestationsViewLoading
            announce={false}
            canSeeDetails={isAdminOrOnc || isAcb || isOwnDeveloper}
            canSubmit={isOwnDeveloper}
            linksAsText
          />
          <ChplRealWorldTestingViewLoading announce={false} />
          { insightsDisplayIsOn
            && <ChplInsightsViewLoading announce={false} canSubmit={isOwnDeveloper} linksAsText />}
          <ChplSbulsViewLoading announce={false} canSubmit={isOwnDeveloper && sbulChangeRequestIsOn} linksAsText />
        </Box>
        <Box sx={loadingStyles.righthandColumn}>
          { isOwnDeveloper
            && (
              <Card sx={loadingStyles.changeRequests}>
                <CardHeader title="Change Requests" />
                <CardContent>
                  <ChplFilterSearchBarLoading announce={false} hideSearchTerm />
                  <ChplChangeRequestsResultsLoading announce={false} isDeveloper />
                </CardContent>
              </Card>
            )}
          <ChplDirectReviewsLoading announce={false} />
          <ChplProductsViewLoading announce={false} />
          { (isAdminOrOnc || isAcb || isOwnDeveloper)
            && <ChplUsersViewLoading announce={false} />}
        </Box>
      </Box>
    </ChplLoadingPage>
  );
}

export default ChplDeveloperLoading;

ChplDeveloperLoading.propTypes = {
  id: oneOfType([number, string]).isRequired,
};

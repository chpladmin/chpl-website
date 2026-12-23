import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Skeleton,
  Typography,
} from '@mui/material';
import PlayCircleFilledWhiteOutlinedIcon from '@mui/icons-material/PlayCircleFilledWhiteOutlined';
import { useSelector } from 'react-redux';
import { arrayOf, bool, func } from 'prop-types';

import ChplDirectReviews from './direct-reviews';
import ChplSurveillance from './surveillance';

import { ListingContext, UserContext } from 'shared/contexts';
import { directReview as directReviewPropType, surveillance as surveillancePropType } from 'shared/prop-types';
import { palette } from 'themes';

const isIcs = (req) => {
  if (!req.requirementType) { return false; } // req created before ICS type existed
  return req.requirementType.requirementGroupType.name === 'Inherited Certified Status';
};

const loadingStyles = {
  // A collapsed surveillance or direct review accordion
  activity: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    minHeight: '60px',
    padding: '12px',
    marginBottom: '4px',
    borderRadius: '4px',
    border: `.5px solid ${palette.skeletonBorder}`,
  },
  title: {
    flex: 1,
  },
  action: {
    borderRadius: '4px',
    flexShrink: 0,
  },
};

const loadingActivities = [
  'Inherited Certified Status Surveillance Activities',
  'Surveillance Activities',
  'Direct Review Activities',
];

function ChplComplianceLoading() {
  return (
    <>
      { loadingActivities.map((activity) => (
        <Box key={activity} sx={loadingStyles.activity}>
          <Typography sx={loadingStyles.title}>{ activity }</Typography>
          <Skeleton variant="text" width="72px" height="24px" />
          <Skeleton variant="rectangular" width="130px" height="36px" sx={loadingStyles.action} />
        </Box>
      ))}
    </>
  );
}

function ChplCompliance({
  directReviews,
  directReviewsAvailable, surveillance:
  initialSurveillance,
  dispatch = () => {},
}) {
  const user = useSelector((state) => state.userInfo.user);
  const { listing } = useContext(ListingContext);
  const { hasAnyRole } = useContext(UserContext);
  const [surveillance, setSurveillance] = useState([]);
  const [icsSurveillance, setIcsSurveillance] = useState([]);

  useEffect(() => {
    setSurveillance(initialSurveillance.filter((surv) => surv.requirements.some((req) => !isIcs(req))));
    setIcsSurveillance(initialSurveillance.filter((surv) => surv.requirements.every(isIcs)));
  }, [initialSurveillance]);

  const canManageSurveillance = () => {
    if (hasAnyRole(['chpl-admin'])) { return true; }
    if (listing.edition !== null && listing.edition.name !== '2015') { return false; }
    if (hasAnyRole(['chpl-onc-acb']) && user.organizations.some((o) => o.id === listing.certifyingBody.id)) { return true; }
    return false;
  };

  return (
    <>
      { canManageSurveillance()
        && (
          <Box
            sx={{
              mb: 4,
              display: 'flex',
              justifyContent: 'flex-end',
            }}
          >
            <Button
              variant="outlined"
              color="primary"
              onClick={() => dispatch({ action: 'edit', payload: {} })}
              endIcon={<PlayCircleFilledWhiteOutlinedIcon color="primary" />}
            >
              Initiate Surveillance
            </Button>
          </Box>
        )}
      <ChplSurveillance surveillance={icsSurveillance} ics dispatch={dispatch} />
      <ChplSurveillance surveillance={surveillance} dispatch={dispatch} />
      <ChplDirectReviews directReviews={directReviews} directReviewsAvailable={directReviewsAvailable} />
    </>
  );
}

export default ChplCompliance;
export { ChplComplianceLoading };

ChplCompliance.propTypes = {
  directReviews: arrayOf(directReviewPropType).isRequired,
  directReviewsAvailable: bool.isRequired,
  surveillance: arrayOf(surveillancePropType).isRequired,
  dispatch: func,
};

import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  FormControlLabel,
  Skeleton,
  Switch,
  Typography,
} from '@mui/material';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import BookOutlinedIcon from '@mui/icons-material/BookOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import NotesOutlinedIcon from '@mui/icons-material/NotesOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import TouchAppOutlinedIcon from '@mui/icons-material/TouchAppOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { bool, func } from 'prop-types';

import ChplAdditionalInformation, { ChplAdditionalInformationLoading } from 'components/listing/details/additional-information/additional-information';
import ChplCompliance, { ChplComplianceLoading } from 'components/listing/details/compliance/compliance';
import ChplCqms, { ChplCqmsLoading } from 'components/listing/details/cqms/cqms';
import ChplCriteria, { ChplCriteriaLoading } from 'components/listing/details/criteria/criteria';
import ChplG1G2 from 'components/listing/details/g1g2/g1g2';
import ChplListingInformation, { ChplListingInformationLoading } from 'components/listing/details/listing-information/listing-information';
import ChplSed, { ChplSedLoading } from 'components/listing/details/sed/sed';
import ChplSubscribe, { ChplSubscribeLoading } from 'components/subscriptions/subscribe';
import { InternalScrollButton } from 'components/util';
import { internalScrollButtonStyles } from 'components/util/internal-scroll-button';
import { eventTrack } from 'services/analytics.service';
import { isListingActive } from 'services/listing.service';
import { useAnalyticsContext, FlagContext } from 'shared/contexts';
import { listing as listingPropType } from 'shared/prop-types';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  navigation: {
    backgroundColor: palette.white,
    display: 'flex',
    flexDirection: 'row',
    position: 'sticky',
    top: '0',
    zIndex: '1299',
    gap: '16px',
    borderRadius: '4px',
    overflowX: 'scroll',
    boxShadow: 'rgb(149 157 165 / 50%) 0px 4px 16px',
    border: `.5px solid ${palette.divider}`,
    [theme.breakpoints.up('md')]: {
      display: 'flex',
      overflowX: 'hidden',
      position: 'initial',
      flexDirection: 'column',
      zIndex: '0',
    },
  },
  menuContainer: {
    display: 'flex',
    flexDirection: 'row',
    overflowX: 'visible',
    [theme.breakpoints.up('md')]: {
      display: 'flex',
      flexDirection: 'column',
    },
  },
  menuItems: {
    display: 'flex',
    padding: 0,
    justifyContent: 'space-between',
    '&.Mui-disabled': {
      color: palette.black,
      backgroundColor: palette.background,
      fontWeight: 600,
    },
  },
  content: {
    display: 'grid',
    flexDirection: 'column',
    gridTemplateColumns: '1fr',
    gridGap: '16px',
  },
  sectionHeader: {
    display: 'flex',
    flexDirection: 'column',
    alignContent: 'center',
    padding: '16px',
    backgroundColor: palette.secondary,
    borderBottom: `.5px solid ${palette.divider}`,
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
  },
  sectionHeaderText: {
    fontSize: '1.5em !important',
    fontWeight: '600 !important',
  },
  leftSideContent: {
    display: 'flex',
    flexDirection: 'column',
    position: 'sticky',
    top: '0',
    gap: '16px',
    zIndex: 300,
    [theme.breakpoints.up('md')]: {
      top: '0',
    },
  },
  subscribe: {
    boxShadow: 'rgb(149 157 165 / 50%) 0px 4px 16px',
    borderRadius: '8px',
    display: 'none',
    [theme.breakpoints.up('md')]: {
      display: 'inherit',
    },
  },
};

const loadingStyles = {
  navigationItem: {
    ...internalScrollButtonStyles.noButtonWrap,
    pointerEvents: 'none',
  },
  sectionControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
};

// G1/G2 is left out: the section is being retired
const loadingNavigation = [
  ['Listing Information', NotesOutlinedIcon],
  ['Certification Criteria', BookOutlinedIcon],
  ['Clinical Quality Measures', DoneAllOutlinedIcon],
  ['Safety Enhanced Design (SED)', TouchAppOutlinedIcon],
  ['Compliance Activities', SecurityOutlinedIcon],
  ['Additional Information', InfoOutlinedIcon],
];

const renderLoadingSection = (title, controls, body) => (
  <Card>
    <Box sx={styles.sectionHeader}>
      <Typography sx={styles.sectionHeaderText} variant="h2">{ title }</Typography>
      { controls
        && (
          <Box sx={loadingStyles.sectionControls}>
            <Skeleton variant="rounded" width="34px" height="20px" />
            <Skeleton variant="text" width="160px" height="24px" />
            <Skeleton variant="text" width="64px" height="24px" />
          </Box>
        )}
    </Box>
    <CardContent>
      { body }
    </CardContent>
  </Card>
);

// Goes inside the page's two-column container, as ChplListingView does.
function ChplListingViewLoading() {
  return (
    <>
      <Box sx={styles.leftSideContent}>
        <Box sx={styles.navigation}>
          <Box sx={styles.menuContainer}>
            { loadingNavigation.map(([label, Icon]) => (
              <Box key={label} sx={styles.menuItems}>
                <Button
                  component="div"
                  role="presentation"
                  tabIndex={-1}
                  disableRipple
                  color="primary"
                  sx={loadingStyles.navigationItem}
                >
                  { label }
                  <Icon sx={styles.iconSpacing} />
                </Button>
              </Box>
            ))}
          </Box>
        </Box>
        <Box sx={styles.subscribe}>
          <ChplSubscribeLoading />
        </Box>
      </Box>
      <Box sx={styles.content}>
        { renderLoadingSection('Listing Information', false, <ChplListingInformationLoading announce={false} />) }
        { renderLoadingSection('Certification Criteria', true, <ChplCriteriaLoading />) }
        { renderLoadingSection('Clinical Quality Measures', true, <ChplCqmsLoading />) }
        { renderLoadingSection('Safety Enhanced Design (SED)', false, <ChplSedLoading />) }
        { renderLoadingSection('Compliance Activities', false, <ChplComplianceLoading />) }
        { renderLoadingSection('Additional Information', false, <ChplAdditionalInformationLoading />) }
      </Box>
    </>
  );
}

function ChplListingView({
  isConfirming = false,
  listing: initialListing,
  dispatch = () => {},
}) {
  const { analytics } = useAnalyticsContext();
  const { hti520270101IsOn } = useContext(FlagContext);
  const [canSeeAllCriteria, setCanSeeAllCriteria] = useState(false);
  const [listing, setListing] = useState(undefined);
  const [seeAllCqms, setSeeAllCqms] = useState(false);
  const [seeAllCriteria, setSeeAllCriteria] = useState(false);

  useEffect(() => {
    if (!initialListing) { return; }
    setCanSeeAllCriteria(isListingActive(initialListing));
    setListing(initialListing);
  }, [initialListing]);

  const toggleSeeAllCriteria = () => {
    eventTrack({
      ...analytics,
      event: seeAllCriteria ? 'See only attested Certification Criteria' : 'See all Certification Criteria',
    });
    setSeeAllCriteria(!seeAllCriteria);
  };

  const toggleSeeAllCqms = () => {
    eventTrack({
      ...analytics,
      event: seeAllCqms ? 'See only attested CQMs' : 'See all CQMs',
    });
    setSeeAllCqms(!seeAllCqms);
  };

  const getNavigation = ({
    event,
    id,
    children,
    displayFilter = () => true,
  }) => {
    if (displayFilter(listing)) {
      return (
        <Box
          sx={styles.menuItems}
          key={id}
        >
          <InternalScrollButton
            id={id}
            analytics={{
              ...analytics,
              event,
            }}
          >
            { children }
          </InternalScrollButton>
        </Box>
      );
    }
    return null;
  };

  if (!listing) { return null; }

  const navigationItems = [{
    id: 'listingInformation',
    event: 'Navigate to Listing Information',
    children: (
      <>
        Listing Information
        <NotesOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
  }, {
    id: 'certificationCriteria',
    event: 'Navigate to Certification Criteria',
    children: (
      <>
        Certification Criteria
        <BookOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
  }, {
    id: 'clinicalQualityMeasures',
    event: 'Navigate to Clinical Quality Measures',
    children: (
      <>
        Clinical Quality Measures
        <DoneAllOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
  }, {
    id: 'sed',
    event: 'Navigate to Safety Enhanced Design',
    children: (
      <>
        Safety Enhanced Design (SED)
        <TouchAppOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
    displayFilter: (l) => (l.edition === null || l.edition.name !== '2011'),
  }, {
    id: 'g1g2Measures',
    event: 'Navigate to G1/G2 Measures',
    children: (
      <>
        G1/G2 Measures
        <AssessmentOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
    displayFilter: (l) => (l.edition === null || l.edition.name === '2015') && !hti520270101IsOn,
  }, {
    id: 'compliance',
    event: 'Navigate to Compliance Activities',
    children: (
      <>
        Compliance Activities
        <SecurityOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
  }, {
    id: 'additional',
    event: 'Navigate to Additional Information',
    children: (
      <>
        Additional Information
        <InfoOutlinedIcon sx={styles.iconSpacing} />
      </>
    ),
  }];

  return (
    <>
      { !isConfirming
        && (
          <Box sx={styles.leftSideContent}>
            <Box sx={styles.navigation}>
              <Box sx={styles.menuContainer}>
                { navigationItems.map((item) => getNavigation(item)) }
              </Box>
            </Box>
            <Box sx={styles.subscribe}>
              <ChplSubscribe
                subscribedObjectId={listing.id}
                subscribedObjectTypeId={1}
              />
            </Box>
          </Box>
        )}
      <Box sx={styles.content}>
        <Card>
          <Box component="span" sx={utilStyles.anchorElement}>
            <Box component="span" id="listingInformation" sx={utilStyles.pageAnchor} />
          </Box>
          <Box sx={styles.sectionHeader}>
            <Typography sx={styles.sectionHeaderText} variant="h2">Listing Information</Typography>
          </Box>
          <CardContent>
            <ChplListingInformation
              listing={listing}
            />
          </CardContent>
        </Card>
        <Card>
          <Box component="span" sx={utilStyles.anchorElement}>
            <Box component="span" id="certificationCriteria" sx={utilStyles.pageAnchor} />
          </Box>
          <Box sx={styles.sectionHeader}>
            <Typography sx={styles.sectionHeaderText} variant="h2">Certification Criteria</Typography>
            <div>
              { canSeeAllCriteria
                && (
                  <FormControlLabel
                    control={(
                      <Switch
                        id="see-all-criteria"
                        name="seeAllCriteria"
                        checked={seeAllCriteria}
                        color="primary"
                        onChange={toggleSeeAllCriteria}
                      />
                    )}
                    label="See all Certification Criteria"
                  />
                )}
              (
              {listing.certificationResults.filter((cr) => cr.success).length}
              {' '}
              found)
            </div>
          </Box>
          <CardContent>
            <ChplCriteria
              listing={listing}
              viewAll={seeAllCriteria}
              isConfirming={isConfirming}
            />
          </CardContent>
        </Card>
        <Card>
          <Box component="span" sx={utilStyles.anchorElement}>
            <Box component="span" id="clinicalQualityMeasures" sx={utilStyles.pageAnchor} />
          </Box>
          <Box sx={styles.sectionHeader}>
            <Typography sx={styles.sectionHeaderText} variant="h2">Clinical Quality Measures</Typography>
            <div>
              <FormControlLabel
                control={(
                  <Switch
                    id="see-all-cqms"
                    name="seeAllCqms"
                    color="primary"
                    checked={seeAllCqms}
                    onChange={toggleSeeAllCqms}
                  />
                )}
                label="See all CQMs"
              />
              (
              {listing.cqmResults.filter((cqm) => cqm.success).length}
              {' '}
              found)
            </div>
          </Box>
          <CardContent>
            <ChplCqms
              cqms={listing.cqmResults}
              edition={listing.edition}
              viewAll={seeAllCqms}
            />
          </CardContent>
        </Card>
        {(listing.edition === null || listing.edition.name !== '2011')
         && (
           <Card>
             <Box component="span" sx={utilStyles.anchorElement}>
               <Box component="span" id="sed" sx={utilStyles.pageAnchor} />
             </Box>
             <Box sx={styles.sectionHeader}>
               <Typography sx={styles.sectionHeaderText} variant="h2">Safety Enhanced Design (SED)</Typography>
             </Box>
             <CardContent>
               <ChplSed
                 listing={listing}
               />
             </CardContent>
           </Card>
         )}
        { (listing.edition === null || listing.edition.name === '2015') && !hti520270101IsOn
          && (
            <Card>
              <Box component="span" sx={utilStyles.anchorElement}>
                <Box component="span" id="g1g2Measures" sx={utilStyles.pageAnchor} />
              </Box>
              <Box sx={styles.sectionHeader}>
                <Typography sx={styles.sectionHeaderText} variant="h2">G1/G2 Measures</Typography>
              </Box>
              <CardContent>
                <ChplG1G2
                  measures={listing.measures}
                />
              </CardContent>
            </Card>
          )}
        { !isConfirming
          && (
            <Card>
              <Box component="span" sx={utilStyles.anchorElement}>
                <Box component="span" id="compliance" sx={utilStyles.pageAnchor} />
              </Box>
              <Box sx={styles.sectionHeader}>
                <Typography sx={styles.sectionHeaderText} variant="h2">Compliance Activities</Typography>
              </Box>
              <CardContent>
                <ChplCompliance
                  directReviews={listing.directReviews}
                  directReviewsAvailable={listing.directReviewsAvailable}
                  surveillance={listing.surveillance}
                  dispatch={dispatch}
                />
              </CardContent>
            </Card>
          )}
        <Card>
          <Box component="span" sx={utilStyles.anchorElement}>
            <Box component="span" id="additional" sx={utilStyles.pageAnchor} />
          </Box>
          <Box sx={styles.sectionHeader}>
            <Typography sx={styles.sectionHeaderText} variant="h2">Additional Information</Typography>
          </Box>
          <CardContent>
            <ChplAdditionalInformation
              listing={listing}
              isConfirming={isConfirming}
            />
          </CardContent>
        </Card>
      </Box>
    </>
  );
}

export default ChplListingView;
export { ChplListingViewLoading };

ChplListingView.propTypes = {
  isConfirming: bool,
  listing: listingPropType.isRequired,
  dispatch: func,
};

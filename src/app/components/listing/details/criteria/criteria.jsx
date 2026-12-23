import React, { useContext, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Container,
  Skeleton,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoIcon from '@mui/icons-material/Info';
import { bool, func, number } from 'prop-types';

import ChplCriterion from './criterion';

import { useFetchCriteria } from 'api/standards';
import { ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { sortCriteria } from 'services/criteria.service';
import { jsJoda } from 'services/date-util';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import {
  listing as listingPropType,
  resources as resourceDefinition,
} from 'shared/prop-types';
import { palette } from 'themes';

const styles = {
  infoIconColor: {
    color: '#156dac',
    marginLeft: '4px',
    marginTop: '4px',
  },
  NestedAccordionLevelOne: {
    borderRadius: '4px',
    display: 'grid',
    borderColor: ' #c2c6ca',
    borderWidth: '.5px',
    borderStyle: 'solid',
  },
  NestedAccordionLevelOneSummary: {
    backgroundColor: '#efefef !important',
    borderRadius: '4px',
    borderBottom: '.5px solid #c2c6ca',
  },
};

const loadingStyles = {
  // A collapsed ChplCriterion: its outlined accordion, the check icon, number
  // and title, and the Show Details control on the right
  criterion: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    minHeight: '60px',
    padding: '12px',
    marginBottom: '4px',
    borderRadius: '8px',
    border: `.5px solid ${palette.skeletonBorder}`,
  },
  summary: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flex: 1,
    minWidth: 0,
  },
  action: {
    borderRadius: '4px',
    flexShrink: 0,
  },
};

const titleWidths = ['55%', '40%', '65%', '45%', '60%', '50%'];

function ChplCriteriaLoading({ count = 6 }) {
  return (
    <>
      {[...Array(count)].map((_criterion, idx) => (
        // eslint-disable-next-line react/no-array-index-key
        <Box key={idx} sx={loadingStyles.criterion}>
          <Box sx={loadingStyles.summary}>
            <Skeleton variant="circular" width="35px" height="35px" sx={{ flexShrink: 0 }} />
            <Skeleton variant="text" width="80px" height="32px" sx={{ flexShrink: 0 }} />
            <Skeleton variant="text" width={titleWidths[idx % titleWidths.length]} height="24px" />
          </Box>
          <Skeleton variant="rectangular" width="130px" height="36px" sx={loadingStyles.action} />
        </Box>
      ))}
    </>
  );
}

ChplCriteriaLoading.propTypes = {
  count: number,
};

function ChplCriteria(props) {
  const {
    canEdit = false,
    hasIcs = false,
    isConfirming = false,
    listing,
    resources = {},
    onSave = () => {},
    viewAll = false,
  } = props;
  const { hasAnyRole } = useContext(UserContext);
  const { analytics } = useAnalyticsContext();
  const [criteria, setCriteria] = useState([]);
  const { data, isLoading, isSuccess } = useFetchCriteria({
    activeStartDay: listing.certificationDay,
    activeEndDay: jsJoda.LocalDate.now(),
    certificationEdition: listing.edition?.name,
  });

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    const allCriteria = data.map((c) => ({
      success: false,
      criterion: c,
    }));
    const crits = Array.from([...allCriteria, ...listing.certificationResults]
      .reduce((m, cr) => m.set(cr.criterion.id, cr), new Map())
      .values())
      .map((cr) => ({
        ...cr,
        criterion: {
          ...cr.criterion,
          attributes: data.find((c) => c.id === cr.criterion.id)?.attributes,
        },
      }))
      .sort((a, b) => sortCriteria(a.criterion, b.criterion));
    setCriteria(crits);
  }, [data, isLoading, isSuccess, listing]);

  const handleSave = (criterion) => {
    const updated = criteria.filter((cc) => cc.criterion.id !== criterion.criterion.id);
    updated.push(criterion);
    setCriteria(updated.sort((a, b) => sortCriteria(a.criterion, b.criterion)));
    onSave(updated);
  };

  const handleRemovedChange = (obj, expanded) => {
    eventTrack({
      ...analytics,
      event: expanded ? 'Show Removed Criteria' : 'Hide Removed Criteria',
    });
  };

  const prepareResources = (criterion) => {
    const updated = {
      ...resources,
      testData: { ...resources.testData, data: resources.testData?.data.filter((item) => item.criteria.id === criterion.id) },
      testStandards: { ...resources.testStandards, data: resources.testStandards?.data.filter((item) => item.year === criterion.certificationEdition) },
    };
    return updated;
  };

  if (criteria.length === 0) { return null; }

  return (
    <>
      { criteria.filter((cc) => cc.criterion.status !== 'REMOVED' && (cc.success || viewAll))
        .map((cc) => (
          <ChplCriterion
            key={cc.criterion.id}
            certificationResult={cc}
            canEdit={canEdit}
            hasIcs={hasIcs}
            isConfirming={isConfirming}
            listing={listing}
            onSave={handleSave}
            resources={prepareResources(cc.criterion)}
          />
        ))}
      { (criteria.filter((cc) => cc.criterion.status === 'REMOVED' && (cc.success || viewAll)).length > 0)
        && (
          <div>
            <Accordion
              sx={styles.NestedAccordionLevelOne}
              onChange={handleRemovedChange}
            >
              <AccordionSummary
                sx={styles.NestedAccordionLevelOneSummary}
                expandIcon={<ExpandMoreIcon color="primary" fontSize="large" />}
                id="removed-header"
              >
                Removed Certification Criteria
                <ChplTooltip title="These certification criteria have been removed from the Program.">
                  <InfoIcon sx={styles.infoIconColor} fontSize="medium" />
                </ChplTooltip>
              </AccordionSummary>
              <AccordionDetails>
                <Container maxWidth={false}>
                  { criteria.filter((cc) => cc.criterion.removed && (cc.success || viewAll))
                    .map((cc) => (
                      <ChplCriterion
                        key={cc.criterion.id}
                        certificationResult={cc}
                        canEdit={canEdit && !isConfirming && (cc.success || hasAnyRole(['chpl-admin', 'chpl-onc']))}
                        onSave={handleSave}
                        resources={prepareResources(cc.criterion)}
                        listing={listing}
                        isConfirming={isConfirming}
                      />
                    ))}
                </Container>
              </AccordionDetails>
            </Accordion>
          </div>
        )}
    </>
  );
}

export default ChplCriteria;
export { ChplCriteriaLoading };

ChplCriteria.propTypes = {
  canEdit: bool,
  hasIcs: bool,
  isConfirming: bool,
  listing: listingPropType.isRequired,
  onSave: func,
  resources: resourceDefinition,
  viewAll: bool,
};

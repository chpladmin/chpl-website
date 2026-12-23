import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Dialog,
  DialogContent,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { bool, func } from 'prop-types';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';

import ChplAttestationCreateException from './attestation-create-exception';
import ChplAttestationView from './attestation-view';

import { useFetchAttestations } from 'api/developer';
import { ChplDialogTitle, ChplLink, ChplLoadingTable } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { getDisplayDateFormat } from 'services/date-util';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import { developer as developerPropType } from 'shared/prop-types';
import { utilStyles } from 'themes';

const styles = {
  content: {
    display: 'grid',
    gap: '16px',
  },
};

function ChplAttestationsIntro({ linksAsText = false }) {
  const { analytics } = useAnalyticsContext();

  return (
    <Typography variant="body1">
      Attestations information is displayed here if a health IT developer’s attestation of compliance with the
      {' '}
      { linksAsText
        ? 'Conditions and Maintenance of Certification requirements'
        : (
          <ChplLink
            href="https://www.healthit.gov/topic/certification-ehrs/conditions-maintenance-certification"
            text="Conditions and Maintenance of Certification requirements"
            analytics={{
              ...analytics,
              event: 'Go to Conditions and Maintenance of Certification requirements',
            }}
            external={false}
            inline
          />
        )}
      {' '}
      was submitted. For more information, please visit the
      {' '}
      { linksAsText
        ? 'Attestations Resource Guide'
        : (
          <ChplLink
            href="https://www.healthit.gov/sites/default/files/2022-08/Attestations-Condition-Resource-Guide.pdf"
            text="Attestations Resource Guide"
            analytics={{
              ...analytics,
              event: 'Go to Attestations Resource Guide',
            }}
            external={false}
            inline
          />
        )}
      .
    </Typography>
  );
}

ChplAttestationsIntro.propTypes = {
  linksAsText: bool,
};

function ChplAttestationsSubmitButton({ disabled, onClick = undefined }) {
  return (
    <CardActions>
      <Button
        color="primary"
        id="create-attestation-change-request-button"
        variant="contained"
        onClick={onClick}
        disabled={disabled}
      >
        Submit Attestations
      </Button>
    </CardActions>
  );
}

ChplAttestationsSubmitButton.propTypes = {
  disabled: bool.isRequired,
  onClick: func,
};

// The attestations come with the developer, so this card only waits as part of
// the developer page. It assumes the developer has attestations to list. Set
// `announce` false when an enclosing skeleton already reports the loading status
// to assistive technology, and `linksAsText` when that skeleton hides its content
// from assistive technology, so there's no link to tab to that screen readers
// can't see
function ChplAttestationsViewLoading({
  announce = true, canSeeDetails = false, canSubmit = false, linksAsText = false,
}) {
  return (
    <Box>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading attestations</Box>}
      <Card>
        <CardHeader title="Attestations" />
        <CardContent sx={styles.content}>
          <ChplAttestationsIntro linksAsText={linksAsText} />
          <Box aria-hidden="true">
            <ChplLoadingTable
              headers={canSeeDetails ? ['Attestation Period', 'Status', ''] : ['Attestation Period', 'Status']}
              cellVariants={canSeeDetails ? ['text', 'text', 'icon'] : []}
              rows={2}
              showControls={false}
            />
          </Box>
        </CardContent>
        { canSubmit && <ChplAttestationsSubmitButton disabled /> }
      </Card>
    </Box>
  );
}

ChplAttestationsViewLoading.propTypes = {
  announce: bool,
  canSeeDetails: bool,
  canSubmit: bool,
  linksAsText: bool,
};

function ChplAttestationsView({ developer: initialDeveloper, dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole, hasAuthorityOn } = useContext(UserContext);
  const [activeAttestations, setActiveAttestations] = useState({});
  const [attestationsOpen, setAttestationsOpen] = useState(false);
  const [attestations, setAttestations] = useState([]);
  const [developer, setDeveloper] = useState({});
  const { data: { submittablePeriod = {}, canCreateException = false, attestations: developerAttestations = [] } = {} } = useFetchAttestations({ developer, isAuthenticated: (hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb']) || (hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id }))) });
  const [exceptionPeriod, setExceptionPeriod] = useState(undefined);

  useEffect(() => {
    if (initialDeveloper) {
      setAttestations([...initialDeveloper.attestations].sort((a, b) => (b.attestationPeriod.periodStart < a.attestationPeriod.periodStart ? -1 : 1)));
      setDeveloper(initialDeveloper);
    }
  }, [initialDeveloper]);

  const createAttestationChangeRequest = () => {
    eventTrack({
      ...analytics,
      category: 'Developer', // todo: when the higher component is React, remove this and use the component from above
      label: developer.name, // todo: when the higher component is React, remove this and use the component from above
      event: 'Submit Attestations',
    });
    dispatch('createAttestation');
  };

  const canSeeAttestationData = () => hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb'])
        || (hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id }));

  const canSeeUnsubmittedAttestationData = () => hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb']);

  const closeAttestations = () => setAttestationsOpen(false);

  const handleDispatch = (action) => {
    switch (action) {
      case 'cancel':
        setExceptionPeriod(undefined);
        break;
      case 'saved':
        setExceptionPeriod(undefined);
        break;
        // no default
    }
  };

  const viewAttestations = (selected) => {
    setActiveAttestations(developerAttestations.find((att) => att.id === selected.id));
    setAttestationsOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader title="Attestations" />
        <CardContent sx={styles.content}>
          <>
            <ChplAttestationsIntro />
            { attestations.filter((att) => att.status === 'ATTESTATIONS_SUBMITTED' || canSeeUnsubmittedAttestationData()).length > 0
            && (
              <Card>
                <TableContainer>
                  <Table
                    aria-label="Developer Attestations information"
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell>Attestation Period</TableCell>
                        <TableCell>Status</TableCell>
                        { canSeeAttestationData()
                          && (
                            <TableCell>
                              <Box component="span" sx={utilStyles.srOnly}>View Details</Box>
                            </TableCell>
                          )}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      { attestations
                        .filter((att) => att.status === 'ATTESTATIONS_SUBMITTED' || canSeeUnsubmittedAttestationData())
                        .map((item) => (
                          <TableRow key={item.id ?? item.attestationPeriod.id}>
                            <TableCell>
                              { getDisplayDateFormat(item.attestationPeriod.periodStart) }
                              {' '}
                              to
                              {' '}
                              { getDisplayDateFormat(item.attestationPeriod.periodEnd) }
                            </TableCell>
                            <TableCell>
                              { item.statusText }
                            </TableCell>
                            { canSeeAttestationData()
                              && (
                                <TableCell>
                                  { item.status === 'ATTESTATIONS_SUBMITTED'
                                    ? (
                                      <IconButton
                                        color="primary"
                                        variant="contained"
                                        onClick={() => viewAttestations(item)}
                                        aria-label={`View attestations for period ending ${item.attestationPeriod.periodEnd}`}
                                        size="large"
                                      >
                                        <VisibilityIcon color="primary" />
                                      </IconButton>
                                    ) : (
                                      <IconButton
                                        color="primary"
                                        variant="contained"
                                        onClick={() => setExceptionPeriod(item.attestationPeriod)}
                                        aria-label={`Create attestations exception for period ending ${item.attestationPeriod.periodEnd}`}
                                        disabled={!canCreateException}
                                        size="large"
                                      >
                                        <AddIcon color="primary" />
                                      </IconButton>
                                    )}
                                </TableCell>
                              )}
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Card>
            )}
          </>
          { exceptionPeriod
          && (
            <ChplAttestationCreateException
              developer={developer}
              dispatch={handleDispatch}
              period={exceptionPeriod}
            />
          )}
        </CardContent>
        { hasAnyRole(['chpl-developer']) && hasAuthorityOn({ id: developer.id })
          && (
            <ChplAttestationsSubmitButton
              disabled={!submittablePeriod}
              onClick={createAttestationChangeRequest}
            />
          )}
      </Card>
      { activeAttestations
      && (
        <Dialog
          fullWidth
          maxWidth="md"
          onClose={closeAttestations}
          aria-labelledby="attestations-details"
          open={attestationsOpen}
        >
          <ChplDialogTitle
            id="attestations-details"
            onClose={closeAttestations}
          >
            View Attestations Details
          </ChplDialogTitle>
          <DialogContent
            dividers
          >
            <ChplAttestationView
              attestations={activeAttestations}
              canCreateException={canCreateException}
              developer={developer}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export default ChplAttestationsView;
export { ChplAttestationsViewLoading };

ChplAttestationsView.propTypes = {
  dispatch: func.isRequired,
  developer: developerPropType.isRequired,
};

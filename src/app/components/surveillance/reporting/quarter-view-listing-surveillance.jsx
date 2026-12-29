import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardHeader,
  CircularProgress,
  Dialog,
  DialogContent,
  Typography,
} from '@mui/material';
import { object } from 'prop-types';
import RemoveRedEye from '@mui/icons-material/RemoveRedEye';

import { getDisplayDateFormat } from 'services/date-util';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    paddingLeft: '16px',
    paddingRight: '16px',
    paddingTop: '0px',
    paddingBottom: '8px',
    width: '100%',
    gap: '9px',
    margin: '8px 0',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      alignItems: 'start',
    },
  },
  dialogActions: {
    padding: '16px 32px',
  },
  idContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    padding: '32px 16px 0px 16px',
  },
  menuItems: {
    padding: '8px',
    justifyContent: 'space-between',
    '&.Mui-disabled': {
      color: '#000',
      backgroundColor: '#f9f9f9',
      fontWeight: 600,
    },
  },
};

function ChplQuarterViewListingSurveillance({ surveillance }) {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    setProgress(Math.round(((
      (surveillance.surveillanceOutcome ? 1 : 0)
        + (surveillance.surveillanceProcessTypes?.length > 0 ? 1 : 0)
        + (surveillance.k1Reviewed ? 1 : 0)
        + (surveillance.surveillanceGroundsForInitiating?.length > 0 ? 1 : 0)
        + (surveillance.nonconformityCauses ? 1 : 0)
        + (surveillance.nonconformityNature ? 1 : 0)
        + (surveillance.stepsToSurveil ? 1 : 0)
        + (surveillance.stepsToEngage ? 1 : 0)
        + (surveillance.additionalCostsEvaluation ? 1 : 0)
        + (surveillance.limitationsEvaluation ? 1 : 0)
        + (surveillance.nondisclosureEvaluation ? 1 : 0)
        + (surveillance.directionDeveloperResolution ? 1 : 0)
        + (surveillance.capStatuses?.length > 0 ? 1 : 0)
    ) * 100) / 13));
  }, [surveillance]);

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <>
      <Card style={{ width: '100%' }}>
        <Box sx={styles.idContainer}>
          <Typography>
            <strong>Surveillance ID:</strong>
            {' '}
            { surveillance.friendlyId }
          </Typography>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Box
              sx={{
                position: 'relative',
                display: 'inline-flex',
              }}
            >
              <CircularProgress value={progress} variant="determinate" size={24} color="primary" />
              <Box
                sx={{
                  top: 0,
                  left: 0,
                  bottom: 0,
                  right: 0,
                  position: 'absolute',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Typography variant="caption" component="div" color="textSecondary">
                  {`${progress} %`}
                </Typography>
              </Box>
            </Box>
            <Typography variant="body2">Completed</Typography>
          </Box>
        </Box>
        <Box sx={styles.container}>
          <Typography>
            <strong>Start Day:</strong>
            {' '}
            { getDisplayDateFormat(surveillance.startDay) }
          </Typography>
          <Typography>
            <strong>End Day:</strong>
            {' '}
            { getDisplayDateFormat(surveillance.endDay) }
          </Typography>
          <Typography>
            <strong>Number of Closed Nonconformities:</strong>
            {' '}
            { surveillance.numClosedNonconformities }
          </Typography>
          <Typography>
            <strong>Number of Open Nonconformities:</strong>
            {' '}
            { surveillance.numOpenNonconformities }
          </Typography>
        </Box>
        <Box style={{ padding: '8px 16px' }}>
          <Button
            variant="outlined"
            color="primary"
            size="small"
            style={{ margin: '8px 0' }}
            endIcon={<RemoveRedEye />}
            onClick={handleOpen}
          >
            View Surveillance Data
          </Button>
        </Box>
      </Card>
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <CardHeader title="Surveillance Data" />
        <DialogContent>
          <Box sx={styles.container}>
            <Typography>
              <strong>Surveillance Type:</strong>
              {' '}
              { surveillance.surveillanceType?.name }
            </Typography>
            <Typography>
              <strong>k1 Reviewed:</strong>
              {' '}
              { surveillance.k1Reviewed ? 'Yes' : 'No' }
            </Typography>
            <Typography>
              <strong>Surveillance Outcome:</strong>
              {' '}
              { surveillance.surveillanceOutcome?.name }
            </Typography>
            { surveillance.surveillanceOutcome?.name === 'Other'
            && (
              <Typography>
                <strong>Outcome of Surveillance - Other Explanation:</strong>
                {' '}
                { surveillance.surveillanceOutcomeOther }
              </Typography>
            )}
            <Typography>
              <strong>Surveillance Process Type:</strong>
              {' '}
              { surveillance.surveillanceProcessTypes.map((s) => s.name).join('; ') }
            </Typography>
            { surveillance.surveillanceProcessTypes.some((s) => s.name === 'Other')
            && (
              <Typography>
                <strong>Surveillance Process Type - Other Explanation:</strong>
                {' '}
                { surveillance.surveillanceProcessTypeOther }
              </Typography>
            )}
            <Typography>
              <strong>Grounds For Initiating Surveillance:</strong>
              {' '}
              { surveillance.surveillanceGroundsForInitiating.map((s) => s.name).join('; ') }
            </Typography>
            { surveillance.surveillanceGroundsForInitiating.some((s) => s.name === 'Other')
            && (
              <Typography>
                <strong>Grounds For Initiating Surveillance - Other:</strong>
                {' '}
                { surveillance.surveillanceGroundsForInitiatingOther }
              </Typography>
            )}
            <Typography>
              <strong>Potential Causes of Non-Conformities or Suspected Non-Conformities:</strong>
              {' '}
              { surveillance.nonconformityCauses }
            </Typography>
            <Typography>
              <strong>Nature of Any Substantiated Non-Conformities:</strong>
              {' '}
              { surveillance.nonconformityNature }
            </Typography>
            <Typography>
              <strong>Steps to Surveil and Substantiate:</strong>
              {' '}
              { surveillance.stepsToSurveil }
            </Typography>
            <Typography>
              <strong>Steps To Engage and Work with Developer and End-Users:</strong>
              {' '}
              { surveillance.stepsToEngage }
            </Typography>
            <Typography>
              <strong>Additional Costs Evaluation:</strong>
              {' '}
              { surveillance.additionalCostsEvaluation }
            </Typography>
            <Typography>
              <strong>Limitations Evaluation:</strong>
              {' '}
              { surveillance.limitationsEvaluation }
            </Typography>
            <Typography>
              <strong>Non-Disclosure Evaluation:</strong>
              {' '}
              { surveillance.nondisclosureEvaluation }
            </Typography>
            <Typography>
              <strong>Direction for Developer Resolution:</strong>
              {' '}
              { surveillance.directionDeveloperResolution }
            </Typography>
            <Typography>
              <strong>CAP Statuses:</strong>
              {' '}
              { surveillance.capStatuses.map((s) => s.name).join('; ') }
            </Typography>
            { surveillance.capStatuses.some((s) => s.name === 'Other')
            && (
              <Typography>
                <strong>CAP Status - Other:</strong>
                {' '}
                { surveillance.capStatusOther }
              </Typography>
            )}
            <Typography>
              <strong>Surveillance Findings:</strong>
              {' '}
              { surveillance.surveillanceFindings }
            </Typography>
          </Box>
        </DialogContent>
        <Box sx={styles.dialogActions}>
          <Button onClick={handleClose} variant="outlined" color="primary">
            Close
          </Button>
        </Box>
      </Dialog>
    </>
  );
}

export default ChplQuarterViewListingSurveillance;

ChplQuarterViewListingSurveillance.propTypes = {
  surveillance: object.isRequired,
};

import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import { bool, object } from 'prop-types';

import ChplAttestationCreateException from './attestation-create-exception';

import { interpretLink } from 'components/attestation/attestation-util';
import { getDisplayDateFormat } from 'services/date-util';
import { UserContext } from 'shared/contexts';
import { developer as developerPropType } from 'shared/prop-types';

const styles = {
  questionParagraph: {
    marginBottom: '8px',
  },
  warningBox: {
    padding: '16px',
    backgroundColor: '#fdfde7',
    border: '1px solid #afafaf',
    borderRadius: '4px',
    display: 'flex',
    flexDirection: 'row',
    marginTop: '4px',
    marginBottom: '16px',
    gridGap: '16px',
    alignItems: 'center',
  },
};

const getRows = (section) => [...section.formItems]
  .sort((a, b) => a.sortOrder - b.sortOrder)
  .map((item) => (
    <TableRow key={`${section.id}-${item.id}`}>
      <TableCell>
        <strong>
          { section.name }
          {': '}
        </strong>
        { item.question.question.split('\n\n').map((p) => (
          <Typography
            sx={styles.questionParagraph}
            key={p}
          >
            { interpretLink(p) }
          </Typography>
        ))}
      </TableCell>
      <TableCell>
        { item.submittedResponses[0]?.response }
        { item.submittedResponses[0]?.message
          && (
            <Box sx={styles.warningBox}>
              <ReportProblemOutlinedIcon />
              <Typography>
                { item.submittedResponses[0].message }
              </Typography>
            </Box>
          )}
        { item.childFormItems[0]?.submittedResponses.length > 0
              && (
                <ul>
                  { [...item.childFormItems[0].submittedResponses]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((response) => (
                      <li key={response.id}>{ response.response }</li>
                    ))}
                </ul>
              )}
      </TableCell>
    </TableRow>
  ));

function ChplAttestationView({
  attestations: initialAttestations,
  canCreateException = false,
  developer = {},
}) {
  const { hasAnyRole } = useContext(UserContext);
  const [attestations, setAttestations] = useState({});
  const [exceptionPeriod, setExceptionPeriod] = useState(undefined);

  useEffect(() => {
    setAttestations({
      ...initialAttestations,
      period: initialAttestations.period || initialAttestations.attestationPeriod,
      sections: [...initialAttestations.form.sectionHeadings].sort((a, b) => a.sortOrder - b.sortOrder),
    });
  }, [initialAttestations]);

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

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div>
          <Typography gutterBottom variant="subtitle2">Attestation Period</Typography>
          <Typography gutterBottom>
            { attestations.period && getDisplayDateFormat(attestations.period.periodStart) }
            {' '}
            -
            {' '}
            { attestations.period && getDisplayDateFormat(attestations.period.periodEnd) }
          </Typography>
        </div>
        <div>
          <Typography gutterBottom variant="subtitle2">Submitted attestations</Typography>
          <Typography gutterBottom>{attestations.statusText}</Typography>
        </div>
        { attestations.sections
        && (
          <Card>
            <TableContainer>
              <Table
                aria-label="Developer Attestations details"
              >
                <TableHead>
                  <TableRow>
                    <TableCell>Attestation</TableCell>
                    <TableCell>Response</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  { attestations.sections.map((section) => getRows(section)) }
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}
      </Box>
      { canCreateException && hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb'])
      && (
        <Button
          color="primary"
          id="create-attestation-exception-button"
          variant="contained"
          onClick={() => setExceptionPeriod(attestations.period)}
          fullWidth
        >
          Re-Open Submission
        </Button>
      )}
      { exceptionPeriod
      && (
        <ChplAttestationCreateException
          developer={developer}
          dispatch={handleDispatch}
          period={exceptionPeriod}
        />
      )}
    </>
  );
}

export default ChplAttestationView;

ChplAttestationView.propTypes = {
  attestations: object.isRequired, // eslint-disable-line react/forbid-prop-types
  canCreateException: bool,
  developer: developerPropType,
};

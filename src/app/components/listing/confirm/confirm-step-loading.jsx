import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  MenuItem,
  Skeleton,
  Typography,
} from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { bool, oneOf, string } from 'prop-types';

import { ChplTextField } from 'components/util';
import { utilStyles } from 'themes';

// The same layout and choice card styles as the Developer, Product and Version steps
const loadingStyles = {
  stepConfirm: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '32px',
    padding: '32px 0',
    alignItems: 'start',
  },
  stepSubContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'self-start',
    textAlign: 'center',
    gap: '32px',
  },
  buttonCard: {
    padding: '32px',
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    backgroundColor: '#f5f9fd',
    whiteSpace: 'pre-wrap',
  },
  buttonCardFocused: {
    boxShadow: '0px 0px 16px 4px #337ab750',
    fontWeight: '600',
    backgroundColor: '#ffffff',
  },
  buttonContent: {
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    whiteSpace: 'pre-wrap',
  },
  extraLargeIcons: {
    marginBottom: '8px',
    fontSize: '2em',
  },
  orContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    paddingTop: '32px',
  },
  selectSpacing: {
    marginBottom: '16px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  field: {
    borderRadius: '4px',
  },
};

const text = {
  developer: {
    choose: 'Choose A Developer To Use',
    create: 'Create a developer',
    createTitle: 'Create A New Developer',
    existingTitle: 'Existing Developers',
    select: 'Select a Developer',
  },
  product: {
    choose: 'Choose A Product To Use',
    create: 'Create a Product',
    createTitle: 'Create A New Product',
    existingTitle: 'Select An Existing Product',
    select: 'Select a Product',
    field: 'Product Name',
  },
  version: {
    choose: 'Choose A Version To Use',
    create: 'Create A Version',
    createTitle: 'Create A New Version',
    existingTitle: 'Existing Versions',
    select: 'Select a Version',
    field: 'Version',
  },
};

// The Developer create form has 10 inputs across its address and contact
// sub-forms, so it stays as shapes rather than a disabled copy of them
const DEVELOPER_FORM_FIELDS = 10;

// Skeleton for one step of the confirm wizard while the developers, products or
// versions it offers are loading: its real choices, card title and inputs,
// disabled. Set `announce` false when an enclosing skeleton already reports the
// loading status.
function ChplConfirmStepLoading({
  announce = true,
  entity,
  isCreating = false,
  label = 'Loading',
}) {
  const words = text[entity];

  const renderCard = () => {
    if (isCreating) {
      return (
        <Card>
          <CardHeader title={words.createTitle} />
          <CardContent>
            { entity === 'developer'
              ? (
                <Box sx={loadingStyles.form} aria-hidden="true">
                  {[...Array(DEVELOPER_FORM_FIELDS)].map((_field, idx) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <Skeleton key={idx} variant="rectangular" height="40px" sx={loadingStyles.field} />
                  ))}
                </Box>
              ) : (
                <ChplTextField id={`${entity}-loading`} label={words.field} value="" disabled />
              )}
          </CardContent>
        </Card>
      );
    }
    return (
      <Card>
        <CardHeader title={words.existingTitle} />
        <CardContent>
          <ChplTextField
            select
            id={`selected-${entity}-loading`}
            label={words.select}
            required
            value=""
            disabled
            sx={entity === 'developer' ? loadingStyles.selectSpacing : undefined}
          >
            <MenuItem value="" />
          </ChplTextField>
          { entity === 'developer'
            && (
              <Button variant="contained" color="secondary" disabled>
                Compare with uploaded information
                <CompareArrowsIcon sx={utilStyles.iconSpacing} />
              </Button>
            )}
        </CardContent>
      </Card>
    );
  };

  return (
    <Box>
      { announce
        && (
          <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">{ label }</Box>
        )}
      <Container maxWidth="md">
        <Box sx={loadingStyles.stepConfirm}>
          <Box sx={loadingStyles.stepSubContainer}>
            <Button
              variant="outlined"
              fullWidth
              disabled
              sx={[loadingStyles.buttonCard, !isCreating && loadingStyles.buttonCardFocused]}
            >
              <Box component="span" sx={loadingStyles.buttonContent}>
                <CheckCircleIcon color="primary" sx={loadingStyles.extraLargeIcons} />
                { words.choose }
              </Box>
            </Button>
            <Box sx={loadingStyles.orContainer}>
              <Divider />
              <Typography>OR</Typography>
              <Divider />
            </Box>
            <Button
              variant="outlined"
              fullWidth
              disabled
              sx={[loadingStyles.buttonCard, isCreating && loadingStyles.buttonCardFocused]}
            >
              <Box component="span" sx={loadingStyles.buttonContent}>
                <AddCircleIcon color="primary" sx={loadingStyles.extraLargeIcons} />
                { words.create }
              </Box>
            </Button>
          </Box>
          <Divider />
          { renderCard() }
        </Box>
      </Container>
    </Box>
  );
}

export default ChplConfirmStepLoading;

ChplConfirmStepLoading.propTypes = {
  announce: bool,
  entity: oneOf(['developer', 'product', 'version']).isRequired,
  isCreating: bool,
  label: string,
};

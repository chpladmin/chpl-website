import React, { useRef, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Popover,
} from '@mui/material';
import { bool, func, string } from 'prop-types';
import { useSnackbar } from 'notistack';
import { useFormik } from 'formik';
import * as yup from 'yup';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

import ChplUrlCheckerResponse from './url-checker-response';

import { usePostUrlChecker } from 'api/url-checker';
import { ChplTextField } from 'components/util';
import { useFormGroupMember } from 'shared/contexts';
import { palette } from 'themes';

const styles = {
  buttonGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginLeft: '-4px',
  },
  popoverPaper: {
    maxWidth: '420px',
    padding: '12px 16px',
    border: `1px solid ${palette.dividerLight}`,
    boxShadow: '0 8px 24px rgb(15 23 42 / 14%)',
    position: 'relative',
    overflow: 'visible',
    marginLeft: '12px',
    '&:before': {
      content: '""',
      position: 'absolute',
      left: '-10px',
      top: 'calc(50% - 10px)',
      width: 0,
      height: 0,
      borderTop: '10px solid transparent',
      borderBottom: '10px solid transparent',
      borderRight: `10px solid ${palette.dividerLight}`,
    },
    '&:after': {
      content: '""',
      position: 'absolute',
      left: '-8px',
      top: 'calc(50% - 9px)',
      width: 0,
      height: 0,
      borderTop: '9px solid transparent',
      borderBottom: '9px solid transparent',
      borderRight: `9px solid ${palette.white}`,
    },
  },
};

const validationSchema = yup.object({
  url: yup.string()
    .required('Field is required')
    .url('Improper format (http://www.example.com)'),
});

function ChplUrlChecker({ dispatch, showResultPopover = true, url = '' }) {
  const { enqueueSnackbar } = useSnackbar();
  const { mutate, isLoading } = usePostUrlChecker();
  const fieldAnchorRef = useRef(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [hasValidatedOnce, setHasValidatedOnce] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [urlCheckResponse, setUrlCheckResponse] = useState(undefined);
  let formik;

  const handleChange = (...args) => {
    const event = args[0];
    dispatch({ action: 'update', url: event.target.value });
    formik.handleChange(...args);
  };

  const validate = (payload) => {
    setUrlCheckResponse(undefined);
    setIsPopoverOpen(false);
    mutate(payload, {
      onSuccess: (response) => {
        setHasValidatedOnce(true);
        setUrlCheckResponse(response.data);
        setIsPopoverOpen(showResultPopover);
        dispatch({ action: 'complete', payload: response.data, url: payload.url });
      },
      onError: () => {
        setIsPopoverOpen(false);
        enqueueSnackbar('There was an error attempting to check the URL.', {
          variant: 'error',
        });
        dispatch({ action: 'complete' });
      },
    });
  };

  formik = useFormik({
    initialValues: {
      url,
    },
    onSubmit: () => {
      validate({
        url: formik.values.url,
      });
    },
    validationSchema,
  });

  // Only has an effect inside a FormGroupContext, e.g. when editing a change request
  useFormGroupMember(formik);

  const handleValidate = (event) => {
    if (showResultPopover) {
      const popoverAnchor = fieldAnchorRef.current || event.currentTarget;
      setAnchorEl(popoverAnchor);
    }
    formik.handleSubmit();
  };

  const handleViewResult = (event) => {
    if (!urlCheckResponse) {
      return;
    }
    const popoverAnchor = fieldAnchorRef.current || event.currentTarget;
    setAnchorEl(popoverAnchor);
    setIsPopoverOpen((prev) => !prev);
  };

  const handleClosePopover = () => {
    setIsPopoverOpen(false);
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
        }}
      >
        <Box
          ref={fieldAnchorRef}
          sx={{
            flexGrow: 1,
            borderRadius: '4px',
            backgroundColor: palette.white,
          }}
        >
          <ChplTextField
            id="url"
            name="url"
            label="URL to check"
            value={formik.values.url}
            onChange={handleChange}
            onBlur={formik.handleBlur}
            error={formik.touched.url && !!formik.errors.url}
            helperText={formik.touched.url && formik.errors.url}
            required
          />
        </Box>
        <Box sx={styles.buttonGroup}>
          <Button
            id="validate-url"
            aria-label="Validate URL"
            color="primary"
            variant="contained"
            onClick={handleValidate}
            disabled={isLoading}
            size="small"
            sx={{ fontSize: 'small', padding: '9px' }}
            endIcon={isLoading
              ? <CircularProgress size={14} color="inherit" />
              : <VerifiedUserIcon />}
          >
            { isLoading ? 'Validating' : 'Validate' }
          </Button>
          { hasValidatedOnce && showResultPopover && (
          <Button
            id="view-last-url-result"
            aria-label="View last URL check result"
            color="primary"
            variant="outlined"
            onClick={handleViewResult}
            disabled={!urlCheckResponse || isLoading}
            size="small"
            sx={{ fontSize: 'small', padding: '9px' }}
          >
            { isPopoverOpen ? 'Hide Result' : 'View Result' }
          </Button>
          )}
        </Box>
      </Box>
      { showResultPopover && (
      <Popover
        id="url-checker-response"
        open={Boolean(anchorEl) && Boolean(urlCheckResponse) && isPopoverOpen}
        anchorEl={anchorEl}
        onClose={handleClosePopover}
        anchorOrigin={{
          vertical: 'center',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'center',
          horizontal: 'left',
        }}
        slotProps={{
          paper: {
            sx: styles.popoverPaper,
          },
        }}
      >
        { urlCheckResponse && <ChplUrlCheckerResponse response={urlCheckResponse} /> }
      </Popover>
      )}
    </>
  );
}

export default ChplUrlChecker;

ChplUrlChecker.propTypes = {
  dispatch: func.isRequired,
  showResultPopover: bool,
  url: string,
};

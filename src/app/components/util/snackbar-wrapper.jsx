import React, { createRef } from 'react';
import { Button, Collapse, GlobalStyles } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { node } from 'prop-types';
import { SnackbarProvider } from 'notistack';

import { palette, theme } from 'themes';

const snackbarClasses = {
  containerRoot: 'chpl-snackbar-container',
  root: 'chpl-snackbar-root',
};

// notistack tags each snackbar with notistack-MuiContent-<variant>
const variantClass = (variant) => `.notistack-MuiContent-${variant}`;

// notistack styles each variant with its own generated classes, so ours need !important to win.
// Buttons can come from the provider or from each enqueueSnackbar call, so they all
// pick up the severity from the variant class on the surrounding snackbar
const variantStyles = (backgroundColor, color, buttonColor, buttonBorderColor = buttonColor) => ({
  backgroundColor: `${backgroundColor} !important`,
  color: `${color} !important`,
  // notistack lets the row wrap, so a long message pushes the Dismiss button
  // onto a line of its own. Keep them side by side and wrap the message's text
  // instead, except on narrow screens where there's no room for both
  flexWrap: 'nowrap !important',
  [theme.breakpoints.down('sm')]: {
    flexWrap: 'wrap !important',
  },
  '& #notistack-snackbar': {
    flex: '1 1 auto',
    minWidth: 0,
  },
  '& > div:last-child': {
    flexShrink: 0,
  },
  '& .MuiButton-root, & .MuiButton-root:hover': {
    backgroundColor: palette.white,
    border: `1px solid ${buttonBorderColor}`,
    color: buttonColor,
  },
});

const globalStyles = {
  [variantClass('success')]: variantStyles(palette.success, palette.white, palette.success),
  [variantClass('error')]: variantStyles(palette.error, palette.white, palette.error),
  [variantClass('warning')]: variantStyles(palette.warning, palette.black, palette.black, palette.warningDark),
  [variantClass('info')]: variantStyles(palette.info, palette.white, palette.info),
  [`.${snackbarClasses.containerRoot}`]: {
    flexWrap: 'nowrap',
    padding: '8px',
    zIndex: theme.zIndex.snackbar,
  },
  [`.${snackbarClasses.root}`]: {
    marginBottom: '64px',
  },
};

const styles = {
  dismissButton: {
    marginRight: '8px',
  },
  iconSpacing: {
    marginLeft: '4px',
  },
};

function SnackbarWrapper(props) {
  const { children } = props;
  const notistackRef = createRef();

  const onClickDismiss = (key) => () => {
    notistackRef.current.closeSnackbar(key);
  };

  return (
    <>
      <GlobalStyles styles={globalStyles} />
      <SnackbarProvider
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'center',
        }}
        classes={{
          containerRoot: snackbarClasses.containerRoot,
          containerAnchorOriginBottomCenter: snackbarClasses.root,
        }}
        TransitionComponent={Collapse}
        hideIconVariant
        autoHideDuration={null}
        ref={notistackRef}
        action={(key) => (
          <div style={{ pointerEvents: 'auto', zIndex: 1402 }}>
            <Button
              sx={styles.dismissButton}
              variant="outlined"
              onClick={onClickDismiss(key)}
            >
              Dismiss
              {' '}
              <CloseIcon sx={styles.iconSpacing} />
            </Button>
          </div>
        )}
      >
        { children }
      </SnackbarProvider>
    </>
  );
}

export default SnackbarWrapper;

SnackbarWrapper.propTypes = {
  children: node.isRequired,
};

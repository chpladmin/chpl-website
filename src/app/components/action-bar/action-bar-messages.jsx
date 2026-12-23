import React, { useEffect, useState } from 'react';
import {
  Box,
  CardContent,
  Chip,
  Divider,
  Drawer,
  IconButton,
  Typography,
} from '@mui/material';
import { arrayOf, func, string } from 'prop-types';
import CloseIcon from '@mui/icons-material/Close';

import { ChplTooltip } from 'components/util';
import { compareStrings } from 'services/sort.service';
import { palette, theme } from 'themes';

const styles = {
  cardcontentPadding: {
    padding: '8px',
  },
  mainCardContent: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100%',
  },
  stickyWidgetHeader: {
    position: 'sticky',
    top: 0,
    zIndex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    backgroundColor: palette.white,
    marginLeft: '-8px',
    marginRight: '-8px',
    marginBottom: '16px',
    minHeight: '52px', // matches the CMS and compare widget headers
    padding: '4px 4px 4px 8px',
    borderBottom: `1px solid ${palette.divider}`,
  },
  drawerPaper: {
    borderRadius: '4px',
    boxShadow: 'rgb(149 157 165 / 30%) -8px 0px 16px 0px',
    width: '90vw',
    [theme.breakpoints.up('md')]: {
      width: '350px',
    },
    zIndex: 1298,
  },
  toggle: {
    width: '32px',
    height: '32px',
    fontWeight: '600',
    zIndex: 1299,
    position: 'fixed',
    right: '16px',
    marginRight: '16px',
  },
  toggleError: {
    bottom: '125px',
    boxShadow: '0 4px 8px rgb(149 157 165 / 30%)',
    '&:hover, &.Mui-focusVisible': {
      backgroundColor: palette.errorDark,
      boxShadow: '0 4px 8px rgb(149 157 165 / 50%)',
    },
  },
  toggleWarning: {
    bottom: '80px',
    boxShadow: '0 4px 8px rgb(149 157 165 / 30%)',
    '&:hover, &.Mui-focusVisible': {
      backgroundColor: palette.warningDark,
      boxShadow: '0 4px 8px rgb(149 157 165 / 50%)',
    },
  },
  errorContainer: {
    backgroundColor: palette.errorLight,
    color: palette.greyDark,
    borderRadius: '4px',
    padding: '8px',
  },
  warningContainer: {
    backgroundColor: palette.warningLight,
    color: palette.greyDark,
    borderRadius: '4px',
    padding: '8px',
  },
  messageHeader: {
    alignItems: 'center',
    display: 'flex',
    fontWeight: '600',
    justifyContent: 'space-between',
    padding: '8px 16px',
  },
  messageChip: {
    height: '32px',
    width: '32px',
  },
  errorTheme: {
    backgroundColor: palette.error,
    color: palette.white,
  },
  warningTheme: {
    backgroundColor: palette.warning,
    color: palette.greyDark,
  },
  list: {
    margin: '0 0 0 16px',
    padding: '8px 16px',
  },
  noMargin: {
    margin: '0',
  },
};

const fixMessages = (msgs) => ([...new Set(msgs)].sort((a, b) => compareStrings(b, a)));

// A page that opens the drawer from its own buttons, such as each upload's
// "See messages", clears its messages in `onClose`, so no badges are left
// pointing at messages that belong to no one listing
function ChplActionBarMessages({ errors = [], onClose = undefined, warnings = [] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (errors.length > 0 || warnings.length > 0) {
      setOpen(true);
    }
  }, [errors, warnings]);

  const toggleDrawer = () => {
    if (open && onClose) { onClose(); }
    setOpen(!open);
  };

  if (errors.length === 0 && warnings.length === 0) {
    return null;
  }

  return (
    <>
      { !open && (errors.length > 0 || warnings.length > 0)
        && (
          <>
            <ChplTooltip
              placement="left"
              title={`Error${fixMessages(errors).length !== 1 ? 's' : ''}`}
            >
              <IconButton
                size="medium"
                onClick={toggleDrawer}
                sx={{ ...styles.toggle, ...styles.toggleError, ...styles.errorTheme }}
                id="action-bar-messages-toggle-errors"
              >
                {fixMessages(errors).length}
              </IconButton>
            </ChplTooltip>
            <ChplTooltip
              placement="left"
              title={`Warning${fixMessages(warnings).length !== 1 ? 's' : ''}`}
            >
              <IconButton
                size="medium"
                onClick={toggleDrawer}
                sx={{ ...styles.toggle, ...styles.toggleWarning, ...styles.warningTheme }}
                id="action-bar-messages-toggle-warnings"
              >
                {fixMessages(warnings).length}
              </IconButton>
            </ChplTooltip>
          </>
        )}
      <Drawer
        id="action-bar-messages"
        anchor="right"
        open={open}
        onClose={toggleDrawer}
        variant="persistent"
        slotProps={{ paper: { sx: styles.drawerPaper } }}
      >
        <CardContent sx={{ ...styles.cardcontentPadding, ...styles.mainCardContent }}>
          <Box sx={styles.stickyWidgetHeader}>
            <Typography variant="h2">
              Messages
            </Typography>
            <ChplTooltip placement="bottom" title="Close Messages">
              <IconButton aria-label="Close widget" onClick={toggleDrawer} size="small">
                <CloseIcon />
              </IconButton>
            </ChplTooltip>
          </Box>
          {fixMessages(errors).length > 0
           && (
             <Box sx={styles.errorContainer} id="action-bar-errors">
               <Box sx={styles.messageHeader}>
                 Error
                 {fixMessages(errors).length !== 1 ? 's' : ''}
                 <Chip
                   size="small"
                   sx={{ ...styles.messageChip, ...styles.errorTheme }}
                   label={fixMessages(errors).length}
                 />
               </Box>
               <Divider sx={styles.noMargin} />
               <Box component="ul" sx={styles.list}>
                 {fixMessages(errors).map((message) => (
                   <li key={message}>
                     <Typography
                       gutterBottom
                       variant="body2"
                     >
                       {message}
                     </Typography>
                   </li>
                 ))}
               </Box>
             </Box>
           )}
          {errors.length > 0 && warnings.length > 0
           && (
             <Divider sx={styles.noMargin} />
           )}
          {warnings.length > 0
           && (
             <Box sx={styles.warningContainer} id="action-bar-warnings">
               <Box sx={styles.messageHeader}>
                 Warning
                 {fixMessages(warnings).length !== 1 ? 's' : ''}
                 <Chip
                   size="small"
                   sx={{ ...styles.messageChip, ...styles.warningTheme }}
                   label={fixMessages(warnings).length}
                 />
               </Box>
               <Divider sx={styles.noMargin} />
               <Box component="ul" sx={styles.list}>
                 {fixMessages(warnings).map((message) => (
                   <li key={message}>
                     <Typography
                       gutterBottom
                       variant="body2"
                     >
                       {message}
                     </Typography>
                   </li>
                 ))}
               </Box>
             </Box>
           )}
        </CardContent>
      </Drawer>
    </>
  );
}

export default ChplActionBarMessages;

ChplActionBarMessages.propTypes = {
  errors: arrayOf(string),
  onClose: func,
  warnings: arrayOf(string),
};

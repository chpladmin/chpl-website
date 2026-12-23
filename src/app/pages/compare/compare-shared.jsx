import React from 'react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import DoNotDisturbOnIcon from '@mui/icons-material/DoNotDisturbOn';
import DownloadIcon from '@mui/icons-material/Download';
import LinkIcon from '@mui/icons-material/Link';
import PrintIcon from '@mui/icons-material/Print';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import { useSnackbar } from 'notistack';
import {
  arrayOf,
  bool,
  func,
  number,
  shape,
  string,
} from 'prop-types';

import { buildCsv, STATUS_TEXT } from './compare-utils';

import ChplBrowserComparedWidget from 'components/browser/browser-compared-widget';
import CmsButton from 'components/cms-widget/cms-button';
import { ChplLink } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { getDisplayDateFormat } from 'services/date-util';
import { listing as listingPropType } from 'shared/prop-types';
import { utilStyles } from 'themes';

// Colors that only tell the products apart. They carry no meaning (no product is
// "better" than another) and are always paired with a letter and the name, so the
// page never relies on color alone. Each pairing meets WCAG AA contrast.
const ACCENTS = [
  { main: '#156dac', tint: '#e6f1f9' },
  { main: '#00695c', tint: '#e0f2f1' },
  { main: '#6a1b9a', tint: '#f3e5f5' },
  { main: '#b45309', tint: '#fdf0e1' },
];

const getAccent = (index) => ACCENTS[index % ACCENTS.length];
const getLetter = (index) => String.fromCharCode(65 + (index % 26));

// Status colors: text on tint, each at least 7:1
const STATUS_STYLES = {
  met: { color: '#1b5e20', backgroundColor: '#e3f4e5', icon: <CheckCircleIcon /> },
  'not-met': { color: '#7f1d2d', backgroundColor: '#fbe9ec', icon: <RemoveCircleIcon /> },
  'not-attested': { color: '#454545', backgroundColor: '#ececec', icon: <DoNotDisturbOnIcon /> },
};

// The "A", "B", ... badge in the product's color
function ChplCompareMarker({ index }) {
  const { main } = getAccent(index);
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        alignItems: 'center',
        backgroundColor: main,
        borderRadius: '50%',
        color: '#fff',
        display: 'inline-flex',
        flexShrink: 0,
        fontSize: '0.8rem',
        fontWeight: 700,
        height: '24px',
        justifyContent: 'center',
        width: '24px',
      }}
    >
      { getLetter(index) }
    </Box>
  );
}

ChplCompareMarker.propTypes = {
  index: number.isRequired,
};

// An icon always paired with its text, so meaning never relies on color or icon alone
function ChplCompareStatus({ quiet, status }) {
  const { icon, ...style } = STATUS_STYLES[status];
  // Quiet: only "Met" gets a badge; the other two are plain icon + text, so rows full of
  // them stay calm
  if (quiet && status !== 'met') {
    return (
      <Box
        component="span"
        sx={{
          alignItems: 'center',
          color: status === 'not-met' ? '#7f1d2d' : '#5f5f5f',
          display: 'inline-flex',
          fontSize: '0.8125rem',
          gap: '4px',
        }}
      >
        { React.cloneElement(icon, { sx: { fontSize: '1.1rem' } }) }
        { STATUS_TEXT[status] }
      </Box>
    );
  }
  return (
    <Chip
      size="small"
      icon={icon}
      label={STATUS_TEXT[status]}
      sx={{ ...style, fontWeight: 600, '& .MuiChip-icon': { color: 'inherit' } }}
    />
  );
}

ChplCompareStatus.propTypes = {
  quiet: bool,
  status: string.isRequired,
};

ChplCompareStatus.defaultProps = {
  quiet: false,
};

// One product's status with its badge, e.g. "(A) Met", readable by a screen reader as "Alpha: Met"
function ChplCompareListingStatus({ index, listing, status }) {
  return (
    <Box component="span" display="inline-flex" alignItems="center" gap="6px">
      <ChplCompareMarker index={index} />
      <Box component="span" sx={utilStyles.srOnly}>{ `${listing.product.name}:` }</Box>
      <ChplCompareStatus status={status} />
    </Box>
  );
}

ChplCompareListingStatus.propTypes = {
  index: number.isRequired,
  listing: listingPropType.isRequired,
  status: string.isRequired,
};

// One product's identity and actions: the existing Cert ID, compare widget and remove controls
function ChplCompareListingHeader({
  analytics,
  canRemove,
  centered,
  compact,
  index,
  listing,
  onRemove,
  showDeveloper,
  showMarker,
}) {
  return (
    <Box display="flex" flexDirection="column" alignItems={centered ? 'center' : 'stretch'} textAlign={centered ? 'center' : 'left'} gap={compact ? '4px' : '8px'} minWidth={0}>
      <Box display="flex" alignItems="flex-start" justifyContent={centered ? 'center' : 'flex-start'} gap="8px">
        { showMarker && <ChplCompareMarker index={index} /> }
        <Typography variant="h3" sx={{ fontSize: compact ? '1rem' : '1.1rem', fontWeight: 700, overflowWrap: 'anywhere' }}>
          { listing.product.name }
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ overflowWrap: 'anywhere', wordBreak: 'break-all' }}>
        { compact && <Box component="span" sx={{ color: 'text.secondary' }}>Product page: </Box> }
        <ChplLink
          href={`#/listing/${listing.id}`}
          text={listing.chplProductNumber}
          analytics={{
            ...analytics,
            event: 'Navigate to Listing Details Page',
            label: listing.chplProductNumber,
            aggregationName: listing.product.name,
          }}
          external={false}
          router={{ sref: 'listing', params: { id: listing.id } }}
        />
      </Typography>
      { (!compact || showDeveloper) && (
        <Typography variant="body2">
          <ChplLink
            href={`#/organizations/developers/${listing.developer.id}`}
            text={listing.developer.name}
            analytics={{
              ...analytics,
              event: 'Navigate to Developer Page',
              label: listing.developer.name,
            }}
            external={false}
            router={{ sref: 'organizations.developers.developer', params: { id: listing.developer.id } }}
          />
        </Typography>
      )}
      <Box
        display="flex"
        flexWrap="wrap"
        alignItems="center"
        justifyContent={centered ? 'center' : 'flex-start'}
        gap={compact ? '4px' : '8px'}
        sx={compact ? {
          '& .MuiButton-root': {
            fontSize: '0.75rem', lineHeight: 1.4, minWidth: 0, padding: '2px 8px',
          },
        } : undefined}
      >
        <CmsButton listing={listing} size="small" />
        <ChplBrowserComparedWidget listing={listing} />
        <Button
          size="small"
          color="inherit"
          startIcon={<CloseIcon />}
          onClick={() => onRemove(listing)}
          disabled={!canRemove}
          aria-label={`Remove ${listing.product.name} ${listing.chplProductNumber} from compare`}
        >
          Remove
        </Button>
      </Box>
    </Box>
  );
}

ChplCompareListingHeader.propTypes = {
  analytics: shape({}).isRequired,
  canRemove: bool.isRequired,
  centered: bool,
  compact: bool,
  index: number.isRequired,
  listing: listingPropType.isRequired,
  onRemove: func.isRequired,
  showDeveloper: bool,
  showMarker: bool,
};

ChplCompareListingHeader.defaultProps = {
  centered: false,
  compact: false,
  showDeveloper: false,
  showMarker: true,
};

// Height of the sticky row holding the design tabs and the pager, so anything else
// that sticks under it can start below it
const STICKY_TABS_HEIGHT = 48;

// Back / forward through the products when there are more than fit on screen.
// It is rendered into the design tabs' row, so it is always in reach
function ChplComparePager({
  canBack,
  canForward,
  first,
  last,
  onBack,
  onForward,
  total,
}) {
  return (
    <Box
      role="group"
      aria-label="Scroll between products"
      sx={{
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: '24px',
        boxShadow: 3,
        display: 'flex',
        gap: '4px',
        padding: '0 6px',
      }}
    >
      <IconButton size="small" aria-label="Show previous products" disabled={!canBack} onClick={onBack} sx={{ color: '#156dac' }}>
        <ChevronLeftIcon />
      </IconButton>
      <Typography
        variant="body2"
        aria-live="polite"
        sx={{
          color: '#122953', fontWeight: 600, minWidth: '140px', textAlign: 'center',
        }}
      >
        { `Products ${first}–${last} of ${total}` }
      </Typography>
      <IconButton size="small" aria-label="Show next products" disabled={!canForward} onClick={onForward} sx={{ color: '#156dac' }}>
        <ChevronRightIcon />
      </IconButton>
    </Box>
  );
}

ChplComparePager.propTypes = {
  canBack: bool.isRequired,
  canForward: bool.isRequired,
  first: number.isRequired,
  last: number.isRequired,
  onBack: func.isRequired,
  onForward: func.isRequired,
  total: number.isRequired,
};

// Share link, CSV download and print / save as PDF
function ChplCompareToolbar({
  analytics,
  criteria,
  cqms,
  iconOnly,
  listings,
}) {
  const { enqueueSnackbar } = useSnackbar();

  const copyLink = async () => {
    eventTrack({ ...analytics, event: 'Copy Compare Link' });
    try {
      await navigator.clipboard.writeText(window.location.href);
      enqueueSnackbar('Link to this comparison copied.', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar('The link could not be copied. Copy it from the address bar instead.', { variant: 'error' });
    }
  };

  const downloadCsv = () => {
    eventTrack({ ...analytics, event: 'Download Compare CSV' });
    const blob = new Blob([buildCsv(listings, criteria, cqms, getDisplayDateFormat)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chpl-compare.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const print = () => {
    eventTrack({ ...analytics, event: 'Print Compare Page' });
    window.print();
  };

  if (iconOnly) {
    // Floating white tray of blue icon buttons; the tooltip and aria-label carry the text
    const actions = [
      { label: 'Copy link', icon: <LinkIcon />, onClick: copyLink },
      { label: 'Download CSV', icon: <DownloadIcon />, onClick: downloadCsv },
      { label: 'Print or save as PDF', icon: <PrintIcon />, onClick: print },
    ];
    return (
      <Box
        display="flex"
        gap="4px"
        role="group"
        aria-label="Share and export"
        sx={{
          backgroundColor: '#fff',
          borderRadius: '24px',
          boxShadow: 3,
          padding: '4px 8px',
          width: 'fit-content',
        }}
      >
        { actions.map(({ label, icon, onClick }) => (
          <Tooltip key={label} title={label}>
            <IconButton aria-label={label} onClick={onClick} sx={{ color: '#156dac' }}>
              { icon }
            </IconButton>
          </Tooltip>
        ))}
      </Box>
    );
  }

  return (
    <Box display="flex" flexWrap="wrap" alignItems="center" gap="8px" mb={2} role="group" aria-label="Share and export">
      <Button size="small" variant="contained" startIcon={<LinkIcon />} onClick={copyLink}>Copy link</Button>
      <Button size="small" variant="outlined" startIcon={<DownloadIcon />} onClick={downloadCsv}>Download CSV</Button>
      <Button size="small" variant="outlined" startIcon={<PrintIcon />} onClick={print}>Print or save as PDF</Button>
    </Box>
  );
}

ChplCompareToolbar.propTypes = {
  analytics: shape({}).isRequired,
  criteria: arrayOf(shape({})).isRequired,
  cqms: arrayOf(shape({})).isRequired,
  iconOnly: bool,
  listings: arrayOf(listingPropType).isRequired,
};

ChplCompareToolbar.defaultProps = {
  iconOnly: false,
};

export {
  ChplCompareListingHeader,
  ChplCompareListingStatus,
  ChplCompareMarker,
  ChplComparePager,
  ChplCompareStatus,
  ChplCompareToolbar,
  getAccent,
  getLetter,
  STICKY_TABS_HEIGHT,
};

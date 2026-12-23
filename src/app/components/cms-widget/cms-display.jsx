import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Button,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  List,
  ListItem,
  Radio,
  RadioGroup,
  Skeleton,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import DeleteIcon from '@mui/icons-material/Delete';
import FileCopyOutlinedIcon from '@mui/icons-material/FileCopyOutlined';
import {
  arrayOf,
  bool,
  func,
  object,
} from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import ChplCmsDisplayProgressBar from './cms-display-progress-bar';
import createPdf from './cms-pdf';

import { useFetchCmsIdAnalysis, useFetchCmsIdPdf, usePostCreateCmsId } from 'api/cms';
import { openWidget } from 'components/action-widget/widget.slice';
import { clearCmsListings, removeCmsListing, setCompareListings } from 'components/browser/browserInfo.slice';
import {
  ChplEllipsis,
  ChplLink,
  ChplSkeletonGate,
  ChplTooltip,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { FlagContext } from 'shared/contexts';
import { palette, utilStyles } from 'themes';

function ChplCmsEmptyStateIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="30" fill={palette.secondary} />
      <rect x="18" y="14" width="28" height="36" rx="4" fill={palette.white} stroke={palette.primary} strokeWidth="2" />
      <line x1="24" y1="24" x2="40" y2="24" stroke={palette.grey} strokeWidth="2" strokeLinecap="round" />
      <line x1="24" y1="30" x2="40" y2="30" stroke={palette.grey} strokeWidth="2" strokeLinecap="round" />
      <line x1="24" y1="36" x2="34" y2="36" stroke={palette.grey} strokeWidth="2" strokeLinecap="round" />
      <circle cx="40" cy="42" r="9" fill={palette.primary} />
      <path d="M36 42l3 3 6-6" stroke={palette.white} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

const widgetHelpFooterStyles = {
  marginTop: 'auto',
  minHeight: '130px', // matches compare widget footer height so empty-state icons align vertically
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  gap: '4px',
  paddingTop: '12px',
};

function ChplCmsWidgetHelpFooter() {
  return (
    <Box sx={widgetHelpFooterStyles}>
      <Typography variant="body2" style={{ color: palette.greyDark }}>
        For assistance, view the
        <br />
        <ChplLink
          href="https://www.healthit.gov/sites/default/files/policy/chpl_public_user_guide.pdf"
          text="CHPL Public User Guide"
          analytics={{ event: 'Open CHPL Public User Guide', category: 'CMS Widget' }}
          external={false}
          inline
        />
        {' '}
        or
        {' '}
        <ChplLink
          href="https://www.healthit.gov/topic/certification-ehrs/2015-edition-test-method/2015-edition-cures-update-base-electronic-health-record-definition"
          text="Base Criteria"
          analytics={{ event: 'Open Base Criteria', category: 'CMS Widget' }}
          external={false}
          inline
        />
        .
      </Typography>
      <Divider style={{ width: '32%', float: 'center' }} />
      <Typography variant="body2" style={{ color: palette.greyDark }}>
        To view which products were used to create a specific CMS ID, use the
        {' '}
        <ChplLink
          href="#/resources/cms-lookup"
          text="CMS ID Reverse Lookup"
          analytics={{ event: 'Go to CMS ID Reverse Lookup page', category: 'CMS Widget' }}
          external={false}
          router={{ sref: 'resources.cms-lookup' }}
          inline
        />
        .
      </Typography>
    </Box>
  );
}

const styles = {
  ...utilStyles,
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
    minHeight: '52px', // matches compare widget header so empty-state icons align vertically
    padding: '4px 4px 4px 8px',
    borderBottom: `1px solid ${palette.divider}`,
  },
  sectionLabelFontWeight800: {
    fontWeight: '800 !important',
    marginTop: '4px',
  },
  preserveWhitespacePreWrapText: {
    whiteSpace: 'pre-wrap',
  },
  errorAsteriskTextColor: {
    color: palette.error,
  },
  buttonContainer: {
    marginTop: '8px',
    gap: '6px',
    display: 'flex',
    flexDirection: 'column',
  },
  secondaryButtonContainer: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: '8px',
  },
  cardcontentPadding: {
    padding: '8px',
    maxWidth: '500px',
    position: 'relative',
  },
  mainCardContent: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100%',
  },
  emptyStateBody: {
    flex: '1 1 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    gap: '8px',
    padding: '16px 8px',
  },
  loadingOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    borderRadius: '100%',
    height: '40px',
    width: '40px',
    border: `1px solid ${palette.white}`,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.24)',
    pointerEvents: 'none',
    zIndex: 1,
  },
  chipContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '8px',
    marginTop: '8px',
    marginBottom: '8px',
  },
  productChips: {
    justifyContent: 'space-between',
    display: 'flex',
  },
  certCopyContainer: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  missingLists: {
    display: 'flex',
    flexDirection: 'column',
  },
  userNote: {
    backgroundColor: palette.secondary,
    border: `1px solid ${palette.primary}`,
    padding: '4px',
    borderRadius: '8px',
    marginTop: '4px',
    marginBottom: '4px',
  },
  yearSelector: {
    width: '100%',
    padding: '8px 16px',
    borderRadius: '0 0 8px 8px',
    backgroundColor: palette.greyLight,
    marginTop: '-8px',
    marginBottom: '8px',
  },
  yearSelectorLayout: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  yearLabel: {
    fontWeight: '900 !important',
    color: palette.black,
    '&.Mui-focused': {
      color: palette.black,
    },
    fontSize: '12.5px',
    marginBottom: 0,
    width: 'fit-content',
    whiteSpace: 'nowrap',
  },
  yearRadioGroup: {
    flexWrap: 'nowrap',
    gap: '4px',
  },
  yearOption: {
    marginLeft: '4px',
    marginRight: 0,
  },
  reportingYearOptionFontWeight600WhenActive: {
    fontWeight: '600 !important',
  },
  reportingYearOptionFontWeight400WhenInactive: {
    fontWeight: '400 !important',
  },
  reportingYearRadioUsesActivePaletteColor: {
    color: palette.primary,
  },
  reportingYearRadioPadding: {
    padding: '4px',
  },
};

// Each block takes the same space as the part of ChplCmsDisplay it stands in
// for, but only as shapes: no header border, grey year box or chip outlines
const loadingStyles = {
  // Same spacing and bar size as ChplCmsDisplayProgressBar
  progress: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    paddingTop: '8px',
    paddingBottom: '8px',
  },
  criteria: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    paddingBottom: '8px',
  },
};

function ChplCmsWidgetHeader({ onClose }) {
  return (
    <Box sx={styles.stickyWidgetHeader}>
      <Typography variant="h2">
        CMS Certification ID Creator
      </Typography>
      <ChplTooltip placement="bottom" title="Close CMS Certification ID Creator">
        <IconButton aria-label="Close widget" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </ChplTooltip>
    </Box>
  );
}

ChplCmsWidgetHeader.propTypes = {
  onClose: func.isRequired,
};

function ChplCmsProductChips({ disabled = false, listings, onDelete }) {
  return (
    <Box sx={styles.chipContainer}>
      { [...listings].sort((a, b) => compareStrings(a.name, b.name))
        .map((listing) => (
          <Chip
            sx={styles.productChips}
            color="primary"
            variant="outlined"
            key={listing.id}
            label={<ChplEllipsis text={listing.name} />}
            onDelete={() => onDelete(listing)}
            disabled={disabled}
          />
        ))}
    </Box>
  );
}

ChplCmsProductChips.propTypes = {
  disabled: bool,
  listings: arrayOf(object).isRequired, // eslint-disable-line react/forbid-prop-types
  onDelete: func,
};

const criteriaWidths = ['85%', '70%', '78%'];

// The widget while the analysis for the selected products loads: the real
// header, section labels, product chips, buttons and help, with shapes for the
// validation. The selected products are known before their analysis is, so
// their chips are real, but disabled, like the buttons, until it arrives
function ChplCmsDisplayLoading({ listings, onClose }) {
  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading CMS ID analysis</Box>
      <ChplCmsWidgetHeader onClose={onClose} />
      <Box sx={{ marginTop: '8px' }}>
        <Typography sx={styles.sectionLabelFontWeight800}>Validation</Typography>
      </Box>
      <Box aria-hidden="true">
        <Box sx={loadingStyles.progress}>
          <Skeleton variant="rectangular" width="150px" height="16px" sx={{ borderRadius: '8px', flexShrink: 0 }} />
          <Skeleton variant="text" width="35%" height="28px" />
        </Box>
        <Box sx={loadingStyles.criteria}>
          <Skeleton variant="text" width="60%" height="20px" />
          {criteriaWidths.map((width) => (
            <Skeleton key={width} variant="text" width={width} height="20px" />
          ))}
        </Box>
      </Box>
      <Divider />
      <Typography sx={styles.sectionLabelFontWeight800}>Product Selected</Typography>
      <ChplCmsProductChips listings={listings} onDelete={() => {}} disabled />
      <Divider />
      <Box sx={styles.buttonContainer}>
        <Button
          fullWidth
          color="primary"
          variant="contained"
          disabled
          endIcon={<ArrowForwardIcon />}
        >
          Create Certification ID
        </Button>
        <Box sx={styles.secondaryButtonContainer}>
          <Button
            fullWidth
            color="primary"
            variant="outlined"
            disabled
            endIcon={<CompareArrowsIcon />}
          >
            Compare All
          </Button>
          <Button
            fullWidth
            variant="outlined"
            disabled
            endIcon={<DeleteIcon />}
            sx={styles.deleteButtonOutlined}
          >
            Remove All
          </Button>
        </Box>
      </Box>
      <ChplCmsWidgetHelpFooter />
    </>
  );
}

ChplCmsDisplayLoading.propTypes = {
  listings: arrayOf(object).isRequired, // eslint-disable-line react/forbid-prop-types
  onClose: func.isRequired,
};

function ChplCmsDisplay({ onClose }) {
  const listings = useSelector((state) => state.browserInfo.cms);
  const dispatch = useDispatch();
  const { cmsDisabledIsOn } = useContext(FlagContext);
  const [activeYear, setActiveYear] = useState('');
  const [idAnalysis, setIdAnalysis] = useState({});
  const [isDownloading, setIsDownloading] = useState(false);
  const [reportingYears, setReportingYears] = useState([]);
  const {
    data,
    isFetching,
    isLoading: isLoadingAnalysis,
    isSuccess,
  } = useFetchCmsIdAnalysis(listings);
  const { data: pdfData, isFetching: pdfIsFetching, isSuccess: pdfIsSuccess } = useFetchCmsIdPdf(idAnalysis.ehrCertificationId, isDownloading);
  const { mutate, isLoading: isCreatingCmsId } = usePostCreateCmsId();

  useEffect(() => {
    if (isFetching || !isSuccess) { return; }
    setReportingYears(data.map((a) => a.year));
    if (activeYear === '') {
      setIdAnalysis(data[0]);
      setActiveYear(data[0].year);
    } else {
      setIdAnalysis(data.find((d) => d.year === activeYear));
    }
  }, [data, isFetching, isSuccess]);

  useEffect(() => {
    if (!isDownloading || pdfIsFetching || !pdfIsSuccess) { return; }
    createPdf(pdfData);
    setIsDownloading(false);
  }, [pdfData, pdfIsFetching, pdfIsSuccess, isDownloading]);

  const compareAll = () => {
    eventTrack({
      event: 'Compare Listings',
      category: 'CMS Widget',
    });
    dispatch(setCompareListings(listings));
    dispatch(openWidget('compare'));
  };

  const copyToClipboard = () => {
    eventTrack({
      event: 'Copy EHR Certification ID to Clipboard',
      category: 'CMS Widget',
    });
    navigator.clipboard.writeText(idAnalysis.ehrCertificationId);
  };

  const createCertId = async () => {
    eventTrack({
      event: 'Get EHR Certification ID',
      category: 'CMS Widget',
    });
    await mutate({ idAnalysis }, {
      onSuccess: (response) => {
        setIdAnalysis(response.data);
      },
    });
  };

  const downloadPdf = () => {
    eventTrack({
      event: 'Download EHR Certification ID PDF',
      category: 'CMS Widget',
    });
    setIsDownloading(true);
  };

  const handleYearSelection = (e) => {
    setActiveYear(e);
    setIdAnalysis(data.find((d) => d.year === e));
  };

  const removeAll = () => {
    eventTrack({
      event: 'Remove all Listings',
      category: 'CMS Widget',
    });
    dispatch(clearCmsListings());
  };

  if (cmsDisabledIsOn) {
    return (
      <CardContent sx={[styles.cardcontentPadding, styles.mainCardContent]}>
        <Box sx={styles.stickyWidgetHeader}>
          <Typography variant="h2">
            CMS Certification ID Creator
          </Typography>
          <IconButton aria-label="Close widget" onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Box>
        <Typography>
          Access to the CMS ID Creator has been paused. Please check back periodically for updates.
        </Typography>
        <ChplCmsWidgetHelpFooter />
      </CardContent>
    );
  }

  if (!listings || listings.length === 0) {
    return (
      <CardContent sx={[styles.cardcontentPadding, styles.mainCardContent]}>
        <Box sx={styles.stickyWidgetHeader}>
          <Typography variant="h2">
            CMS Certification ID Creator
          </Typography>
          <ChplTooltip placement="bottom" title="Close CMS Certification ID Creator">
            <IconButton aria-label="Close widget" onClick={onClose} size="small">
              <CloseIcon />
            </IconButton>
          </ChplTooltip>
        </Box>
        <Box sx={styles.emptyStateBody}>
          <ChplCmsEmptyStateIcon />
          <Typography variant="h6"><strong>No products selected.</strong></Typography>
          <Box sx={styles.userNote}>
            <Typography variant="body2" color="textPrimary">
              Note: the selected products must meet 100% of the Base Criteria.
            </Typography>
          </Box>
        </Box>
        <ChplCmsWidgetHelpFooter />
      </CardContent>
    );
  }

  // Each change to the selected products is a new query, and nothing real
  // appears until its analysis does; the analysis still in state is stale
  const renderDisplay = () => (
    <CardContent sx={[styles.cardcontentPadding, styles.mainCardContent]}>
      <ChplCmsWidgetHeader onClose={onClose} />
      { idAnalysis.ehrCertificationId
        && (
          <>
            <Typography>
              <strong> Your CMS EHR Certification ID</strong>
            </Typography>
            <Box sx={styles.certCopyContainer} id="ehr-cert-id">
              <Typography variant="h5" color="primary">
                { idAnalysis.ehrCertificationId }
              </Typography>
              <ChplTooltip placement="bottom" title="Copy CMS EHR Certification ID">
                <IconButton
                  onClick={copyToClipboard}
                  color="primary"
                  size="small"
                  aria-label="Copy CMS EHR Certification ID"
                >
                  <FileCopyOutlinedIcon />
                </IconButton>
              </ChplTooltip>
            </Box>
            <Typography gutterBottom sx={styles.preserveWhitespacePreWrapText} variant="body2">
              <Box component="span" sx={styles.errorAsteriskTextColor}>*</Box>
              {' '}
              Additional certification criteria may need to be added in order to meet submission requirements for Medicaid and Medicare programs.
            </Typography>
            <Divider />
          </>
        )}
      { reportingYears.length > 1
        && (
          <FormControl sx={[styles.yearSelector, styles.yearSelectorLayout]}>
            <FormLabel sx={styles.yearLabel}>
              Reporting Year
            </FormLabel>
            <RadioGroup
              row
              onChange={(e) => handleYearSelection(e.currentTarget.value)}
              value={activeYear}
              sx={styles.yearRadioGroup}
            >
              { reportingYears
                .map((y) => (
                  <FormControlLabel
                    key={y}
                    value={y}
                    sx={styles.yearOption}
                    control={(
                      <Radio
                        color="primary"
                        size="small"
                        sx={[
                          styles.reportingYearRadioUsesActivePaletteColor,
                          styles.reportingYearRadioPadding,
                        ]}
                      />
                    )}
                    label={(
                      <Typography
                        variant="body1"
                        sx={activeYear === y ? styles.reportingYearOptionFontWeight600WhenActive : styles.reportingYearOptionFontWeight400WhenInactive}
                      >
                        {y}
                      </Typography>
                    )}
                  />
                ))}
            </RadioGroup>
          </FormControl>
        )}
      { idAnalysis.products?.length > 0
        && (
          <>
            <Box sx={{ marginTop: '8px' }}>
              <Typography sx={styles.sectionLabelFontWeight800}>Validation</Typography>
            </Box>
            <ChplCmsDisplayProgressBar
              value={idAnalysis.metPercentages?.criteriaMet}
              year={idAnalysis.year}
            />
            { idAnalysis.metPercentages?.criteriaMet < 100
              && (
              <Box sx={styles.userNote}>
                <Typography variant="body2">
                  Note: the selected product
                  {listings?.length !== 1 ? 's' : ''}
                  {' '}
                  must meet 100% of the Base Criteria for the specified year.
                </Typography>
              </Box>
              )}
          </>
        )}
      { (idAnalysis.missingAnd?.length > 0 || idAnalysis.missingOr?.length > 0 || idAnalysis.missingUpToDate?.length > 0)
        && (
          <>
            <Box sx={styles.missingLists}>
              { idAnalysis.missingAnd?.length > 0
                && (
                  <div>
                    <Typography variant="body2" sx={styles.sectionLabelFontWeight800}>Please select a product or products that contain the following criteria:</Typography>
                    <List id="missing-and">
                      { idAnalysis.missingAnd.map((criterion) => <ListItem key={criterion}><Typography variant="body2">{ criterion }</Typography></ListItem>)}
                    </List>
                  </div>
                )}
              { idAnalysis.missingOr?.length > 0
                && (
                  <div>
                    <Typography variant="body2" sx={styles.sectionLabelFontWeight800}>
                      { idAnalysis.missingAnd.length > 0 && 'In addition, products' }
                      { idAnalysis.missingAnd.length === 0 && 'Please select a product' }
                      {' '}
                      with at least 1 criteria from the following group
                      { idAnalysis.missingOr.length > 1 && 's' }
                      :
                    </Typography>
                    <List id="missing-or">
                      { idAnalysis.missingOr.map((criteria) => <ListItem key={criteria.join(',')}><Typography variant="body2">{ criteria.join(', ') }</Typography></ListItem>)}
                    </List>
                  </div>
                )}
              { idAnalysis.missingUpToDate?.length > 0
                && (
                  <div>
                    <Typography variant="body2" sx={styles.sectionLabelFontWeight800}>
                      { (idAnalysis.missingAnd.length > 0 || idAnalysis.missingOr.length > 0) && 'In addition, a product or products' }
                      { idAnalysis.missingAnd.length === 0 && idAnalysis.missingOr.length === 0 && 'Please select a product or products' }
                      {' '}
                      that contain the following up to date criteria:
                    </Typography>
                    <List id="missing-up-to-date">
                      { idAnalysis.missingUpToDate.map((criterion) => <ListItem key={criterion}><Typography variant="body2">{ criterion }</Typography></ListItem>)}
                    </List>
                  </div>
                )}
            </Box>
          </>
        )}
      <Divider />
      <Typography sx={styles.sectionLabelFontWeight800}>Product Selected</Typography>
      <ChplCmsProductChips listings={listings} onDelete={(listing) => dispatch(removeCmsListing(listing))} />
      { (isFetching || isCreatingCmsId || isDownloading)
        && (
          <Box sx={styles.loadingOverlay}>
            <CircularProgress id="cms-id-processing" size={40} />
          </Box>
        )}
      <Divider />
      <Box sx={styles.buttonContainer}>
        { !idAnalysis.ehrCertificationId
          && (
            <Button
              fullWidth
              color="primary"
              variant="contained"
              id="create-cert-id"
              onClick={createCertId}
              disabled={!idAnalysis.valid}
              endIcon={<ArrowForwardIcon />}
            >
              Create Certification ID
            </Button>
          )}
        { idAnalysis.ehrCertificationId
          && (
            <Button
              fullWidth
              color="primary"
              variant="contained"
              id="download-cert-id"
              onClick={downloadPdf}
              endIcon={<CloudDownloadOutlinedIcon />}
            >
              Download PDF
            </Button>
          )}
        <Box sx={styles.secondaryButtonContainer}>
          <Button
            fullWidth
            color="primary"
            variant="outlined"
            id="compare-listings"
            onClick={compareAll}
            disabled={listings.length === 1}
            endIcon={<CompareArrowsIcon />}
          >
            Compare All
          </Button>
          <Button
            fullWidth
            variant="outlined"
            id="remove-listings"
            onClick={removeAll}
            endIcon={<DeleteIcon />}
            sx={styles.deleteButtonOutlined}
          >
            Remove All
          </Button>
        </Box>
      </Box>
      <ChplCmsWidgetHelpFooter />
    </CardContent>
  );

  return (
    <ChplSkeletonGate
      isLoading={isLoadingAnalysis}
      skeleton={(
        <CardContent sx={[styles.cardcontentPadding, styles.mainCardContent]}>
          <ChplCmsDisplayLoading listings={listings} onClose={onClose} />
        </CardContent>
      )}
    >
      { renderDisplay }
    </ChplSkeletonGate>
  );
}

export default ChplCmsDisplay;

ChplCmsDisplay.propTypes = {
  onClose: func.isRequired,
};

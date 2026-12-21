import React, { useContext, useEffect, useState } from 'react';
import {
  Box, Button, ButtonGroup, Divider, Menu, MenuItem,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckIcon from '@mui/icons-material/Check';
import CloudDownloadOutlinedIcon from '@mui/icons-material/CloudDownloadOutlined';
import { ExportToCsv } from 'export-to-csv';
import { arrayOf, string } from 'prop-types';

import { useFetchSvaps } from 'api/standards';
import { ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { sortCqms } from 'services/cqms.service';
import { sortCriteria } from 'services/criteria.service';
import { FlagContext, UserContext, useAnalyticsContext } from 'shared/contexts';
import { listing as listingPropType } from 'shared/prop-types';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  noMargin: {
    margin: '0',
  },
  buttonGroup: {
    width: 'auto',
    [theme.breakpoints.down('md')]: {
      width: '100%',
    },
  },
  downloadButton: {
    padding: '0 16px',
    fontSize: '12px',
    [theme.breakpoints.down('md')]: {
      flex: '1 1 auto',
      minWidth: 0,
      justifyContent: 'flex-start',
      '& .MuiButton-label': {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        textAlign: 'left',
        whiteSpace: 'normal',
        lineHeight: 1.2,
        width: '100%',
      },
    },
  },
  toggleButton: {
    minWidth: '40px',
    padding: '9px 4px',
    [theme.breakpoints.down('md')]: {
      flex: '0 0 44px',
      minWidth: '44px',
      paddingLeft: 0,
      paddingRight: 0,
    },
  },
};

const csvOptions = {
  filename: 'listings',
  showLabels: true,
};

const allHeaders = [
  { headerName: 'CHPL ID', objectKey: 'chplProductNumber' },
  { headerName: 'Developer', objectKey: 'developerName', group: 'productData' },
  { headerName: 'Product', objectKey: 'productName', group: 'productData' },
  { headerName: 'Version', objectKey: 'versionName', group: 'productData' },
  { headerName: 'Certification Date', objectKey: 'certificationDate' },
  { headerName: 'Certification Status', objectKey: 'certificationStatusName' },
  { headerName: 'Details', objectKey: 'detailsLink' },
  { headerName: 'API Documentation - 170.315 (g)(7)', objectKey: 'apiDocumentation56', group: 'apiDocumentation' },
  { headerName: 'API Documentation - 170.315 (g)(9)', objectKey: 'apiDocumentation181', group: 'apiDocumentation' },
  { headerName: 'API Documentation - 170.315 (g)(10)', objectKey: 'apiDocumentation182', group: 'apiDocumentation' },
  { headerName: 'Service Base URL List', objectKey: 'serviceBaseUrlList', group: 'apiDocumentation' },
  { headerName: 'Mandatory Disclosures URL', objectKey: 'mandatoryDisclosures', group: 'apiDocumentation' },
  { headerName: 'Certification Criteria', objectKey: 'criteria' },
  { headerName: 'Clinical Quality Measures', objectKey: 'cqms' },
  { headerName: 'Total Surveillance', objectKey: 'surveillanceCount', group: 'compliance' },
  { headerName: 'Open Surveillance Non-conformities', objectKey: 'openSurveillanceNonConformityCount', group: 'compliance' },
  { headerName: 'Closed Surveillance Non-conformities', objectKey: 'closedSurveillanceNonConformityCount', group: 'compliance' },
  { headerName: 'Total Direct Reviews', objectKey: 'directReviewCount', group: 'compliance' },
  { headerName: 'Open Direct Review Non-conformities', objectKey: 'openDirectReviewNonConformityCount', group: 'compliance' },
  { headerName: 'Closed Direct Review Non-conformities', objectKey: 'closedDirectReviewNonConformityCount', group: 'compliance' },
  { headerName: 'Decertification Date', objectKey: 'decertificationDate' },
  { headerName: 'ONC-ACB', objectKey: 'acb' },
  { headerName: 'Practice Type', objectKey: 'practiceTypeName' },
  { headerName: 'Real World Testing Plans URL', objectKey: 'rwtPlansUrl', group: 'rwt' },
  { headerName: 'Real World Testing Results URL', objectKey: 'rwtResultsUrl', group: 'rwt' },
  { headerName: 'Risk Management Summary Information ', objectKey: 'riskManagementSummaryInformation' },
  { headerName: 'SVAP', objectKey: 'svap', group: 'svap' },
  { headerName: 'SVAP Notice URL', objectKey: 'svapNoticeUrl', group: 'svap' },
];

// Removed by HTI-5 once the hti-5-erd flag is on
const hti5ErdRemovedHeaders = ['riskManagementSummaryInformation', 'rwtPlansUrl'];
const hti5ErdRemovedCategories = ['riskManagementSummaryInformation'];

/* eslint object-curly-newline: ["error", { "minProperties": 5, "consistent": true }] */
const allCategories = [
  { name: 'CHPL ID', key: 'chplProductNumber', selected: true },
  { name: 'Product data', key: 'productData', selected: true },
  { name: 'Certification Date', key: 'certificationDate', selected: true },
  { name: 'Certification Status', key: 'certificationStatusName', selected: true },
  { name: 'Details', key: 'detailsLink', selected: true, hasDivider: true },
  { name: 'API Documentation', key: 'apiDocumentation' },
  { name: 'Certification Criteria', key: 'criteria' },
  { name: 'Clinical Quality Measures', key: 'cqms' },
  { name: 'Compliance', key: 'compliance' },
  { name: 'Decertification Date', key: 'decertificationDate' },
  { name: 'ONC-ACB', key: 'acb' },
  { name: 'Practice Type', key: 'practiceTypeName' },
  { name: 'Real World Testing', key: 'rwt' },
  { name: 'Risk Management Summary Information', key: 'riskManagementSummaryInformation' },
  { name: 'SVAP', key: 'svap' },
];

const parseSvapCsv = ({ svaps }, data) => {
  if (svaps.length === 0) { return 'N/A'; }
  return svaps
    .map((item) => ({
      ...item,
      display: item.criterion.number,
      svaps: item.values.map((id) => data.find((s) => s.svapId === id)),
    }))
    .sort((a, b) => sortCriteria(a.criterion, b.criterion))
    .map((item) => `${item.display} - ${item.svaps.map((svap) => `${svap?.replaced ? 'Replaced | ' : ''}${svap?.regulatoryTextCitation}: ${svap?.approvedStandardVersion}`).join(';')}`)
    .join('\n');
};

// One shared default, so a caller that leaves out `listings` doesn't trigger the
// effect below on every render
const noListings = [];

function ChplDownloadListings({ listings: initialListings = noListings, toggled = [] }) {
  const { analytics } = useAnalyticsContext();
  const { hti5ErdIsOn } = useContext(FlagContext);
  const { hasAnyRole } = useContext(UserContext);
  const [anchor, setAnchor] = useState(null);
  const [categories, setCategories] = useState(allCategories.map((h) => ({
    ...h,
    selected: toggled.includes(h.key) ? !h.selected : h.selected,
  })));
  const [listings, setListings] = useState([]);
  const [open, setOpen] = useState(false);
  const [svaps, setSvaps] = useState([]);
  const svapQuery = useFetchSvaps();

  useEffect(() => {
    setListings(initialListings.map((listing) => ({
      ...listing,
      developerName: listing.developer.name,
      productName: listing.product.name,
      versionName: listing.version.name,
      decertificationDate: listing.decertificationDate ?? '',
      certificationStatusName: listing.certificationStatus.name,
      acb: listing.certificationBody.name,
      practiceTypeName: listing.practiceType?.name ?? '',
      detailsLink: `https://chpl.healthit.gov/#/listing/${listing.id}`,
      criteria: [...listing.criteriaMet].sort(sortCriteria).map((cc) => `${cc.number}: ${cc.title}`).join('\n'),
      cqms: listing.cqmsMet.map((cqm) => ({ ...cqm, name: cqm.number })).sort(sortCqms).map((cqm) => cqm.number).join('\n'),
      apiDocumentation56: listing.apiDocumentation.find((cc) => cc.criterion.id === 56)?.value || '',
      apiDocumentation181: listing.apiDocumentation.find((cc) => cc.criterion.id === 181)?.value || '',
      apiDocumentation182: listing.apiDocumentation.find((cc) => cc.criterion.id === 182)?.value || '',
      serviceBaseUrlList: listing.serviceBaseUrlList?.value || '',
      rwtPlansUrl: listing.rwtPlansUrl || '',
      rwtResultsUrl: listing.rwtResultsUrl || '',
      svap: parseSvapCsv(listing, svaps),
      svapNoticeUrl: listing.svapNoticeUrl || '',
      riskManagementSummaryInformation: listing.riskManagementSummaryInformation?.value || 'The certified health IT developer does not currently supply a Predictive DSI as part of its Health IT Module',
    })));
  }, [initialListings]);

  useEffect(() => {
    if (svapQuery.isLoading || !svapQuery.isSuccess) {
      return;
    }
    setSvaps(svapQuery.data);
  }, [svapQuery.data, svapQuery.isLoading, svapQuery.isSuccess]);

  const isHti5ErdRemoved = (category) => hti5ErdIsOn && hti5ErdRemovedCategories.includes(category.key);

  const canDownload = () => categories.some((cat) => cat.selected && !isHti5ErdRemoved(cat));

  const handleClick = (e) => {
    if (analytics) {
      eventTrack({
        ...analytics,
        event: 'Open Download File Column Selector',
      });
    }
    setAnchor(e.currentTarget);
    setOpen(true);
  };

  const handleClose = () => {
    setAnchor(null);
    setOpen(false);
  };

  const handleDownload = () => {
    const activeCategories = categories.filter((cat) => cat.selected).map((cat) => cat.key);
    const csvExporter = new ExportToCsv({
      ...csvOptions,
      headers: allHeaders.filter((h) => ((activeCategories.includes(h.objectKey) || activeCategories.includes(h.group)) && (!hti5ErdIsOn || !hti5ErdRemovedHeaders.includes(h.objectKey)))),
    });
    if (analytics) {
      eventTrack({
        ...analytics,
        event: 'Download Results',
        label: listings.length,
      });
    }
    csvExporter.generateCsv(listings);
  };

  const toggle = (header) => {
    if (analytics) {
      eventTrack({
        ...analytics,
        event: `${header.selected ? 'Deselect' : 'Select'} Download File Column`,
        label: header.name,
      });
    }
    setCategories((previous) => previous.map((p) => ({
      ...p,
      selected: header.key === p.key ? !p.selected : p.selected,
    })));
  };

  return (
    <>
      <ButtonGroup sx={styles.buttonGroup} color="primary" size="small" variant="outlined">
        <Button
          sx={styles.downloadButton}
          onClick={handleDownload}
          disabled={!canDownload()}
          color="primary"
          size="small"
          id="download-listings"
          endIcon={<CloudDownloadOutlinedIcon />}
        >
          Download
          {' '}
          { listings.length }
          {' '}
          Result
          { listings.length !== 1 ? 's' : '' }
        </Button>
        <ChplTooltip title="Select columns to download">
          <Button
            aria-controls="download-listings-menu"
            aria-haspopup="true"
            onClick={handleClick}
            color="primary"
            size="small"
            id="open-download-listings-menu"
            sx={{ ...styles.noMargin, ...styles.toggleButton }}
          >
            <ArrowDropDownIcon />
          </Button>
        </ChplTooltip>
      </ButtonGroup>
      <Menu
        id="download-listings-menu"
        open={open}
        anchorEl={anchor}
        keepMounted
        onClose={handleClose}
        variant="selectedMenu"
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          paper: {
            style: {
              alignItems: 'center',
              borderRadius: '0 0 8px 8px',
              border: `1px solid ${palette.grey}`,
              boxShadow: 'rgb(149 157 165 / 40%) 0px 6px 16px 6px',
              backgroundColor: '#fff',
            },
          },
        }}
      >
        { categories.filter((c) => (c.key !== 'svap' || hasAnyRole(['chpl-admin', 'chpl-onc'])) && !isHti5ErdRemoved(c)).map((c) => [
          <MenuItem
            onClick={() => toggle(c)}
            key={c.key}
            selected={c.selected}
            style={{ gap: '8px', padding: '8px 16px' }}
          >
            <Box component="span" sx={utilStyles.srOnly}>{ c.selected ? 'selected: ' : 'not selected: '}</Box>
            { c.selected ? <CheckIcon /> : <CheckBoxOutlineBlankIcon color="primary" /> }
            { c.name }
          </MenuItem>,
          c.hasDivider && <Divider sx={styles.noMargin} />,
        ])}
      </Menu>
    </>
  );
}

export default ChplDownloadListings;

ChplDownloadListings.propTypes = {
  listings: arrayOf(listingPropType),
  toggled: arrayOf(string),
};

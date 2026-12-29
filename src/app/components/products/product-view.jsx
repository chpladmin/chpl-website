import React, { useContext, useEffect, useState } from 'react';
import {
  Accordion,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CallMergeIcon from '@mui/icons-material/CallMerge';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Email from '@mui/icons-material/Email';
import Phone from '@mui/icons-material/Phone';
import Person from '@mui/icons-material/Person';
import { func, number } from 'prop-types';

import ChplProductHistory from 'components/activity/product-history';
import { ChplLink, ChplTextField, ChplTooltip } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { getDisplayDateFormat } from 'services/date-util';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import { product as productPropType } from 'shared/prop-types';
import { palette, utilStyles } from 'themes';

const compareListings = (a, b) => {
  if (a.certificationDay < b.certificationDay) { return 1; }
  if (a.certificationDay > b.certificationDay) { return -1; }
  return a.chplProductNumber < b.chplProductNumber ? -1 : 1;
};

const styles = {
  ...utilStyles,
  buttonGroupMenu: {
    width: '200px !important',
    right: '200px !important',
  },
  products: {
    borderRadius: '4px',
    display: 'flex',
    flexDirection: 'column',
    borderColor: palette.divider,
    borderWidth: '.5px',
    borderStyle: 'solid',
    padding: '0px',
    backgroundColor: palette.white,
  },
  productsSummary: {
    backgroundColor: `${palette.white} !important`,
    borderRadius: '4px',
    borderBottom: `.5px solid ${palette.divider}`,
    width: '100%',
    padding: '0 4px',
  },
  chplIdFirstColumn: {
    width: '132px',
  },
  buttonGroup: {
    minWidth: '40px',
  },
  buttonGroupMiddle: {
    minWidth: '40px',
    borderRadius: 0,
    margin: '0 -1px',
  },
};

function ChplProductView({ product, productCount, dispatch }) {
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole } = useContext(UserContext);
  const [active, setActive] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [listings, setListings] = useState([]);
  const [selectedVersion, setSelectedVersion] = useState('all');
  const [surveillance, setSurveillance] = useState('');
  const [options, setOptions] = useState([{ id: 'all', version: 'All' }]);
  const [editAnchorEl, setEditAnchorEl] = useState(null);
  const [splitAnchorEl, setSplitAnchorEl] = useState(null);
  const [mergeAnchorEl, setMergeAnchorEl] = useState(null);

  useEffect(() => {
    setOptions([{ id: 'all', version: 'All' }].concat([...product.versions].sort((a, b) => (a.id < b.id ? 1 : -1))));
    const rollup = product.versions
      .flatMap((version) => version.listings)
      .reduce((obj, l) => ({
        ...obj,
        open: obj.open + l.openSurveillanceCount,
        closed: obj.closed + l.closedSurveillanceCount,
        active: obj.active + (['Active', 'Suspended by ONC', 'Suspended by ONC-ACB'].includes(l.certificationStatus) ? 1 : 0),
        total: obj.total + 1,
      }), {
        open: 0, closed: 0, active: 0, total: 0,
      });
    setSurveillance(`${rollup.open} open / ${rollup.open + rollup.closed} surveillance${(rollup.open + rollup.closed) !== 1 ? 's' : ''}`);
    setActive(`${rollup.active} active / ${rollup.total} listing${rollup.total !== 1 ? 's' : ''}`);
  }, [product]);

  useEffect(() => {
    setListings(product.versions
      .filter((version) => selectedVersion === 'all' || version.id === selectedVersion)
      .flatMap((version) => version.listings)
      .sort(compareListings));
  }, [product, selectedVersion]);

  const getIcon = () => (expanded
    ? (
      <>
        <Typography color="primary" variant="body2">Hide Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" sx={styles.rotate} />
      </>
    )
    : (
      <>
        <Typography color="primary" variant="body2">Show Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" />
      </>
    ));

  const handleAccordionChange = () => {
    eventTrack({
      ...analytics,
      event: expanded ? 'Hide Product' : 'Show Product',
    });
    setExpanded((prev) => !prev);
  };

  const handleMenuClick = (setter) => (event) => {
    setter(event.currentTarget);
  };

  const handleMenuClose = (setter) => () => {
    setter(null);
  };

  const handleAction = (action, payload) => () => {
    setEditAnchorEl(null);
    setSplitAnchorEl(null);
    setMergeAnchorEl(null);
    dispatch({ action, payload });
  };

  return (
    <Accordion
      sx={styles.products}
      onChange={() => handleAccordionChange(product)}
    >
      <AccordionSummary
        expandIcon={getIcon(product)}
        sx={styles.productsSummary}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Typography sx={styles.chplIdFirstColumn} variant="body1">
            { product.name }
          </Typography>
          <Typography variant="body2">
            { surveillance }
          </Typography>
          <Typography variant="body2">
            { active }
          </Typography>
          <Typography variant="body2">
            { product.versions.length }
            {' '}
            version
            { product.versions.length !== 1 ? 's' : '' }
          </Typography>
        </Box>
      </AccordionSummary>
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            mb: 4,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{
            minWidth: '35%',
          }}
          >
            <ChplTextField
              id="version"
              name="version"
              label="Version"
              select
              value={selectedVersion}
              onChange={(event) => setSelectedVersion(event.target.value)}
            >
              { options.map((option) => (
                <MenuItem key={option.id} value={option.id}>
                  {option.version}
                </MenuItem>
              ))}
            </ChplTextField>
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'stretch',
              gap: '8px',
            }}
          >
            { hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb'])
              && (
                <ChplProductHistory
                  product={product}
                />
              )}
            { hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb'])
              && (
                <>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'row',
                    }}
                  >
                    <ChplTooltip title="Edit">
                      <Button
                        variant="contained"
                        color="primary"
                        size="small"
                        sx={styles.buttonGroup}
                        aria-label="Edit"
                        id={`edit-${product.id}`}
                        onClick={handleMenuClick(setEditAnchorEl)}
                      >
                        <EditOutlinedIcon htmlColor="#fff" />
                      </Button>
                    </ChplTooltip>
                    <Menu
                      anchorEl={editAnchorEl}
                      open={!!editAnchorEl}
                      onClose={handleMenuClose(setEditAnchorEl)}
                      sx={styles.buttonGroupMenu}
                    >
                      <MenuItem
                        onClick={handleAction('editProduct', product)}
                      >
                        Edit Product
                      </MenuItem>
                      <MenuItem
                        onClick={handleAction('editVersion', {
                          version: product.versions.find((v) => v.id === selectedVersion),
                          productId: product.id,
                        })}
                        disabled={selectedVersion === 'all'}
                      >
                        Edit Version
                      </MenuItem>
                    </Menu>
                    <ChplTooltip title="Split">
                      <Button
                        variant="outlined"
                        color="primary"
                        size="small"
                        sx={styles.buttonGroupMiddle}
                        aria-label="Split"
                        id={`split-${product.id}`}
                        onClick={handleMenuClick(setSplitAnchorEl)}
                      >
                        <CallSplitIcon color="primary" />
                      </Button>
                    </ChplTooltip>
                    <Menu
                      anchorEl={splitAnchorEl}
                      open={!!splitAnchorEl}
                      onClose={handleMenuClose(setSplitAnchorEl)}
                      sx={styles.buttonGroupMenu}
                    >
                      <MenuItem
                        onClick={handleAction('split', product)}
                        disabled={product.versions.length < 2}
                      >
                        Split Product
                      </MenuItem>
                      <MenuItem
                        onClick={handleAction('splitVersion', { product, version: selectedVersion })}
                        disabled={selectedVersion === 'all' || product.versions.find((v) => v.id === selectedVersion).listings.length < 2}
                      >
                        Split Version
                      </MenuItem>
                    </Menu>
                    { hasAnyRole(['chpl-admin', 'chpl-onc'])
                      && (
                        <ChplTooltip title="Merge">
                          <Button
                            variant="outlined"
                            color="primary"
                            size="small"
                            sx={styles.buttonGroup}
                            aria-label="Merge"
                            id={`merge-${product.id}`}
                            onClick={handleMenuClick(setMergeAnchorEl)}
                          >
                            <CallMergeIcon color="primary" />
                          </Button>
                        </ChplTooltip>
                      )}
                    { hasAnyRole(['chpl-admin', 'chpl-onc'])
                      && (
                        <Menu
                          anchorEl={mergeAnchorEl}
                          open={!!mergeAnchorEl}
                          onClose={handleMenuClose(setMergeAnchorEl)}
                          sx={styles.buttonGroupMenu}
                        >
                          <MenuItem
                            onClick={handleAction('merge', product)}
                            disabled={productCount < 2}
                          >
                            Merge Product
                          </MenuItem>
                          <MenuItem
                            onClick={handleAction('mergeVersion', { product, version: selectedVersion })}
                            disabled={selectedVersion === 'all' || product.versions.length < 2}
                          >
                            Merge Version
                          </MenuItem>
                        </Menu>
                      )}
                  </Box>
                </>
              )}
          </Box>
        </Box>
        { product.contact
          && (
            <>
              <Typography variant="body1">Contact Information</Typography>
              <Box
                sx={{
                  display: 'flex',
                  gap: '8px',
                  pt: '8px',
                  pb: '16px',
                  flexDirection: 'row',
                }}
              >
                <ChplTooltip title="Full Name">
                  <Person />
                </ChplTooltip>
                <Typography variant="body2">{ product.contact.fullName }</Typography>
                <ChplTooltip title="Email Address">
                  <Email />
                </ChplTooltip>
                <Typography variant="body2">{ product.contact.email }</Typography>
                <ChplTooltip title="Phone Number">
                  <Phone />
                </ChplTooltip>
                <Typography variant="body2">{ product.contact.phoneNumber }</Typography>
              </Box>
            </>
          )}
        { product.ownerHistory?.length > 0
          && (
            <Card style={{ marginBottom: '16px' }}>
              <TableContainer>
                <Table aria-label="Ownership History table">
                  <TableHead>
                    <TableRow>
                      <TableCell>Previous Owner</TableCell>
                      <TableCell>Transfer Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    { product.ownerHistory.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{ item.developer.name }</TableCell>
                        <TableCell>{ getDisplayDateFormat(item.transferDay) }</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          )}
        <Card>
          <TableContainer>
            <Table aria-label="Listings table">
              <TableHead>
                <TableRow>
                  <TableCell>CHPL ID</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell># Non-conformities</TableCell>
                  <TableCell>Certification Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                { listings.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <ChplLink
                        href={`#/listing/${item.id}`}
                        text={item.chplProductNumber}
                        analytics={{
                          ...analytics,
                          event: 'Navigate to Listing Details Page',
                          label: item.chplProductNumber,
                          aggregationName: product.name,
                        }}
                        external={false}
                        router={{ sref: 'listing', params: { id: item.id } }}
                      />
                    </TableCell>
                    <TableCell>{ item.certificationStatus }</TableCell>
                    <TableCell>
                      { item.openSurveillanceNonConformityCount }
                      {' open / '}
                      { item.closedSurveillanceNonConformityCount }
                      {' closed'}
                    </TableCell>
                    <TableCell>{ getDisplayDateFormat(item.certificationDay) }</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </CardContent>
    </Accordion>
  );
}

export default ChplProductView;

ChplProductView.propTypes = {
  product: productPropType.isRequired,
  productCount: number.isRequired,
  dispatch: func.isRequired,
};

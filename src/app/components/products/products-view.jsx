import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
} from '@mui/material';
import Skeleton from '@mui/material/Skeleton';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { arrayOf, bool, func } from 'prop-types';

import ChplProductView from './product-view';

import { ChplFilterLayout, ChplFilterSearchBar, useFilterContext } from 'components/filter';
import { ChplFilterSearchBarLoading } from 'components/filter/filter-search-bar';
import { compareStrings } from 'services/sort.service';
import { product as productPropType } from 'shared/prop-types';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  tableResultsHeaderContainer: {
    display: 'grid',
    gap: '8px',
    margin: '8px',
    gridTemplateColumns: '1fr',
    alignItems: 'center',
    justifyContent: 'space-between',
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: 'auto auto',
    },
  },
  resultsContainer: {
    display: 'grid',
    gap: '8px',
    justifyContent: 'start',
    gridTemplateColumns: 'auto auto',
    alignItems: 'center',
  },
  wrap: {
    flexFlow: 'wrap',
  },
};

// The products card is narrow, so its filter panel has a size of its own
const filterPanelWidth = { xs: '300px', sm: '600px', md: '750px' };

const loadingStyles = {
  // Same height, padding and border as a closed product's AccordionSummary
  product: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    minHeight: '48px',
    padding: '0 20px',
    border: `.5px solid ${palette.skeletonBorder}`,
    borderRadius: '4px',
  },
  showDetails: {
    display: 'flex',
    alignItems: 'center',
  },
};

// The products come with the developer, so this card only waits as part of the
// developer page. Set `announce` false when an enclosing skeleton already
// reports the loading status to assistive technology
function ChplProductsViewLoading({ announce = true }) {
  return (
    <Box>
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading products</Box>}
      <Card>
        <CardHeader title="Products" />
        <CardContent>
          <ChplFilterSearchBarLoading announce={false} hideSearchTerm />
          <Box sx={styles.tableResultsHeaderContainer}>
            <Box sx={[styles.resultsContainer, styles.wrap]}>
              <Typography variant="subtitle2">Search Results:</Typography>
              <Skeleton variant="text" width="64px" aria-hidden="true" />
            </Box>
          </Box>
          {[...Array(4)].map((_product, idx) => (
            // eslint-disable-next-line react/no-array-index-key
            <Box key={idx} sx={loadingStyles.product}>
              <Skeleton variant="text" width="132px" aria-hidden="true" />
              <Skeleton variant="text" width="140px" aria-hidden="true" />
              <Skeleton variant="text" width="110px" aria-hidden="true" />
              <Skeleton variant="text" width="70px" aria-hidden="true" />
              <Box sx={loadingStyles.showDetails}>
                <Typography color="text.disabled" variant="body2">Show Details</Typography>
                <ExpandMoreIcon color="disabled" fontSize="large" />
              </Box>
            </Box>
          ))}
        </CardContent>
      </Card>
    </Box>
  );
}

ChplProductsViewLoading.propTypes = {
  announce: bool,
};

const includeListing = (listing, params) => {
  let include = true;
  if (params.certificationStatuses) {
    include = include && params.certificationStatuses.includes(listing.certificationStatus);
  }
  if (params.hasHadComplianceActivity === 'true') {
    include = include && (listing.closedSurveillanceCount > 0 || listing.openSurveillanceCount > 0);
  }
  if (params.hasHadComplianceActivity === 'false') {
    include = include && listing.closedSurveillanceCount === 0 && listing.openSurveillanceCount === 0;
  }
  if (params.nonConformityOptionsOperator === 'or') {
    const opts = params.nonConformityOptions.split(',');
    let meets = 0;
    if (opts.includes('closed_nonconformity') && listing.closedSurveillanceNonConformityCount > 0) { meets += 1; }
    if (opts.includes('never_nonconformity') && listing.closedSurveillanceNonConformityCount === 0 && listing.openSurveillanceNonConformityCount === 0) { meets += 1; }
    if (opts.includes('not_closed_nonconformity') && listing.closedSurveillanceNonConformityCount === 0) { meets += 1; }
    if (opts.includes('not_never_nonconformity') && (listing.closedSurveillanceNonConformityCount > 0 || listing.openSurveillanceNonConformityCount > 0)) { meets += 1; }
    if (opts.includes('not_open_nonconformity') && listing.openSurveillanceNonConformityCount === 0) { meets += 1; }
    if (opts.includes('open_nonconformity') && listing.openSurveillanceNonConformityCount > 0) { meets += 1; }
    include = include && meets > 0;
  }
  if (params.nonConformityOptionsOperator === 'and') {
    const opts = params.nonConformityOptions.split(',');
    if (opts.includes('closed_nonconformity')) { include = include && listing.closedSurveillanceNonConformityCount > 0; }
    if (opts.includes('never_nonconformity')) { include = include && listing.closedSurveillanceNonConformityCount === 0 && listing.openSurveillanceNonConformityCount === 0; }
    if (opts.includes('not_closed_nonconformity')) { include = include && listing.closedSurveillanceNonConformityCount === 0; }
    if (opts.includes('not_never_nonconformity')) { include = include && (listing.closedSurveillanceNonConformityCount > 0 || listing.openSurveillanceNonConformityCount > 0); }
    if (opts.includes('not_open_nonconformity')) { include = include && listing.openSurveillanceNonConformityCount === 0; }
    if (opts.includes('open_nonconformity')) { include = include && listing.openSurveillanceNonConformityCount > 0; }
  }
  return include;
};

const sortProducts = (a, b) => compareStrings(a.name, b.name);

function ChplProductsView({ products = [], dispatch }) {
  const { queryParams } = useFilterContext();
  const [displayedProducts, setDisplayedProducts] = useState([]);
  const [params, setParams] = useState({});

  useEffect(() => {
    setParams(queryParams());
  }, [queryParams]);

  useEffect(() => {
    setDisplayedProducts(products
      .map((product) => ({
        ...product,
        versions: product.versions.map((version) => ({
          ...version,
          listings: version.listings.filter((listing) => includeListing(listing, params)),
        })).filter((version) => version.listings.length > 0),
      }))
      .filter((product) => product.versions.length > 0));
  }, [params, products]);

  return (
    <Card>
      <CardHeader
        title="Products"
      />
      <CardContent>
        <ChplFilterSearchBar
          hideSearchTerm
          panelWidth={filterPanelWidth}
        />
        <ChplFilterLayout mobileOnly>
          <Box sx={styles.tableResultsHeaderContainer}>
            <Box sx={[styles.resultsContainer, styles.wrap]}>
              <Typography variant="subtitle2">Search Results:</Typography>
              { displayedProducts.length === 0
              && (
                <>
                  No results found
                </>
              )}
              { displayedProducts.length > 0
              && (
                <Typography variant="body2">
                  { displayedProducts.length }
                  {' '}
                  Result
                  { displayedProducts.length === 1 ? '' : 's' }
                </Typography>
              )}
            </Box>
          </Box>
          { [...displayedProducts]
            .sort((a, b) => sortProducts(a, b))
            .map((product) => (
              <ChplProductView
                key={product.id}
                product={product}
                productCount={displayedProducts.length}
                dispatch={dispatch}
              />
            ))}
        </ChplFilterLayout>
      </CardContent>
    </Card>
  );
}

export default ChplProductsView;
export { ChplProductsViewLoading };

ChplProductsView.propTypes = {
  products: arrayOf(productPropType),
  dispatch: func.isRequired,
};

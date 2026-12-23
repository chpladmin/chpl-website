import React, { useState } from 'react';
import {
  Box,
  Chip,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
} from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import { createPortal } from 'react-dom';
import {
  arrayOf,
  bool,
  func,
  node,
  number,
  shape,
  string,
} from 'prop-types';

import {
  ChplCompareListingHeader,
  ChplComparePager,
  ChplCompareStatus,
  ChplCompareToolbar,
  STICKY_TABS_HEIGHT,
} from './compare-shared';
import {
  getCoverage,
  getCqmKey,
  getCqmStatus,
  getCriterionStatus,
  getDifferences,
  getFacts,
  groupCriteria,
} from './compare-utils';

import { getDisplayDateFormat } from 'services/date-util';
import { listing as listingPropType } from 'shared/prop-types';
import { theme } from 'themes';

const MAX_VISIBLE = 4;
const BAR_HEIGHT = 56;

const DIFFERS = '#fff1cc';
const DIFFERS_BORDER = '#9c6b00';

// The same grid for the pinned headers and every row, so values sit under their product
const gridFor = (n) => ({
  display: 'grid',
  gridTemplateColumns: {
    xs: `repeat(${n}, minmax(0, 1fr))`,
    md: `minmax(180px, 1.3fr) repeat(${n}, minmax(0, 1fr))`,
  },
  gap: '8px 16px',
  alignItems: 'start',
});

// One row: a label, then one value per product. `differs` highlights it in amber
// and says so in text
function Row({
  children,
  columns,
  differs,
  id,
  label,
}) {
  return (
    <Box
      component="li"
      id={id}
      sx={{
        ...gridFor(columns),
        backgroundColor: differs ? DIFFERS : 'transparent',
        borderBottom: '1px solid',
        borderColor: 'divider',
        borderLeft: `4px solid ${differs ? DIFFERS_BORDER : 'transparent'}`,
        padding: '10px 12px',
      }}
    >
      <Typography variant="body2" sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, fontWeight: 600, overflowWrap: 'anywhere' }}>
        { label }
        { differs && (
          <Box component="span" sx={{ color: '#5f3b00', ml: 1, fontWeight: 700 }}>(differs)</Box>
        )}
      </Typography>
      { children }
    </Box>
  );
}

Row.propTypes = {
  children: node.isRequired,
  columns: number.isRequired,
  differs: bool,
  id: string,
  label: string.isRequired,
};

Row.defaultProps = {
  differs: false,
  id: undefined,
};

// Slim column headers (just the product names) that stick to the top while the
// rows under them scroll. Each list has its own, so the names float with the data
// and hand over to the next group's headers when that group begins
function NameHeader({ listings, shown }) {
  return (
    <Box
      component="div"
      role="presentation"
      sx={{
        ...gridFor(shown.length),
        backgroundColor: '#e6f1f9',
        borderBottom: '2px solid #599bde',
        boxShadow: '0 3px 6px rgba(18,41,83,0.12)',
        padding: '8px 12px',
        position: 'sticky',
        top: `${STICKY_TABS_HEIGHT + BAR_HEIGHT}px`,
        zIndex: 1,
      }}
    >
      <Box sx={{ display: { xs: 'none', md: 'block' } }} />
      { shown.map((i) => (
        <Typography key={listings[i].id} variant="subtitle2" sx={{ color: '#122953', overflowWrap: 'anywhere' }}>
          { listings[i].product.name }
        </Typography>
      ))}
    </Box>
  );
}

NameHeader.propTypes = {
  listings: arrayOf(listingPropType).isRequired,
  shown: arrayOf(number).isRequired,
};

// Design 1: product headers sit on top while section tabs (a side menu on wide
// screens) switch what is shown. Rows that differ are highlighted. On narrow
// screens one product is shown at a time, chosen from a list
function ChplCompareDesignOne({
  analytics,
  cqms,
  criteria,
  hasMoreLoading,
  listings,
  onRemove,
  pagerSlot,
}) {
  const narrow = useMediaQuery(theme.breakpoints.down('md'));
  const [section, setSection] = useState('details');
  const [selectedId, setSelectedId] = useState(undefined);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [offset, setOffset] = useState(0);

  const selectedIndex = Math.max(listings.findIndex((l) => l.id === selectedId), 0);
  // Wide screens show up to four products at a time; the arrows page through the rest
  const start = Math.min(offset, Math.max(listings.length - MAX_VISIBLE, 0));
  const shown = narrow
    ? [selectedIndex]
    : listings.map((l, i) => i).slice(start, start + MAX_VISIBLE);
  const paged = !narrow && listings.length > MAX_VISIBLE;
  const differs = (statusFor) => new Set(listings.map(statusFor)).size > 1;
  const facts = getFacts(listings, getDisplayDateFormat);
  const summary = getDifferences(listings, criteria, cqms, getDisplayDateFormat);
  const counts = {
    details: summary.facts.length,
    criteria: summary.criteriaDiffering.length,
    cqms: summary.cqmsDiffering.length,
  };

  const tabLabel = (text, count) => (
    <Box display="flex" alignItems="center" gap="8px" textAlign="left">
      { text }
      { count > 0 && <Chip size="small" label={`${count} differ`} sx={{ backgroundColor: DIFFERS, color: '#5f3b00', fontWeight: 600 }} /> }
    </Box>
  );

  return (
    <Box aria-busy={hasMoreLoading}>
      { paged && pagerSlot && createPortal(
        <ChplComparePager
          canBack={start > 0}
          canForward={start + MAX_VISIBLE < listings.length}
          first={start + 1}
          last={start + shown.length}
          total={listings.length}
          onBack={() => setOffset(Math.max(start - 1, 0))}
          onForward={() => setOffset(start + 1)}
        />,
        pagerSlot,
      )}
      <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap="24px">
        <Box sx={{
          minWidth: { md: '230px' }, backgroundColor: 'secondary.main', borderRadius: '8px', padding: '8px', alignSelf: 'flex-start',
        }}
        >
          <Tabs
            orientation={narrow ? 'horizontal' : 'vertical'}
            variant={narrow ? 'scrollable' : 'standard'}
            value={section}
            onChange={(e, value) => setSection(value)}
            aria-label="Comparison sections"
            TabIndicatorProps={{ sx: { display: 'none' } }}
          >
            <Tab
              value="details"
              icon={<InfoOutlinedIcon />}
              iconPosition="start"
              label={tabLabel('Product details', counts.details)}
              id="compare-tab-details"
              aria-controls="compare-panel"
              sx={{ justifyContent: 'flex-start', borderRadius: '8px', '&.Mui-selected': { backgroundColor: '#fff', boxShadow: 1 } }}
            />
            <Tab
              value="criteria"
              icon={<VerifiedIcon />}
              iconPosition="start"
              label={tabLabel('Certification criteria', counts.criteria)}
              id="compare-tab-criteria"
              aria-controls="compare-panel"
              sx={{ justifyContent: 'flex-start', borderRadius: '8px', '&.Mui-selected': { backgroundColor: '#fff', boxShadow: 1 } }}
            />
            <Tab
              value="cqms"
              icon={<AssignmentTurnedInIcon />}
              iconPosition="start"
              label={tabLabel('Quality measures', counts.cqms)}
              id="compare-tab-cqms"
              aria-controls="compare-panel"
              sx={{ justifyContent: 'flex-start', borderRadius: '8px', '&.Mui-selected': { backgroundColor: '#fff', boxShadow: 1 } }}
            />
          </Tabs>
          <Box display="flex" justifyContent="center" mt={2} mb={1}>
            <ChplCompareToolbar iconOnly analytics={analytics} criteria={criteria} cqms={cqms} listings={listings} />
          </Box>
        </Box>

        <Box flex={1} minWidth={0}>
          <Box
            sx={{
              alignItems: 'center',
              backgroundColor: '#fff',
              display: 'flex',
              justifyContent: 'flex-end',
              minHeight: `${BAR_HEIGHT}px`,
              padding: '0 12px',
              position: 'sticky',
              top: `${STICKY_TABS_HEIGHT}px`,
              zIndex: 3,
            }}
          >
            <FormControlLabel
              control={<Switch checked={differencesOnly} onChange={(e) => setDifferencesOnly(e.target.checked)} />}
              label="Show only differences"
            />
          </Box>
          { narrow && (
            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel id="compare-listing-select-label">Product shown</InputLabel>
              <Select
                labelId="compare-listing-select-label"
                label="Product shown"
                value={listings[selectedIndex].id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                { listings.map((l) => (
                  <MenuItem key={l.id} value={l.id}>{ `${l.product.name} (${l.chplProductNumber})` }</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          <Box
            component="ul"
            aria-label="Products being compared"
            sx={{
              ...gridFor(shown.length),
              backgroundColor: '#fff',
              borderBottom: '2px solid',
              borderColor: 'divider',
              boxShadow: '0 4px 8px rgba(0,0,0,0.06)',
              listStyle: 'none',
              margin: 0,
              padding: '12px',
            }}
          >
            <Box component="li" aria-hidden="true" sx={{ display: { xs: 'none', md: 'block' }, listStyle: 'none' }} />
            { shown.map((i) => (
              <Box
                component="li"
                key={listings[i].id}
                sx={{
                  listStyle: 'none', minWidth: 0, borderTop: '4px solid #156dac', backgroundColor: '#e6f1f9', padding: '8px', borderRadius: '4px',
                }}
              >
                <ChplCompareListingHeader
                  analytics={analytics}
                  canRemove={listings.length > 2}
                  compact
                  showMarker={false}
                  index={i}
                  listing={listings[i]}
                  onRemove={onRemove}
                />
              </Box>
            ))}
          </Box>

          <Box id="compare-panel" role="tabpanel" aria-labelledby={`compare-tab-${section}`} mt={1}>
            { section === 'details' && (
              <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                { facts.filter((f) => !differencesOnly || f.differs).map((fact) => (
                  <Row key={fact.label} columns={shown.length} differs={fact.differs} label={fact.label}>
                    { shown.map((i) => (
                      <Typography key={listings[i].id} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                        { fact.values[i] || 'None' }
                      </Typography>
                    ))}
                  </Row>
                ))}
              </Box>
            )}

            { section === 'criteria' && groupCriteria(criteria).map((group) => {
              const rows = group.criteria.filter((c) => !differencesOnly || differs((l) => getCriterionStatus(l, c)));
              if (rows.length === 0) { return null; }
              return (
                <Box key={group.key} component="section" aria-label={group.name} mt={2}>
                  <Typography
                    variant="h3"
                    sx={{
                      fontSize: '1rem', fontWeight: 700, color: '#122953', borderBottom: '2px solid #599bde', pb: 0.5,
                    }}
                  >
                    { group.name }
                  </Typography>
                  <NameHeader listings={listings} shown={shown} />
                  <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                    { rows.map((criterion) => (
                      <Row
                        key={criterion.id}
                        id={`criterion-${criterion.id}`}
                        columns={shown.length}
                        differs={getCoverage(listings, criterion) === 'some'}
                        label={`${criterion.removed ? 'Removed | ' : ''}${criterion.number}: ${criterion.title}`}
                      >
                        { shown.map((i) => (
                          <Box key={listings[i].id}>
                            <ChplCompareStatus status={getCriterionStatus(listings[i], criterion)} />
                          </Box>
                        ))}
                      </Row>
                    ))}
                  </Box>
                </Box>
              );
            })}

            { section === 'cqms' && (
              <Box>
                <NameHeader listings={listings} shown={shown} />
                <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  { cqms.length === 0 && <Typography>None of these products attest to clinical quality measures.</Typography> }
                  { cqms.filter((c) => !differencesOnly || differs((l) => getCqmStatus(l, c))).map((cqm) => (
                    <Row
                      key={cqm.id}
                      id={`cqm-${cqm.id}`}
                      columns={shown.length}
                      differs={differs((l) => getCqmStatus(l, cqm))}
                      label={`${getCqmKey(cqm)}: ${cqm.title}`}
                    >
                      { shown.map((i) => (
                        <Box key={listings[i].id}>
                          <ChplCompareStatus status={getCqmStatus(listings[i], cqm)} />
                        </Box>
                      ))}
                    </Row>
                  ))}
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

ChplCompareDesignOne.propTypes = {
  analytics: shape({}).isRequired,
  cqms: arrayOf(shape({})).isRequired,
  criteria: arrayOf(shape({})).isRequired,
  hasMoreLoading: bool.isRequired,
  listings: arrayOf(listingPropType).isRequired,
  onRemove: func.isRequired,
  pagerSlot: shape({}),
};

ChplCompareDesignOne.defaultProps = {
  pagerSlot: null,
};

export default ChplCompareDesignOne;

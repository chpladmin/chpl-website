import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  Tab,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
} from '@mui/material';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import CloseIcon from '@mui/icons-material/Close';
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
  ChplComparePager,
  ChplCompareStatus,
  ChplCompareToolbar,
  STICKY_TABS_HEIGHT,
} from './compare-shared';
import {
  getCqmKey,
  getCqmStatus,
  getCriterionStatus,
  getDifferences,
  getFacts,
  groupCriteria,
} from './compare-utils';

import ChplBrowserComparedWidget from 'components/browser/browser-compared-widget';
import CmsButton from 'components/cms-widget/cms-button';
import { usePageState } from 'components/page-state';
import { ChplLink } from 'components/util';
import { getDisplayDateFormat } from 'services/date-util';
import { listing as listingPropType } from 'shared/prop-types';
import { theme, utilStyles } from 'themes';
import palette from 'themes/palette';

const MAX_VISIBLE = 4;

// A pale, quiet highlight; the "(differs)" text carries the meaning
const DIFFERS = '#fffcf0';
const DIFFERS_CHIP = '#fff6dc';
const DIFFERS_TEXT = '#6b4a00';
const DIFFERS_BORDER = '#d9a400';
const NAVY = '#122953';

const COVERAGE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'all', label: 'All products' },
  { value: 'some', label: 'Some products' },
  { value: 'none', label: 'No products' },
];

// Every row, heading and header shares this padding and a 4px left edge (clear unless
// the row differs), so the columns line up from the names down to the last row
const ROW_PADDING = '14px 12px';
const CARD_BORDER = `.5px solid ${palette.secondaryDark}`;

// The same grid for the pinned headers and every row, so values sit under their product
const gridFor = (n) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
  gap: '8px 24px',
  alignItems: 'center',
  textAlign: 'left',
  '& > *': { minWidth: 0 },
});

// The section menu, drawn like the page navigation on the Overview and listing pages:
// full-width buttons, label on the left and icon on the right, blue text that goes
// black on hover, and the pale blue background and bold text for the open section
const navTabStyles = {
  alignItems: 'center',
  backgroundColor: palette.white,
  borderRadius: '4px',
  color: palette.primary,
  flexDirection: 'row',
  justifyContent: 'space-between',
  maxWidth: 'none',
  minHeight: 0,
  minWidth: 'min-content',
  padding: '8px 16px',
  textAlign: 'left',
  whiteSpace: 'nowrap',
  width: '100%',
  '&:hover': { backgroundColor: palette.white, color: palette.black },
  '&.Mui-selected': { backgroundColor: palette.secondary, color: palette.black, fontWeight: 900 },
  '& .MuiTab-iconWrapper': { marginBottom: 0, marginLeft: '12px' },
};

// One product's value in a row; screen readers hear whose it is, since the sticky
// names above are hidden from them
function Cell({ children, name }) {
  return (
    <Box>
      <Box component="span" sx={utilStyles.srOnly}>{ `${name}: ` }</Box>
      { children }
    </Box>
  );
}

Cell.propTypes = {
  children: node.isRequired,
  name: string.isRequired,
};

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
      tabIndex={-1}
      sx={{
        ...gridFor(columns),
        backgroundColor: differs ? DIFFERS : 'transparent',
        borderBottom: '1px solid',
        borderColor: 'divider',
        borderLeft: `4px solid ${differs ? DIFFERS_BORDER : 'transparent'}`,
        padding: ROW_PADDING,
        scrollMarginTop: `${STICKY_TABS_HEIGHT + 48}px`,
        '&:hover': { backgroundColor: differs ? '#fff8e0' : '#f5f9fd' },
        '&:focus-visible': { outline: `3px solid ${NAVY}`, outlineOffset: '-3px' },
      }}
    >
      <Typography
        variant="body2"
        sx={{
          gridColumn: '1 / -1', fontWeight: 600, overflowWrap: 'anywhere', textAlign: 'left',
        }}
      >
        { label }
        { differs && (
          <Box component="span" sx={{ color: DIFFERS_TEXT, ml: 1, fontWeight: 700 }}>(differs)</Box>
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
      aria-hidden="true"
      sx={{
        ...gridFor(shown.length),
        backgroundColor: palette.secondary,
        borderBottom: `2px solid ${palette.primaryBorder}`,
        borderLeft: '4px solid transparent',
        boxShadow: '0 3px 6px rgba(18,41,83,0.12)',
        padding: ROW_PADDING,
        position: 'sticky',
        top: `${STICKY_TABS_HEIGHT}px`,
        zIndex: 1,
      }}
    >
      { shown.map((i) => (
        <Typography key={listings[i].id} variant="subtitle2" sx={{ color: palette.primaryDark, overflowWrap: 'anywhere' }}>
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
  const [section, setSection] = usePageState('compare-one-section', 'details');
  const [selectedId, setSelectedId] = useState(undefined);
  const [differencesOnly, setDifferencesOnly] = usePageState('compare-one-differences-only', false);
  const [criteriaCoverage, setCriteriaCoverage] = usePageState('compare-one-criteria-coverage', 'any');
  const [cqmCoverage, setCqmCoverage] = usePageState('compare-one-cqm-coverage', 'any');
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(-1);
  const [offset, setOffset] = useState(0);

  const selectedIndex = Math.max(listings.findIndex((l) => l.id === selectedId), 0);
  // Wide screens show up to four products at a time; the arrows page through the rest
  const start = Math.min(offset, Math.max(listings.length - MAX_VISIBLE, 0));
  const shown = narrow
    ? [selectedIndex]
    : listings.map((l, i) => i).slice(start, start + MAX_VISIBLE);
  const paged = !narrow && listings.length > MAX_VISIBLE;
  const differs = (statusFor) => new Set(listings.map(statusFor)).size > 1;
  const searching = query.trim().length > 0;
  const matches = (text) => !searching || text.toLowerCase().includes(query.trim().toLowerCase());
  const keep = (isDifferent) => !differencesOnly || isDifferent;
  const coverageOf = (statusFor) => {
    const met = listings.filter((l) => statusFor(l) === 'met').length;
    if (met === listings.length) { return 'all'; }
    return met === 0 ? 'none' : 'some';
  };
  const coverageMatches = (statusFor, wanted) => wanted === 'any' || coverageOf(statusFor) === wanted;
  const coverageCounts = (items, statusForItem) => ({
    any: items.length,
    ...['all', 'some', 'none'].reduce((acc, key) => ({
      ...acc,
      [key]: items.filter((item) => coverageOf((l) => statusForItem(l, item)) === key).length,
    }), {}),
  });
  const facts = getFacts(listings, getDisplayDateFormat);
  const shownFacts = facts.filter((f) => keep(f.differs) && matches(f.label));
  const criteriaGroups = groupCriteria(criteria)
    .map((g) => ({
      ...g,
      total: g.criteria.length,
      differing: g.criteria.filter((c) => differs((l) => getCriterionStatus(l, c))).length,
      rows: g.criteria.filter((c) => matches(`${c.number} ${c.title}`)
        && keep(differs((l) => getCriterionStatus(l, c)))
        && coverageMatches((l) => getCriterionStatus(l, c), criteriaCoverage)),
      metBy: listings.map((l) => g.criteria.filter((c) => getCriterionStatus(l, c) === 'met').length),
    }))
    .filter((g) => g.rows.length > 0);
  const shownCqms = cqms.filter((c) => matches(`${getCqmKey(c)} ${c.title}`)
    && keep(differs((l) => getCqmStatus(l, c)))
    && coverageMatches((l) => getCqmStatus(l, c), cqmCoverage));
  const criteriaCounts = coverageCounts(criteria, getCriterionStatus);
  const cqmCounts = coverageCounts(cqms, getCqmStatus);
  const factId = (fact) => `fact-${fact.label.replace(/\W+/g, '-')}`;

  // Every row that differs, in page order, for the Next difference button
  const targets = [
    ...shownFacts.filter((f) => f.differs).map((f) => ({ section: 'details', id: factId(f) })),
    ...criteriaGroups.flatMap((g) => g.rows
      .filter((c) => differs((l) => getCriterionStatus(l, c)))
      .map((c) => ({ section: 'criteria', id: `criterion-${c.id}` }))),
    ...shownCqms.filter((c) => differs((l) => getCqmStatus(l, c))).map((c) => ({ section: 'cqms', id: `cqm-${c.id}` })),
  ];
  const goToNextDifference = () => {
    if (targets.length === 0) { return; }
    const next = (cursor + 1) % targets.length;
    const target = targets[next];
    setCursor(next);
    setSection(target.section);
    // Wait a beat for the tab to switch before scrolling to the row
    setTimeout(() => {
      const row = document.getElementById(target.id);
      row?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      row?.focus?.({ preventScroll: true });
    }, 150);
  };

  const coverageFilter = (id, value, onChange, counts) => (
    <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px" sx={{ padding: '8px 12px 12px' }}>
      <Typography id={id} component="span" variant="body2" sx={{ fontWeight: 600, color: NAVY }}>Met by:</Typography>
      <ToggleButtonGroup
        exclusive
        color="primary"
        size="small"
        value={value}
        onChange={(e, next) => next && onChange(next)}
        aria-labelledby={id}
      >
        { COVERAGE_OPTIONS.map((o) => (
          <ToggleButton key={o.value} value={o.value} sx={{ textTransform: 'none', padding: '2px 12px' }}>
            { `${o.label} (${counts[o.value]})` }
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
  const summary = getDifferences(listings, criteria, cqms, getDisplayDateFormat);
  const counts = {
    details: summary.facts.length,
    criteria: summary.criteriaDiffering.length,
    cqms: summary.cqmsDiffering.length,
  };

  const tabLabel = (text, count) => (
    <Box display="flex" alignItems="center" gap="8px" textAlign="left">
      { text }
      { count > 0 && <Chip size="small" label={`${count} differ`} sx={{ backgroundColor: DIFFERS_CHIP, color: DIFFERS_TEXT, fontWeight: 600 }} /> }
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
        <Box
          sx={{
            alignSelf: 'flex-start',
            display: 'grid',
            gap: '16px',
            minWidth: { md: '260px' },
            position: { xs: 'relative', md: 'sticky' },
            top: `${STICKY_TABS_HEIGHT + 16}px`,
          }}
        >
          <Card sx={{ backgroundColor: '#fff', padding: '8px' }}>
            <Tabs
              orientation={narrow ? 'horizontal' : 'vertical'}
              variant={narrow ? 'scrollable' : 'standard'}
              value={section}
              onChange={(e, value) => setSection(value)}
              aria-label="Comparison sections"
              TabIndicatorProps={{ sx: { display: 'none' } }}
              sx={{ '& .MuiTabs-flexContainer': { gap: { xs: '4px', md: 0 } } }}
            >
              <Tab
                value="details"
                icon={<InfoOutlinedIcon />}
                iconPosition="end"
                label={tabLabel('Product details', counts.details)}
                id="compare-tab-details"
                aria-controls="compare-panel"
                sx={navTabStyles}
              />
              <Tab
                value="criteria"
                icon={<VerifiedIcon />}
                iconPosition="end"
                label={tabLabel('Certification criteria', counts.criteria)}
                id="compare-tab-criteria"
                aria-controls="compare-panel"
                sx={navTabStyles}
              />
              <Tab
                value="cqms"
                icon={<AssignmentTurnedInIcon />}
                iconPosition="end"
                label={tabLabel('Quality measures', counts.cqms)}
                id="compare-tab-cqms"
                aria-controls="compare-panel"
                sx={navTabStyles}
              />
            </Tabs>
          </Card>

          <Card
            component="section"
            aria-label="Search and differences"
            sx={{
              backgroundColor: '#fff', display: 'grid', gap: '12px', padding: '16px',
            }}
          >
            <TextField
              fullWidth
              size="small"
              label="Search this section"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            { targets.length > 0 && (
              <Box display="grid" gap="4px">
                <Button fullWidth size="small" variant="outlined" startIcon={<ArrowDownwardIcon />} onClick={goToNextDifference}>
                  Next difference
                </Button>
                <Typography component="span" variant="body2" role="status" sx={{ color: '#454545', minHeight: '1.5em', textAlign: 'center' }}>
                  { cursor >= 0 ? `Difference ${(cursor % targets.length) + 1} of ${targets.length}` : '' }
                </Typography>
              </Box>
            )}
            <FormControlLabel
              control={<Switch checked={differencesOnly} onChange={(e) => setDifferencesOnly(e.target.checked)} />}
              label="Show only differences"
              sx={{ mx: 0 }}
            />
          </Card>

          <Card component="section" aria-label="Share and save" sx={{ backgroundColor: '#fff', padding: '12px 16px' }}>
            <Box display="flex" justifyContent="center">
              <ChplCompareToolbar iconOnly analytics={analytics} criteria={criteria} cqms={cqms} listings={listings} />
            </Box>
          </Card>
        </Box>

        <Box flex={1} minWidth={0}>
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
              alignItems: 'stretch',
              listStyle: 'none',
              margin: 0,
              padding: '0 12px 24px 16px',
            }}
          >
            { shown.map((i) => {
              const listing = listings[i];
              return (
                <Box
                  component="li"
                  key={listing.id}
                  sx={{
                    backgroundColor: '#fff',
                    border: CARD_BORDER,
                    borderRadius: '8px',
                    boxShadow: '0 2px 8px rgba(18,41,83,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    listStyle: 'none',
                    minWidth: 0,
                    overflow: 'hidden',
                    textAlign: 'left',
                  }}
                >
                  <Box sx={{ backgroundColor: palette.primaryDark, padding: '20px', textAlign: 'left' }}>
                    <Chip
                      size="small"
                      label={listing.currentStatus.status.name}
                      sx={{
                        backgroundColor: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.5)', color: '#fff', fontWeight: 700, mb: 3,
                      }}
                    />
                    <Typography
                      variant="h3"
                      sx={{
                        color: '#fff', fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere',
                      }}
                    >
                      { listing.product.name }
                    </Typography>
                    <Typography variant="body2" sx={{ color: palette.primaryLight, mt: 1 }}>
                      { `Version ${listing.version.version}` }
                    </Typography>
                  </Box>
                  <Box sx={{
                    display: 'grid', gap: '20px', padding: '20px', textAlign: 'left',
                  }}
                  >
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>CHPL product number</Typography>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere', wordBreak: 'break-all' }}>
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
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>Developer</Typography>
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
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
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      backgroundColor: palette.secondary,
                      borderTop: CARD_BORDER,
                      display: 'grid',
                      gap: '8px',
                      marginTop: 'auto',
                      padding: '16px 20px',
                      textAlign: 'left',
                      '& .MuiButton-root': { justifyContent: 'space-between', width: '100%' },
                    }}
                  >
                    <CmsButton listing={listing} size="small" />
                    <ChplBrowserComparedWidget listing={listing} />
                    <Button
                      size="small"
                      color="inherit"
                      startIcon={<CloseIcon />}
                      onClick={() => onRemove(listing)}
                      disabled={listings.length <= 2}
                      aria-label={`Remove ${listing.product.name} ${listing.chplProductNumber} from compare`}
                      sx={{ justifyContent: 'flex-start !important', width: 'auto !important' }}
                    >
                      Remove
                    </Button>
                  </Box>
                </Box>
              );
            })}
          </Box>

          <Box
            id="compare-panel"
            role="tabpanel"
            aria-labelledby={`compare-tab-${section}`}
            sx={{
              backgroundColor: '#fff', border: CARD_BORDER, borderRadius: '8px', mb: 4, overflow: 'clip',
            }}
          >
            { section === 'details' && (
              <>
                <NameHeader listings={listings} shown={shown} />
                { shownFacts.length === 0 && <Typography sx={{ p: 2 }}>Every detail matches.</Typography> }
                <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  { shownFacts.map((fact) => (
                    <Row key={fact.label} id={factId(fact)} columns={shown.length} differs={fact.differs} label={fact.label}>
                      { shown.map((i) => (
                        <Cell key={listings[i].id} name={listings[i].product.name}>
                          <Typography component="span" variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                            { fact.values[i] || 'None' }
                          </Typography>
                        </Cell>
                      ))}
                    </Row>
                  ))}
                </Box>
              </>
            )}

            { section === 'criteria' && (
              <>
                { coverageFilter('compare-criteria-coverage', criteriaCoverage, setCriteriaCoverage, criteriaCounts) }
                { criteriaGroups.length === 0 && <Typography sx={{ p: 2 }}>No criteria match.</Typography> }
                { criteriaGroups.map((group) => (
                  <Box key={group.key} component="section" aria-label={group.name} mt={2}>
                    <NameHeader listings={listings} shown={shown} />
                    <Box
                      sx={{
                        ...gridFor(shown.length),
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        borderLeft: '4px solid transparent',
                        padding: ROW_PADDING,
                      }}
                    >
                      <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px" sx={{ gridColumn: '1 / -1' }}>
                        <Typography variant="h3" sx={{ fontSize: '1.05rem', fontWeight: 700, color: NAVY }}>{ group.name }</Typography>
                        <Chip size="small" label={`${group.rows.length} of ${group.total}`} sx={{ backgroundColor: '#e6f1f9', color: NAVY, fontWeight: 600 }} />
                        { group.differing > 0 && (
                          <Chip
                            size="small"
                            label={`${group.differing} differ`}
                            sx={{
                              backgroundColor: DIFFERS_CHIP, color: DIFFERS_TEXT, fontWeight: 600, border: '1px solid #f0e2b6',
                            }}
                          />
                        )}
                      </Box>
                      { shown.map((i) => (
                        <Typography key={listings[i].id} variant="body2" sx={{ color: '#454545' }}>
                          <strong>{ group.metBy[i] }</strong>
                          { ` of ${group.total} met` }
                          <Box component="span" sx={utilStyles.srOnly}>{ ` by ${listings[i].product.name}` }</Box>
                        </Typography>
                      ))}
                    </Box>
                    <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                      { group.rows.map((criterion) => (
                        <Row
                          key={criterion.id}
                          id={`criterion-${criterion.id}`}
                          columns={shown.length}
                          differs={differs((l) => getCriterionStatus(l, criterion))}
                          label={`${criterion.removed ? 'Removed | ' : ''}${criterion.number}: ${criterion.title}`}
                        >
                          { shown.map((i) => (
                            <Cell key={listings[i].id} name={listings[i].product.name}>
                              <ChplCompareStatus quiet status={getCriterionStatus(listings[i], criterion)} />
                            </Cell>
                          ))}
                        </Row>
                      ))}
                    </Box>
                  </Box>
                ))}
              </>
            )}

            { section === 'cqms' && (
              <Box>
                { cqms.length > 0 && coverageFilter('compare-cqm-coverage', cqmCoverage, setCqmCoverage, cqmCounts) }
                <NameHeader listings={listings} shown={shown} />
                <Box component="ul" sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  { cqms.length === 0 && <Typography sx={{ p: 2 }}>None of these products attest to clinical quality measures.</Typography> }
                  { cqms.length > 0 && shownCqms.length === 0 && <Typography sx={{ p: 2 }}>No quality measures match.</Typography> }
                  { shownCqms.map((cqm) => (
                    <Row
                      key={cqm.id}
                      id={`cqm-${cqm.id}`}
                      columns={shown.length}
                      differs={differs((l) => getCqmStatus(l, cqm))}
                      label={`${getCqmKey(cqm)}: ${cqm.title}`}
                    >
                      { shown.map((i) => (
                        <Cell key={listings[i].id} name={listings[i].product.name}>
                          <ChplCompareStatus quiet status={getCqmStatus(listings[i], cqm)} />
                        </Cell>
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

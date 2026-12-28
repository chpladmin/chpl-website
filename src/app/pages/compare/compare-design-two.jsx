import React, { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  Chip,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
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
  getFacts,
  groupCriteria,
} from './compare-utils';

import ChplBrowserComparedWidget from 'components/browser/browser-compared-widget';
import CmsButton from 'components/cms-widget/cms-button';
import { ChplLink } from 'components/util';
import { getDisplayDateFormat } from 'services/date-util';
import { listing as listingPropType } from 'shared/prop-types';
import { theme } from 'themes';

// A pale, quiet highlight for what differs; the "(differs)" text carries the meaning
const DIFFERS = '#fffcf0';
const DIFFERS_CHIP = '#fff6dc';
const DIFFERS_TEXT = '#6b4a00';
const BAND = '#f5f9fd';
const BORDER = '#c6d5e5';
const NAVY = '#122953';
const GAP = 16;

const gridFor = (columns) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  gap: `${GAP}px`,
});

// Inline rows: the label on the left, one status per product to its right
const inlineColumns = (columns) => ({
  xs: `repeat(${columns}, minmax(0, 1fr))`,
  md: `minmax(260px, 2.2fr) repeat(${columns}, minmax(0, 1fr))`,
});

const COVERAGE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'all', label: 'All products' },
  { value: 'some', label: 'Some products' },
  { value: 'none', label: 'No products' },
];

const list = { listStyle: 'none', margin: 0, padding: 0 };

const caption = {
  color: '#454545',
  display: 'block',
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
};

// A spec: a tinted label band, then one centered value under each product tile,
// with a divider between the product columns
function Spec({
  children,
  columns,
  differs,
  id,
  inline,
  label,
}) {
  if (inline) {
    return (
      <Box
        component="li"
        id={id}
        sx={{
          alignItems: 'center',
          backgroundColor: differs ? DIFFERS : '#fff',
          borderTop: `1px solid ${BORDER}`,
          columnGap: `${GAP}px`,
          display: 'grid',
          gridTemplateColumns: inlineColumns(columns),
          padding: '8px 56px 8px 24px',
          rowGap: '4px',
          '&:hover': { backgroundColor: differs ? '#fff8e0' : BAND },
          '& > :not(:first-child)': { minWidth: 0, textAlign: 'center' },
        }}
      >
        <Typography
          variant="body2"
          sx={{
            color: NAVY, fontWeight: 600, gridColumn: { xs: '1 / -1', md: 'auto' }, overflowWrap: 'anywhere',
          }}
        >
          { label }
          { differs && <Box component="span" sx={{ color: DIFFERS_TEXT, ml: 1, fontWeight: 600 }}>(differs)</Box> }
        </Typography>
        { children }
      </Box>
    );
  }
  return (
    <Box
      component="li"
      id={id}
      sx={{
        backgroundColor: differs ? DIFFERS : '#fff',
        borderTop: `1px solid ${BORDER}`,
      }}
    >
      <Typography
        variant="subtitle2"
        sx={{
          backgroundColor: differs ? 'transparent' : BAND,
          color: NAVY,
          overflowWrap: 'anywhere',
          padding: '10px 24px',
        }}
      >
        { label }
        { differs && <Box component="span" sx={{ color: DIFFERS_TEXT, ml: 1, fontWeight: 600 }}>(differs)</Box> }
      </Typography>
      <Box
        sx={{
          ...gridFor(columns),
          alignItems: 'center',
          textAlign: 'center',
          '& > *': { padding: '16px 12px', borderLeft: `1px solid ${BORDER}`, minWidth: 0 },
          '& > *:first-of-type': { borderLeft: 'none' },
        }}
      >
        { children }
      </Box>
    </Box>
  );
}

Spec.propTypes = {
  children: node.isRequired,
  columns: number.isRequired,
  differs: bool,
  id: string,
  inline: bool,
  label: string.isRequired,
};

Spec.defaultProps = {
  differs: false,
  id: undefined,
  inline: false,
};

// The product names, stuck to the top while the rows of ONE section scroll under them.
// It lives inside that section's content, so it ends where the section ends
function NameBar({ listings, shown }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        backgroundColor: '#e6f1f9',
        borderBottom: '2px solid #599bde',
        borderTop: `1px solid ${BORDER}`,
        boxShadow: '0 3px 6px rgba(18,41,83,0.10)',
        columnGap: `${GAP}px`,
        display: 'grid',
        gridTemplateColumns: inlineColumns(shown.length),
        padding: '0 56px 0 24px',
        position: 'sticky',
        top: `${STICKY_TABS_HEIGHT}px`,
        zIndex: 2,
      }}
    >
      <Box sx={{ display: { xs: 'none', md: 'block' } }} />
      { shown.map((i) => (
        <Typography
          key={listings[i].id}
          variant="subtitle2"
          sx={{
            color: NAVY, overflowWrap: 'anywhere', padding: '10px 0', textAlign: 'center',
          }}
        >
          { listings[i].product.name }
        </Typography>
      ))}
    </Box>
  );
}

NameBar.propTypes = {
  listings: arrayOf(listingPropType).isRequired,
  shown: arrayOf(number).isRequired,
};

// A top-level section drawn as a card, so each part of the page reads as one block.
// No overflow clipping here: the product names stick inside it
function Section({
  children,
  count,
  expanded,
  id,
  onToggle,
  title,
}) {
  return (
    <Accordion
      disableGutters
      elevation={0}
      expanded={expanded}
      onChange={onToggle}
      sx={{
        '&:before': { display: 'none' },
        backgroundColor: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: '12px !important',
        boxShadow: '0 6px 16px rgba(18,41,83,0.14), 0 2px 4px rgba(18,41,83,0.08)',
        marginBottom: '16px',
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon fontSize="large" />}
        aria-controls={`${id}-content`}
        id={`${id}-header`}
        sx={{
          backgroundColor: '#fff',
          borderRadius: expanded ? '12px 12px 0 0' : '12px',
          borderBottom: expanded ? `1px solid ${BORDER}` : 'none',
          padding: '8px 24px',
        }}
      >
        <Typography variant="h2" sx={{ fontSize: '1.4rem', fontWeight: 600, color: NAVY }}>
          { title }
        </Typography>
        <Chip
          size="small"
          label={count}
          sx={{
            ml: 1.5, alignSelf: 'center', backgroundColor: '#fff', color: NAVY, fontWeight: 700,
          }}
        />
      </AccordionSummary>
      {/* overflow: clip rounds the corners without becoming a scroll container, so the names can still stick */}
      <AccordionDetails id={`${id}-content`} sx={{ borderRadius: '0 0 12px 12px', overflow: 'clip', padding: 0 }}>
        { children }
      </AccordionDetails>
    </Accordion>
  );
}

Section.propTypes = {
  children: node.isRequired,
  count: number.isRequired,
  expanded: bool.isRequired,
  id: string.isRequired,
  onToggle: func.isRequired,
  title: string.isRequired,
};

// How many products fit across at once
const useVisibleCount = () => {
  const underSm = useMediaQuery(theme.breakpoints.down('sm'));
  const underMd = useMediaQuery(theme.breakpoints.down('md'));
  const underLg = useMediaQuery(theme.breakpoints.down('lg'));
  if (underSm) { return 1; }
  if (underMd) { return 2; }
  return underLg ? 3 : 4;
};

// Design 2: product tiles side by side, then cards of specs lined up under each tile.
// Certification criteria open one category at a time, each category already
// summarising how many criteria every product meets. More products than fit are
// paged with the pager in the tabs' row
function ChplCompareDesignTwo({
  analytics,
  cqms,
  criteria,
  hasMoreLoading,
  listings,
  onRemove,
  pagerSlot,
}) {
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState({ details: true, criteria: false, cqms: false });
  const [openCategories, setOpenCategories] = useState({});
  const [offset, setOffset] = useState(0);
  const [criteriaCoverage, setCriteriaCoverage] = useState('any');
  const [cqmCoverage, setCqmCoverage] = useState('any');
  const visibleCount = useVisibleCount();

  const start = Math.min(offset, Math.max(listings.length - visibleCount, 0));
  const shown = listings.map((l, i) => i).slice(start, start + visibleCount);
  const columns = shown.length;
  const paged = listings.length > visibleCount;
  const searching = query.trim().length > 0;
  const differs = (statusFor) => new Set(listings.map(statusFor)).size > 1;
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
  const criteriaCounts = coverageCounts(criteria, getCriterionStatus);
  const cqmCounts = coverageCounts(cqms, getCqmStatus);

  const facts = getFacts(listings, getDisplayDateFormat);
  const shownFacts = facts.filter((f) => keep(f.differs));
  const criteriaGroups = groupCriteria(criteria)
    .map((g) => ({
      ...g,
      total: g.criteria.length,
      differing: g.criteria.filter((c) => differs((l) => getCriterionStatus(l, c))).length,
      criteria: g.criteria.filter((c) => matches(`${c.number} ${c.title}`) && keep(differs((l) => getCriterionStatus(l, c))) && coverageMatches((l) => getCriterionStatus(l, c), criteriaCoverage)),
      metBy: listings.map((l) => g.criteria.filter((c) => getCriterionStatus(l, c) === 'met').length),
    }))
    .filter((g) => g.criteria.length > 0);
  const shownCriteria = criteriaGroups.reduce((sum, g) => sum + g.criteria.length, 0);
  const shownCqms = cqms.filter((c) => matches(`${getCqmKey(c)} ${c.title}`) && keep(differs((l) => getCqmStatus(l, c))) && coverageMatches((l) => getCqmStatus(l, c), cqmCoverage));

  const differing = {
    details: facts.filter((f) => f.differs).length,
    criteria: criteria.filter((c) => differs((l) => getCriterionStatus(l, c))).length,
    cqms: cqms.filter((c) => differs((l) => getCqmStatus(l, c))).length,
  };
  const allOpen = open.details && open.criteria && open.cqms;

  // Jumping from the summary opens that section and narrows the page to differences
  const showDifferences = (key) => {
    setDifferencesOnly(true);
    setOpen((prev) => ({ ...prev, [key]: true }));
    document.getElementById(`compare-${key}-header`)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };
  const toggle = (key) => (e, isOpen) => setOpen((prev) => ({ ...prev, [key]: isOpen }));

  const cardStyle = {
    alignItems: 'center',
    backgroundColor: '#fff',
    border: `1px solid ${BORDER}`,
    borderRadius: '12px',
    boxShadow: '0 4px 12px rgba(18,41,83,0.10)',
    display: 'flex',
    flexWrap: 'wrap',
    gap: '12px 16px',
    justifyContent: 'space-between',
    padding: '16px 24px',
  };

  const coverageFilter = (id, value, onChange, counts) => (
    <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px" sx={{ padding: '12px 24px' }}>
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

  return (
    <Box aria-busy={hasMoreLoading}>
      { paged && pagerSlot && createPortal(
        <ChplComparePager
          canBack={start > 0}
          canForward={start + visibleCount < listings.length}
          first={start + 1}
          last={start + shown.length}
          total={listings.length}
          onBack={() => setOffset(Math.max(start - 1, 0))}
          onForward={() => setOffset(start + 1)}
        />,
        pagerSlot,
      )}

      <Box component="ul" aria-label="Products being compared" sx={{ ...gridFor(columns), ...list }}>
        { shown.map((i) => {
          const listing = listings[i];
          return (
            <Card
              component="li"
              key={listing.id}
              elevation={0}
              sx={{
                backgroundColor: '#fff',
                border: `1px solid ${BORDER}`,
                borderRadius: '20px',
                boxShadow: '0 8px 20px rgba(18,41,83,0.16)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Box sx={{ background: 'linear-gradient(135deg, #122953 0%, #156dac 100%)', color: '#fff', padding: '20px 20px 18px' }}>
                <Box display="flex" alignItems="center" justifyContent="space-between" gap="8px" mb={2}>
                  <Chip
                    size="small"
                    label={listing.currentStatus.status.name}
                    sx={{ backgroundColor: '#fff', color: NAVY, fontWeight: 700 }}
                  />
                  <Box
                    component="button"
                    type="button"
                    onClick={() => onRemove(listing)}
                    disabled={listings.length <= 2}
                    aria-label={`Remove ${listing.product.name} ${listing.chplProductNumber} from compare`}
                    sx={{
                      alignItems: 'center',
                      background: 'none',
                      border: 0,
                      borderRadius: '4px',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      font: 'inherit',
                      fontSize: '0.75rem',
                      gap: '4px',
                      padding: '2px 8px',
                      '&:hover': { backgroundColor: 'rgba(255,255,255,0.15)' },
                      '&:disabled': { color: 'rgba(255,255,255,0.6)', cursor: 'default' },
                    }}
                  >
                    <CloseIcon fontSize="small" />
                    Remove
                  </Box>
                </Box>
                <Typography
                  variant="h3"
                  sx={{
                    fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere',
                  }}
                >
                  { listing.product.name }
                </Typography>
                <Typography sx={{ color: '#e6f1f9', mt: 0.5 }}>
                  { `Version ${listing.version.version}` }
                </Typography>
              </Box>
              <Box
                component="dl"
                sx={{
                  display: 'grid', gap: '14px', margin: 0, padding: '20px',
                }}
              >
                <Box>
                  <Typography component="dt" variant="caption" sx={caption}>Developer</Typography>
                  <Typography component="dd" variant="body2" sx={{ margin: 0, overflowWrap: 'anywhere' }}>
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
                <Box>
                  <Typography component="dt" variant="caption" sx={caption}>Product page</Typography>
                  <Typography component="dd" variant="body2" sx={{ margin: 0, overflowWrap: 'anywhere', wordBreak: 'break-all' }}>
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
                  <Typography component="dt" variant="caption" sx={caption}>Certifying body</Typography>
                  <Typography component="dd" variant="body2" sx={{ margin: 0 }}>{ listing.certifyingBody.name }</Typography>
                </Box>
                <Box>
                  <Typography component="dt" variant="caption" sx={caption}>Certified</Typography>
                  <Typography component="dd" variant="body2" sx={{ margin: 0 }}>{ getDisplayDateFormat(listing.certificationDay) }</Typography>
                </Box>
              </Box>
              <Box
                sx={{
                  alignItems: 'center',
                  backgroundColor: BAND,
                  borderTop: `1px solid ${BORDER}`,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  marginTop: 'auto',
                  padding: '12px 20px',
                }}
              >
                <CmsButton listing={listing} size="small" />
                <ChplBrowserComparedWidget listing={listing} />
              </Box>
            </Card>
          );
        })}
      </Box>

      <Box mt={5} display="grid" gap="20px">
        <Box component="section" aria-labelledby="compare-different-heading" sx={cardStyle}>
          <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px 12px">
            <Typography id="compare-different-heading" variant="h2" sx={{ fontSize: '1.1rem', fontWeight: 600, color: NAVY }}>
              What&apos;s different
            </Typography>
            { [
              { key: 'details', text: 'details' },
              { key: 'criteria', text: 'criteria' },
              { key: 'cqms', text: 'quality measures' },
            ].filter(({ key }) => differing[key] > 0).map(({ key, text }) => (
              <Chip
                key={key}
                clickable
                onClick={() => showDifferences(key)}
                label={`${differing[key]} ${text}`}
                sx={{
                  backgroundColor: DIFFERS_CHIP, color: DIFFERS_TEXT, fontWeight: 600, border: '1px solid #f0e2b6',
                }}
              />
            ))}
            { differing.details + differing.criteria + differing.cqms === 0 && <Typography component="span">Nothing</Typography> }
          </Box>
          <Box display="flex" alignItems="center" flexWrap="wrap" justifyContent="flex-end" gap="0 16px" ml="auto">
            <FormControlLabel
              control={<Switch checked={differencesOnly} onChange={(e) => setDifferencesOnly(e.target.checked)} />}
              label="Show only differences"
            />
            <FormControlLabel
              control={(
                <Switch
                  checked={allOpen}
                  onChange={(e) => setOpen({ details: e.target.checked, criteria: e.target.checked, cqms: e.target.checked })}
                />
              )}
              label="Expand all"
            />
          </Box>
        </Box>

        <Box component="section" aria-label="Search" sx={cardStyle}>
          <TextField
            fullWidth
            size="small"
            label="Find a criterion or measure"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
              endAdornment: query && (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Clear search" onClick={() => setQuery('')}><ClearIcon fontSize="small" /></IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Box>
      </Box>

      <Box mt={4} aria-live="polite">
        <Section id="compare-details" title="Product details" count={shownFacts.length} expanded={open.details} onToggle={toggle('details')}>
          <NameBar listings={listings} shown={shown} />
          { shownFacts.length === 0 && <Typography sx={{ p: 2 }}>Every detail matches.</Typography> }
          <Box component="ul" sx={list}>
            { shownFacts.map((fact) => (
              <Spec inline key={fact.label} columns={columns} label={fact.label} differs={fact.differs}>
                { shown.map((i) => (
                  <Typography key={listings[i].id} variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                    { fact.values[i] || 'None' }
                  </Typography>
                ))}
              </Spec>
            ))}
          </Box>
        </Section>

        <Section id="compare-criteria" title="Certification criteria" count={shownCriteria} expanded={open.criteria} onToggle={toggle('criteria')}>
          { coverageFilter('compare-criteria-coverage', criteriaCoverage, setCriteriaCoverage, criteriaCounts) }
          <NameBar listings={listings} shown={shown} />
          { criteriaGroups.length === 0 && <Typography sx={{ p: 2 }}>No criteria match.</Typography> }
          { criteriaGroups.map((group) => (
            <Accordion
              key={group.key}
              disableGutters
              elevation={0}
              square
              expanded={searching || !!openCategories[group.key]}
              onChange={(e, isOpen) => setOpenCategories((prev) => ({ ...prev, [group.key]: isOpen }))}
              sx={{ '&:before': { display: 'none' }, borderTop: `1px solid ${BORDER}` }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                aria-controls={`compare-category-${group.key}-content`}
                id={`compare-category-${group.key}-header`}
                sx={{
                  padding: 0,
                  position: 'relative',
                  '& .MuiAccordionSummary-content': { display: 'block', margin: 0, minWidth: 0 },
                  '& .MuiAccordionSummary-expandIconWrapper': { position: 'absolute', right: 12, top: 'calc(50% - 12px)' },
                }}
              >
                <Box
                  sx={{
                    alignItems: 'center',
                    columnGap: `${GAP}px`,
                    display: 'grid',
                    gridTemplateColumns: inlineColumns(columns),
                    padding: '10px 56px 10px 24px',
                    rowGap: '4px',
                  }}
                >
                  <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px" sx={{ gridColumn: { xs: '1 / -1', md: 'auto' } }}>
                    <Typography variant="h3" sx={{ fontSize: '1.05rem', fontWeight: 700, color: NAVY }}>{ group.name }</Typography>
                    <Chip size="small" label={`${group.criteria.length} of ${group.total}`} sx={{ backgroundColor: '#e6f1f9', color: NAVY, fontWeight: 600 }} />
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
                    <Typography key={listings[i].id} variant="body2" sx={{ color: '#454545', overflowWrap: 'anywhere', textAlign: 'center' }}>
                      <strong>{ group.metBy[i] }</strong>
                      { ` of ${group.total} met` }
                      <Box
                        component="span"
                        sx={{
                          position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)',
                        }}
                      >
                        { ` by ${listings[i].product.name}` }
                      </Box>
                    </Typography>
                  ))}
                </Box>
              </AccordionSummary>
              <AccordionDetails id={`compare-category-${group.key}-content`} sx={{ padding: 0 }}>
                <Box component="ul" sx={list}>
                  { group.criteria.map((criterion) => (
                    <Spec
                      key={criterion.id}
                      id={`criterion-${criterion.id}`}
                      inline
                      columns={columns}
                      label={`${criterion.removed ? 'Removed | ' : ''}${criterion.number}: ${criterion.title}`}
                      differs={differs((l) => getCriterionStatus(l, criterion))}
                    >
                      { shown.map((i) => (
                        <Box key={listings[i].id}><ChplCompareStatus quiet status={getCriterionStatus(listings[i], criterion)} /></Box>
                      ))}
                    </Spec>
                  ))}
                </Box>
              </AccordionDetails>
            </Accordion>
          ))}
        </Section>

        <Section id="compare-cqms" title="Clinical quality measures" count={shownCqms.length} expanded={open.cqms} onToggle={toggle('cqms')}>
          { coverageFilter('compare-cqm-coverage', cqmCoverage, setCqmCoverage, cqmCounts) }
          <NameBar listings={listings} shown={shown} />
          { shownCqms.length === 0 && <Typography sx={{ p: 2 }}>No quality measures match.</Typography> }
          <Box component="ul" sx={list}>
            { shownCqms.map((cqm) => (
              <Spec
                key={cqm.id}
                id={`cqm-${cqm.id}`}
                inline
                columns={columns}
                label={`${getCqmKey(cqm)}: ${cqm.title}`}
                differs={differs((l) => getCqmStatus(l, cqm))}
              >
                { shown.map((i) => (
                  <Box key={listings[i].id}><ChplCompareStatus quiet status={getCqmStatus(listings[i], cqm)} /></Box>
                ))}
              </Spec>
            ))}
          </Box>
        </Section>
      </Box>

      <Box mt={1} display="flex" justifyContent="flex-end">
        <ChplCompareToolbar iconOnly analytics={analytics} criteria={criteria} cqms={cqms} listings={listings} />
      </Box>
    </Box>
  );
}

ChplCompareDesignTwo.propTypes = {
  analytics: shape({}).isRequired,
  cqms: arrayOf(shape({})).isRequired,
  criteria: arrayOf(shape({})).isRequired,
  hasMoreLoading: bool.isRequired,
  listings: arrayOf(listingPropType).isRequired,
  onRemove: func.isRequired,
  pagerSlot: shape({}),
};

ChplCompareDesignTwo.defaultProps = {
  pagerSlot: null,
};

export default ChplCompareDesignTwo;

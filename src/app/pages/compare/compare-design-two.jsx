import React, { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  Chip,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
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
  ChplCompareStatus,
  ChplCompareToolbar,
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

const DIFFERS = '#fff1cc';
const DIFFERS_TEXT = '#5f3b00';
const BAND = '#f5f9fd';
const BORDER = '#c6d5e5';
const NAVY = '#122953';
const COLUMN_MIN = 240;
const GAP = 16;

const gridFor = (columns) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${columns}, minmax(${COLUMN_MIN}px, 1fr))`,
  gap: `${GAP}px`,
});

const list = { listStyle: 'none', margin: 0, padding: 0 };

// A spec: a tinted label band, then one centered value under each product tile,
// with a divider between the product columns
function Spec({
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
        { differs && <Box component="span" sx={{ color: DIFFERS_TEXT, ml: 1, fontWeight: 700 }}>(differs)</Box> }
      </Typography>
      <Box
        sx={{
          ...gridFor(columns),
          alignItems: 'center',
          textAlign: 'center',
          '& > *': { padding: '16px 12px', borderLeft: `1px solid ${BORDER}` },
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
  label: string.isRequired,
};

Spec.defaultProps = {
  differs: false,
  id: undefined,
};

// A top-level section drawn as a card, so each part of the page reads as one block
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
        border: `1px solid ${BORDER}`,
        borderRadius: '12px !important',
        boxShadow: '0 6px 16px rgba(18,41,83,0.14), 0 2px 4px rgba(18,41,83,0.08)',
        marginBottom: '40px',
        overflow: 'hidden',
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon fontSize="large" />}
        aria-controls={`${id}-content`}
        id={`${id}-header`}
        sx={{ backgroundColor: '#e6f1f9', borderBottom: `1px solid ${BORDER}`, padding: '8px 24px' }}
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
      <AccordionDetails id={`${id}-content`} sx={{ padding: 0 }}>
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

// Design 2: product tiles side by side, then cards of specs lined up under each tile.
// Certification criteria open one category at a time, each category already
// summarising how many criteria every product meets
function ChplCompareDesignTwo({
  analytics,
  cqms,
  criteria,
  hasMoreLoading,
  listings,
  onRemove,
}) {
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState({ details: true, criteria: true, cqms: false });
  const [openCategories, setOpenCategories] = useState({});

  const columns = listings.length;
  const searching = query.trim().length > 0;
  const differs = (statusFor) => new Set(listings.map(statusFor)).size > 1;
  const matches = (text) => !searching || text.toLowerCase().includes(query.trim().toLowerCase());
  const keep = (isDifferent) => !differencesOnly || isDifferent;

  const facts = getFacts(listings, getDisplayDateFormat);
  const shownFacts = facts.filter((f) => keep(f.differs));
  const criteriaGroups = groupCriteria(criteria)
    .map((g) => ({
      ...g,
      total: g.criteria.length,
      differing: g.criteria.filter((c) => differs((l) => getCriterionStatus(l, c))).length,
      criteria: g.criteria.filter((c) => matches(`${c.number} ${c.title}`) && keep(differs((l) => getCriterionStatus(l, c)))),
      metBy: listings.map((l) => g.criteria.filter((c) => getCriterionStatus(l, c) === 'met').length),
    }))
    .filter((g) => g.criteria.length > 0);
  const shownCriteria = criteriaGroups.reduce((sum, g) => sum + g.criteria.length, 0);
  const shownCqms = cqms.filter((c) => matches(`${getCqmKey(c)} ${c.title}`) && keep(differs((l) => getCqmStatus(l, c))));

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

  return (
    <Box aria-busy={hasMoreLoading}>
      <Box role="region" aria-label="Product comparison" tabIndex={0} sx={{ overflowX: 'auto', paddingBottom: '8px' }}>
        <Box sx={{ minWidth: `${columns * COLUMN_MIN + (columns - 1) * GAP}px` }}>
          <Box component="ul" aria-label="Products being compared" sx={{ ...gridFor(columns), ...list }}>
            { listings.map((listing) => (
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
                    <Button
                      size="small"
                      startIcon={<CloseIcon />}
                      onClick={() => onRemove(listing)}
                      disabled={listings.length <= 2}
                      aria-label={`Remove ${listing.product.name} ${listing.chplProductNumber} from compare`}
                      sx={{
                        color: '#fff',
                        fontSize: '0.75rem',
                        padding: '2px 8px',
                        '&.Mui-disabled': { color: 'rgba(255,255,255,0.6)' },
                      }}
                    >
                      Remove
                    </Button>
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
                    <Typography
                      component="dt"
                      variant="caption"
                      sx={{
                        color: '#454545', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em',
                      }}
                    >
                      Developer
                    </Typography>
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
                    <Typography
                      component="dt"
                      variant="caption"
                      sx={{
                        color: '#454545', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em',
                      }}
                    >
                      Product page
                    </Typography>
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
                    <Typography
                      component="dt"
                      variant="caption"
                      sx={{
                        color: '#454545', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em',
                      }}
                    >
                      Certifying body
                    </Typography>
                    <Typography component="dd" variant="body2" sx={{ margin: 0 }}>{ listing.certifyingBody.name }</Typography>
                  </Box>
                  <Box>
                    <Typography
                      component="dt"
                      variant="caption"
                      sx={{
                        color: '#454545', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em',
                      }}
                    >
                      Certified
                    </Typography>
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
            ))}
          </Box>

          <Box
            mt={5}
            mb={5}
            sx={{
              alignItems: 'center',
              backgroundColor: '#fff',
              border: `1px solid ${BORDER}`,
              borderRadius: '12px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px 16px',
              justifyContent: 'space-between',
              boxShadow: '0 4px 12px rgba(18,41,83,0.10)',
              padding: '16px 24px',
            }}
          >
            <TextField
              size="small"
              label="Find a criterion or measure"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{ minWidth: { xs: '100%', sm: '320px' } }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                endAdornment: query && (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Clear search" onClick={() => setQuery('')}><ClearIcon fontSize="small" /></IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Box display="flex" alignItems="center" flexWrap="wrap" gap="4px 12px">
              <Typography component="span" sx={{ fontWeight: 600 }}>What&apos;s different:</Typography>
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
                  sx={{ backgroundColor: DIFFERS, color: DIFFERS_TEXT, fontWeight: 600 }}
                />
              ))}
              { differing.details + differing.criteria + differing.cqms === 0 && <Typography component="span">Nothing</Typography> }
              <FormControlLabel
                control={<Switch checked={differencesOnly} onChange={(e) => setDifferencesOnly(e.target.checked)} />}
                label="Show only differences"
              />
              <Button size="small" onClick={() => setOpen({ details: !allOpen, criteria: !allOpen, cqms: !allOpen })}>
                { allOpen ? 'Collapse all' : 'Expand all' }
              </Button>
            </Box>
          </Box>

          <Box aria-live="polite">
            <Section id="compare-details" title="Product details" count={shownFacts.length} expanded={open.details} onToggle={toggle('details')}>
              { shownFacts.length === 0 && <Typography sx={{ p: 2 }}>Every detail matches.</Typography> }
              <Box component="ul" sx={list}>
                { shownFacts.map((fact) => (
                  <Spec key={fact.label} columns={columns} label={fact.label} differs={fact.differs}>
                    { listings.map((listing, idx) => (
                      <Typography key={listing.id} variant="body1" sx={{ overflowWrap: 'anywhere' }}>
                        { fact.values[idx] || 'None' }
                      </Typography>
                    ))}
                  </Spec>
                ))}
              </Box>
            </Section>

            <Section id="compare-criteria" title="Certification criteria" count={shownCriteria} expanded={open.criteria} onToggle={toggle('criteria')}>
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
                    sx={{ padding: '8px 24px', '& .MuiAccordionSummary-content': { display: 'block', margin: '8px 0' } }}
                  >
                    <Box display="flex" alignItems="center" flexWrap="wrap" gap="8px" mb={1}>
                      <Typography variant="h3" sx={{ fontSize: '1.05rem', fontWeight: 700, color: NAVY }}>{ group.name }</Typography>
                      <Chip size="small" label={`${group.criteria.length} of ${group.total}`} sx={{ backgroundColor: '#e6f1f9', color: NAVY, fontWeight: 600 }} />
                      { group.differing > 0 && (
                        <Chip size="small" label={`${group.differing} differ`} sx={{ backgroundColor: DIFFERS, color: DIFFERS_TEXT, fontWeight: 600 }} />
                      )}
                    </Box>
                    <Box sx={{ ...gridFor(columns), textAlign: 'center' }}>
                      { listings.map((listing, idx) => (
                        <Typography key={listing.id} variant="body2" sx={{ color: '#454545' }}>
                          <strong>{ group.metBy[idx] }</strong>
                          { ` of ${group.total} met` }
                          <Box
                            component="span"
                            sx={{
                              position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)',
                            }}
                          >
                            { ` by ${listing.product.name}` }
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
                          columns={columns}
                          label={`${criterion.removed ? 'Removed | ' : ''}${criterion.number}: ${criterion.title}`}
                          differs={differs((l) => getCriterionStatus(l, criterion))}
                        >
                          { listings.map((listing) => (
                            <Box key={listing.id}><ChplCompareStatus status={getCriterionStatus(listing, criterion)} /></Box>
                          ))}
                        </Spec>
                      ))}
                    </Box>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Section>

            <Section id="compare-cqms" title="Clinical quality measures" count={shownCqms.length} expanded={open.cqms} onToggle={toggle('cqms')}>
              { shownCqms.length === 0 && <Typography sx={{ p: 2 }}>No quality measures match.</Typography> }
              <Box component="ul" sx={list}>
                { shownCqms.map((cqm) => (
                  <Spec
                    key={cqm.id}
                    id={`cqm-${cqm.id}`}
                    columns={columns}
                    label={`${getCqmKey(cqm)}: ${cqm.title}`}
                    differs={differs((l) => getCqmStatus(l, cqm))}
                  >
                    { listings.map((listing) => (
                      <Box key={listing.id}><ChplCompareStatus status={getCqmStatus(listing, cqm)} /></Box>
                    ))}
                  </Spec>
                ))}
              </Box>
            </Section>
          </Box>
        </Box>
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
};

export default ChplCompareDesignTwo;

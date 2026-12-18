import React, { useContext } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
} from '@mui/material';
import Skeleton from '@mui/material/Skeleton';
import {
  arrayOf,
  bool,
  elementType,
  node,
  number,
  oneOf,
  oneOfType,
  shape,
  string,
} from 'prop-types';

import { ChplFilterSidebarLoading } from 'components/filter/filter-layout';
import { cardSx } from 'components/util/results-styles';
import { UserContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

// Mirrors the System Maintenance Card: its real CardHeader, the filter search
// bar and sidebar layout (ChplFilterSearchBar, ChplFilterLayout), the bordered
// results header (resultsHeaderSx) and each bordered ChplSearchResultCard with
// its actions below the details (actionsBelow), so the skeleton has the shape
// of the loaded card
const loadingStyles = {
  searchBar: {
    borderRadius: '8px',
    height: '80px',
  },
  filterLayout: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '16px',
    alignItems: 'start',
    margin: '16px 0',
    [theme.breakpoints.up('md')]: {
      gridTemplateColumns: '260px 1fr',
      gap: '24px',
    },
  },
  sidebar: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  resultsHeader: {
    display: 'flex',
    flexDirection: 'column',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '12px',
    padding: '16px',
    marginBottom: '16px',
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    [theme.breakpoints.up('md')]: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: '4px',
      padding: '16px 32px',
    },
  },
  controls: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  // A ChplSearchResultCard with resultCardSx and actionsBelow: outlined, with
  // its actions in a bordered row below the details at every width
  resultCard: {
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(4, 8),
    paddingBottom: '16px',
    display: 'flex',
    gap: theme.spacing(2),
    alignItems: 'stretch',
    flexDirection: 'column',
  },
  // A ChplSearchResultCard without actionsBelow: its actions sit beside the
  // details from lg
  resultCardBeside: {
    [theme.breakpoints.up('lg')]: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
  },
  resultBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
    flex: 1,
  },
  primaryRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: theme.spacing(1.25, 3.5),
    minWidth: 0,
  },
  detailsRow: {
    borderTop: `1px solid ${palette.skeletonBorder}`,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: theme.spacing(1.5, 3),
    paddingTop: theme.spacing(1.25),
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(0.25),
    minWidth: 0,
  },
  actions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.spacing(1),
    borderTop: `1px solid ${palette.skeletonBorder}`,
    paddingTop: theme.spacing(1.5),
  },
  // The real card stretches its actions across the card below lg, which
  // centres an icon button, and borders them only from 800px
  actionsBeside: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    '@media (min-width: 800px) and (max-width: 1199.95px)': {
      borderTop: `1px solid ${palette.skeletonBorder}`,
      paddingTop: theme.spacing(1.5),
    },
    [theme.breakpoints.up('lg')]: {
      alignItems: 'flex-end',
    },
  },
};

const defaultField = { flex: '1 1 200px', lines: 1 };
const valueWidths = ['80%', '65%', '70%', '55%'];

// A group is a count of fields, or a list of fields with their own `flex` or `lines`
const toFields = (group) => (Array.isArray(group)
  ? group.map((field) => ({ ...defaultField, ...field }))
  : [...Array(group)].map(() => defaultField));

const renderField = (field, key) => (
  <Box key={key} sx={[loadingStyles.field, { flex: field.flex }]}>
    <Skeleton variant="text" width="45%" height="16px" />
    {[...Array(field.lines)].map((_line, lineIdx) => (
      // eslint-disable-next-line react/no-array-index-key
      <Skeleton key={lineIdx} variant="text" width={valueWidths[(key + lineIdx) % valueWidths.length]} height="22px" />
    ))}
  </Box>
);

// The results half of a System Maintenance card: the header with its result
// count and controls (sort, history, Add), then a list of result cards.
// `actionVariant` is the shape of each card's buttons: a small labelled button,
// or a round icon button. `actionsBeside` is for cards that don't pass
// `actionsBelow`, such as Scheduled Reports. Exported for cards that hold more
// than one list, such as System Jobs.
function ChplSystemMaintenanceResults({
  actionVariant = 'button',
  actions = 0,
  actionsBeside = false,
  cards = 5,
  controls = 1,
  fieldGroups = [],
}) {
  return (
    <>
      <Box sx={loadingStyles.resultsHeader}>
        <Skeleton variant="text" width="30%" height="28px" />
        { controls > 0
          && (
            <Box sx={loadingStyles.controls}>
              {[...Array(controls)].map((_control, idx) => (
                // eslint-disable-next-line react/no-array-index-key
                <Skeleton key={idx} variant="rectangular" width={idx === 0 ? '120px' : '80px'} height="40px" sx={{ borderRadius: '4px' }} />
              ))}
            </Box>
          )}
      </Box>
      <Box>
        {[...Array(cards)].map((_card, cardIdx) => (
          // eslint-disable-next-line react/no-array-index-key
          <Box key={cardIdx} sx={[loadingStyles.resultCard, actionsBeside && loadingStyles.resultCardBeside]}>
            <Box sx={loadingStyles.resultBody}>
              <Box sx={loadingStyles.primaryRow}>
                <Box sx={[loadingStyles.field, { flex: '1.75 1 320px' }]}>
                  <Skeleton variant="text" width="25%" height="16px" />
                  <Skeleton variant="text" width="60%" height="30px" />
                </Box>
              </Box>
              { fieldGroups.map((group, groupIdx) => (
                // eslint-disable-next-line react/no-array-index-key
                <Box key={groupIdx} sx={groupIdx < 2 ? loadingStyles.primaryRow : loadingStyles.detailsRow}>
                  { toFields(group).map((field, fieldIdx) => renderField(field, fieldIdx)) }
                </Box>
              ))}
            </Box>
            { actions > 0
              && (
                <Box sx={actionsBeside ? loadingStyles.actionsBeside : loadingStyles.actions}>
                  {[...Array(actions)].map((_action, idx) => (actionVariant === 'icon'
                    // eslint-disable-next-line react/no-array-index-key
                    ? <Skeleton key={idx} variant="circular" width="48px" height="48px" />
                    // eslint-disable-next-line react/no-array-index-key
                    : <Skeleton key={idx} variant="rectangular" width="80px" height="30px" sx={{ borderRadius: '4px' }} />))}
                </Box>
              )}
          </Box>
        ))}
      </Box>
    </>
  );
}

// A System Maintenance card with its real header, the page's fixed title and
// icon, and shapes for its contents. Exported for the cards inside System Jobs
// and Scheduled Reports, whose cards have no icon.
function ChplSystemMaintenanceCardLoading({ children, icon: Icon, title }) {
  return (
    <Card sx={cardSx}>
      <CardHeader
        style={{ paddingLeft: '16px' }}
        title={(
          <>
            { title }
            { Icon && <Icon style={{ verticalAlign: 'middle', marginLeft: '8px' }} /> }
          </>
        )}
      />
      <CardContent sx={cardSx} aria-hidden="true">
        { children }
      </CardContent>
    </Card>
  );
}

ChplSystemMaintenanceCardLoading.propTypes = {
  children: node.isRequired,
  icon: elementType,
  title: string.isRequired,
};

// Skeleton for a System Maintenance card while its list loads. Describe the
// loaded card so the skeleton takes its shape:
//   title, icon the card header's fixed title and its icon
//   filter      the card has a ChplFilterSearchBar and ChplFilterLayout sidebar
//   controls    the controls in the results header: sort, history, Add
//   fieldGroups one entry per fieldGroups row of its result cards, as for ChplLoadingCards
//   actions     the buttons in each result card's actions row; 0 for none
//   editable    the card has the Add and Edit buttons shown to ONC and admins,
//               so for those users add one control and one action
// Pass `children` to replace the results with a card's own layout. The status
// holds only the label, so screen readers don't read the real title as part of it.
function ChplSystemMaintenanceLoading({
  actions = 0,
  cards = 5,
  children = null,
  controls = 1,
  editable = false,
  fieldGroups = [],
  filter = false,
  icon,
  label = 'Loading',
  title,
}) {
  const { hasAnyRole } = useContext(UserContext);
  const canEdit = editable && hasAnyRole(['chpl-admin', 'chpl-onc']);
  const results = children || (
    <ChplSystemMaintenanceResults
      actions={actions + (canEdit ? 1 : 0)}
      cards={cards}
      controls={controls + (canEdit ? 1 : 0)}
      fieldGroups={fieldGroups}
    />
  );

  return (
    <Box>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">{ label }</Box>
      <ChplSystemMaintenanceCardLoading icon={icon} title={title}>
        { filter
          ? (
            <>
              <Skeleton variant="rectangular" sx={loadingStyles.searchBar} />
              <Box sx={loadingStyles.filterLayout}>
                <Box sx={loadingStyles.sidebar}>
                  <ChplFilterSidebarLoading announce={false} />
                </Box>
                <Box>
                  { results }
                </Box>
              </Box>
            </>
          ) : results }
      </ChplSystemMaintenanceCardLoading>
    </Box>
  );
}

const fieldGroupsType = arrayOf(oneOfType([
  number,
  arrayOf(shape({
    flex: string,
    lines: number,
  })),
]));

export default ChplSystemMaintenanceLoading;
export { ChplSystemMaintenanceCardLoading, ChplSystemMaintenanceResults };

ChplSystemMaintenanceLoading.propTypes = {
  actions: number,
  cards: number,
  children: node,
  controls: number,
  editable: bool,
  fieldGroups: fieldGroupsType,
  filter: bool,
  icon: elementType.isRequired,
  label: string,
  title: string.isRequired,
};

ChplSystemMaintenanceResults.propTypes = {
  actionVariant: oneOf(['button', 'icon']),
  actions: number,
  actionsBeside: bool,
  cards: number,
  controls: number,
  fieldGroups: fieldGroupsType,
};

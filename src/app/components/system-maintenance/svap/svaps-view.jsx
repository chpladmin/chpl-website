import React, { useContext, useEffect, useState } from 'react';
import {
  Box, Button, IconButton,
} from '@mui/material';
import { arrayOf, func } from 'prop-types';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import InfoIcon from '@mui/icons-material/Info';

import { useFetchSvapsActivity } from 'api/activity';
import ChplSystemMaintenanceActivity from 'components/activity/system-maintenance-activity';
import { ChplFilterLayout, ChplFilterSearchBar, useFilterContext } from 'components/filter';
import { resultCardSx, resultsHeaderSx } from 'components/system-maintenance/results-styles';
import {
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSortControls,
  ChplTooltip,
} from 'components/util';
import { sortComparator } from 'components/util/sortable-headers';
import { sortCriteria } from 'services/criteria.service';
import { UserContext } from 'shared/contexts';
import { svap as svapPropType } from 'shared/prop-types';
import { palette } from 'themes';

const sortOptions = [
  { property: 'regulatoryTextCitation', text: 'Regulatory Text Citation' },
  { property: 'approvedStandardVersion', text: 'Approved Standard Version' },
  { property: 'replaced', text: 'Replaced' },
];

function ChplSvapsView({ dispatch, svaps: initialSvaps }) {
  const [svaps, setSvaps] = useState([]);
  const { hasAnyRole } = useContext(UserContext);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('regulatoryTextCitation');
  const filterContext = useFilterContext();

  useEffect(() => {
    setSvaps(initialSvaps
      .filter((item) => filterContext.filters.reduce((acc, f) => f.filterFn(item, f) && acc, true))
      .filter((item) => filterContext.searchTermFilter(filterContext.searchTerm, [
        item.regulatoryTextCitation,
        item.approvedStandardVersion,
      ]))
      .map((item) => ({
        ...item,
        criteriaDisplay: [...item.criteria]
          .sort(sortCriteria)
          .map((c) => c.number)
          .join(', '),
      }))
      .sort(sortComparator('regulatoryTextCitation')));
  }, [initialSvaps, filterContext]);

  const handleSort = (property, orderDirection) => {
    const descending = orderDirection === 'desc';
    setSvaps((prev) => [...prev].sort(sortComparator(property, descending)));
    setOrderBy(property);
    setOrder(orderDirection);
  };

  return (
    <>
      <ChplFilterSearchBar
        placeholder="Search by Citation or Version..."
        sticky
        fadeBackground={palette.white}
      />
      <ChplFilterLayout>
        <ChplSearchResultControls
          recordCount={svaps.length}
          pageStart={1}
          pageEnd={svaps.length}
          fadeBackground={palette.white}
          wrapActions
          showEmptyState
          showActionsWhenEmpty
          sx={resultsHeaderSx}
        >
          { svaps.length > 0
            && (
              <ChplSortControls
                sortOptions={sortOptions}
                orderBy={orderBy}
                order={order}
                onSort={handleSort}
              />
            )}
          <ChplSystemMaintenanceActivity
            fetch={useFetchSvapsActivity}
            title="SVAP"
          />
          { hasAnyRole(['chpl-admin', 'chpl-onc']) && (
            <Button
              onClick={() => dispatch({ action: 'edit', payload: {} })}
              id="add-new-svap"
              variant="contained"
              color="primary"
              endIcon={<AddIcon />}
            >
              Add
            </Button>
          )}
        </ChplSearchResultControls>
        <Box>
          { svaps
            .map((item) => (
              <ChplSearchResultCard
                actionsBelow
                sx={resultCardSx}
                key={`${item.regulatoryTextCitation}-${item.approvedStandardVersion}`}
                cardTitle="Approved Standard Version"
                cardTitleValue={item.approvedStandardVersion}
                fieldGroups={[
                  [
                    {
                      label: 'Regulatory Text Citation',
                      value: item.regulatoryTextCitation || 'N/A',
                      iconButton: (
                        <ChplTooltip title="Use this value in a upload file">
                          <IconButton color="primary" size="small">
                            <InfoIcon fontSize="small" />
                          </IconButton>
                        </ChplTooltip>
                      ),
                    },

                    {
                      label: 'Replaced',
                      value: item.replaced ? 'Yes' : 'No',
                    },
                    {
                      label: 'Applicable Criteria',
                      value: item.criteriaDisplay || 'N/A',
                    },
                  ],
                ]}
                actions={
              hasAnyRole(['chpl-admin', 'chpl-onc']) && (
                <Button
                  onClick={() => dispatch({ action: 'edit', payload: item })}
                  id={`edit-svap-${item.regulatoryTextCitation}-${item.approvedStandardVersion}`}
                  variant="contained"
                  color="secondary"
                  size="small"
                  endIcon={<EditOutlinedIcon />}
                >
                  Edit
                </Button>
              )
            }
              />
            ))}
        </Box>
      </ChplFilterLayout>
    </>
  );
}

export default ChplSvapsView;

ChplSvapsView.propTypes = {
  dispatch: func.isRequired,
  svaps: arrayOf(svapPropType).isRequired,
};

import React, { useEffect, useState } from 'react';
import { Box, IconButton } from '@mui/material';
import { arrayOf, shape } from 'prop-types';
import InfoIcon from '@mui/icons-material/Info';

import { resultCardSx, resultsHeaderSx } from 'components/util/results-styles';
import {
  ChplSearchResultCard,
  ChplSearchResultControls,
  ChplSortControls,
  ChplTooltip,
} from 'components/util';
import { sortComparator } from 'components/util/sortable-headers';
import { ChplFilterLayout, ChplFilterSearchBar, useFilterContext } from 'components/filter';
import { sortCriteria } from 'services/criteria.service';
import { palette } from 'themes';

const sortOptions = [
  { property: 'abbreviation', text: 'Abbreviation' },
  { property: 'domainDisplay', text: 'Domain' },
  { property: 'name', text: 'Name' },
];

function ChplG1g2View({ g1g2: initialG1g2 }) {
  const [g1g2, setG1g2] = useState([]);
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('abbreviation');
  const filterContext = useFilterContext();

  useEffect(() => {
    setG1g2(initialG1g2
      .filter((item) => filterContext.filters.reduce((acc, f) => f.filterFn(item, f) && acc, true))
      .filter((item) => filterContext.searchTermFilter(filterContext.searchTerm, [
        item.abbreviation,
        item.domain.name,
        item.requiredTest,
        item.name,
      ]))
      .map((item) => ({
        ...item,
        domainDisplay: item.domain.name,
        criteriaDisplay: [...item.allowedCriteria]
          .sort(sortCriteria)
          .map((c) => `${c.status === 'REMOVED' ? 'Removed | ' : ''}${c.number}`)
          .join(', '),
      }))
      .sort(sortComparator('abbreviation')));
  }, [initialG1g2, filterContext]);

  const handleSort = (property, orderDirection) => {
    const descending = orderDirection === 'desc';
    setG1g2((prev) => [...prev].sort(sortComparator(property, descending)));
    setOrderBy(property);
    setOrder(orderDirection);
  };

  return (
    <>
      <ChplFilterSearchBar
        placeholder="Search by Abbreviation, Domain, Required Test, or Name..."
        sticky
        fadeBackground={palette.white}
      />
      <ChplFilterLayout>
        <ChplSearchResultControls
          showEmptyState
          sx={resultsHeaderSx}
          wrapActions
          recordCount={g1g2.length}
          pageStart={g1g2.length > 0 ? 1 : 0}
          pageEnd={g1g2.length}
          fadeBackground={palette.white}
        >
          { g1g2.length > 0 && (
            <ChplSortControls
              sortOptions={sortOptions}
              orderBy={orderBy}
              order={order}
              onSort={handleSort}
            />
          )}
        </ChplSearchResultControls>
        <Box>
          { g1g2
            .map((item) => (
              <ChplSearchResultCard
                actionsBelow
                sx={resultCardSx}
                key={`${item.id}`}
                cardTitle="Name"
                cardTitleValue={item.name}
                fieldGroups={[
                  [
                    {
                      label: 'Abbreviation',
                      value: item.abbreviation || 'N/A',
                      iconButton: (
                        <ChplTooltip title="Use this value in a upload file">
                          <IconButton color="primary" size="small">
                            <InfoIcon fontSize="small" />
                          </IconButton>
                        </ChplTooltip>
                      ),
                    },
                    {
                      label: 'Domain',
                      value: item.domainDisplay || 'N/A',
                      iconButton: (
                        <ChplTooltip title="Use this value in a upload file">
                          <IconButton color="primary" size="small">
                            <InfoIcon fontSize="small" />
                          </IconButton>
                        </ChplTooltip>
                      ),
                    },
                    {
                      label: 'Required Test',
                      value: `${item.removed ? 'Removed | ' : ''}${item.requiredTest || 'N/A'}`,
                    },
                    {
                      label: 'Applicable Criteria',
                      value: item.criteriaDisplay || 'N/A',
                    },
                  ],
                ]}
              />
            ))}
        </Box>
      </ChplFilterLayout>
    </>
  );
}

export default ChplG1g2View;

ChplG1g2View.propTypes = {
  g1g2: arrayOf(shape({})).isRequired,
};

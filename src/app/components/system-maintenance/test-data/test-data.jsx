import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@mui/material';
import DataUsageOutlinedIcon from '@mui/icons-material/DataUsageOutlined';

import ChplTestDataView from './test-data-view';

import { useFetchTestData } from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

function ChplTestData() {
  const { data, isLoading, isSuccess } = useFetchTestData();
  const [testData, setTestData] = useState([]);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setTestData(data);
  }, [data, isLoading, isSuccess]);

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          controls={0}
          fieldGroups={[1]}
          icon={DataUsageOutlinedIcon}
          label="Loading test data"
          title="Test Data"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                Test Data
                <DataUsageOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
            <ChplTestDataView
              testData={testData}
            />
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplTestData;

ChplTestData.propTypes = {
};

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@mui/material';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';

import ChplCqmsView from './cqms-view';

import { useFetchCqms } from 'api/standards';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';

function ChplCqms() {
  const { data, isLoading, isSuccess } = useFetchCqms();
  const [cqms, setCqms] = useState([]);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setCqms(data);
  }, [data, isLoading, isSuccess]);

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          fieldGroups={[2, [{ flex: '1 1 100%', lines: 2 }]]}
          icon={SpeedOutlinedIcon}
          label="Loading CQMs"
          title="CQMs"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                CQMs
                <SpeedOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
            <ChplCqmsView
              cqms={cqms}
            />
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplCqms;

ChplCqms.propTypes = {
};

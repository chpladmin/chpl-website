import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader } from '@mui/material';
import CodeOutlinedIcon from '@mui/icons-material/CodeOutlined';
import { useSnackbar } from 'notistack';

import ChplApiKeysView from './api-keys-view';

import { useDeleteKey, useFetchApiKeys } from 'api/api-keys';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { cardSx } from 'components/util/results-styles';
import { eventTrack } from 'services/analytics.service';
import { useAnalyticsContext } from 'shared/contexts';

function ChplApiKeys() {
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading, isSuccess } = useFetchApiKeys();
  const { mutate } = useDeleteKey();
  const [apiKeys, setApiKeys] = useState([]);

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setApiKeys([...data].sort((a, b) => (a.lastUsedDate < b.lastUsedDate ? -1 : 1)));
  }, [data, isLoading, isSuccess]);

  const handleDispatch = ({ action, payload }) => {
    if (action !== 'revoke') { return; }
    eventTrack({
      ...analytics,
      event: 'Revoke API Key',
    });
    mutate(payload, {
      onSuccess: () => {
        enqueueSnackbar(`API Key ${payload.key} has been revoked`, {
          variant: 'success',
        });
      },
      onError: (error) => {
        const message = error.response.data.error;
        enqueueSnackbar(message, {
          variant: 'error',
        });
      },
    });
  };

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          actions={1}
          controls={2}
          fieldGroups={[4]}
          icon={CodeOutlinedIcon}
          label="Loading API keys"
          title="API Keys"
        />
      )}
    >
      { () => (
        <Card sx={cardSx}>
          <CardHeader
            style={{ paddingLeft: '16px' }}
            title={(
              <>
                API Keys
                <CodeOutlinedIcon style={{ verticalAlign: 'middle', marginLeft: '8px' }} />
              </>
    )}
          />
          <CardContent sx={cardSx}>
            <ChplApiKeysView
              apiKeys={apiKeys}
              dispatch={handleDispatch}
            />
          </CardContent>
        </Card>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplApiKeys;

ChplApiKeys.propTypes = {
};

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Skeleton,
  Typography,
} from '@mui/material';
import { node, string } from 'prop-types';

import { usePostConfirmApiKey } from 'api/api-keys';
import { ChplSkeletonGate } from 'components/util';
import { utilStyles } from 'themes';

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr 1fr',
    gridRowGap: '8px',
  },
  centeredGridItem: {
    gridColumn: '2 / 4',
  },
};

const loadingStyles = {
  key: {
    display: 'inline-block',
    verticalAlign: 'middle',
  },
};

function ChplApiKeySuccess({ apiKey }) {
  return (
    <>
      <Typography variant="body1" gutterBottom>
        Congratulations on sucessfully registering your email for use with CHPL API.  CHPL has sent you an email containing your new API key.
      </Typography>
      <Typography variant="body1" gutterBottom data-testid="api-key-display">
        Your API key is: &nbsp;
        { apiKey }
      </Typography>
      <Typography variant="body1" gutterBottom>
        Your API key must be included in all API calls via either a header with the name &quot;API-Key&quot; or as a URL parameter named &quot;api_key&quot;.
      </Typography>
    </>
  );
}

ChplApiKeySuccess.propTypes = {
  apiKey: node.isRequired,
};

function ChplApiKeyFrame({ children }) {
  return (
    <Box sx={styles.grid}>
      <Box sx={styles.centeredGridItem}>
        <Card>
          <CardHeader title="API Key Confirmation" />
          <CardContent>
            { children }
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}

ChplApiKeyFrame.propTypes = {
  children: node.isRequired,
};

// Skeleton while the key is confirmed. Almost every confirmation succeeds, so
// it shows the success text, with a shape for the key
function ChplApiKeyConfirmLoading() {
  return (
    <>
      <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Confirming your API key</Box>
      <ChplApiKeyFrame>
        <ChplApiKeySuccess apiKey={<Skeleton variant="text" width="280px" sx={loadingStyles.key} aria-hidden="true" />} />
      </ChplApiKeyFrame>
    </>
  );
}

function ChplApiKeyConfirm({ hash }) {
  const { mutate } = usePostConfirmApiKey();
  const [apiKey, setApiKey] = useState({});
  const [confirmError, setConfirmError] = useState(false);
  const [isConfirming, setIsConfirming] = useState(true);

  useEffect(() => {
    mutate(hash, {
      onSuccess: (result) => {
        setApiKey(result);
        setIsConfirming(false);
      },
      onError: () => {
        setConfirmError(true);
        setIsConfirming(false);
      },
    });
  }, []);

  // Without this, "Your API key is:" shows with no key until the request answers
  const renderConfirmation = () => (
    <ChplApiKeyFrame>
      { confirmError
        ? (
          <>
            <Typography component="div" data-testid="api-key-error">
              There was an error confirming your email!
            </Typography>
            <Typography variant="body1" component="div">
              Possible reasons:
              <ul>
                <li>This email confirmation request has already been processed. Be sure to check your email for an email with your API key.</li>
                <li>The confirmation token in the URL is not correct.</li>
                <li>The confirmation succeeded, but the acknowledgement email was unable to be sent.</li>
              </ul>
            </Typography>
          </>
        ) : (
          <ChplApiKeySuccess apiKey={<strong>{ apiKey.key }</strong>} />
        )}
    </ChplApiKeyFrame>
  );

  return (
    <ChplSkeletonGate
      isLoading={isConfirming}
      skeleton={<ChplApiKeyConfirmLoading />}
    >
      { renderConfirmation }
    </ChplSkeletonGate>
  );
}

export default ChplApiKeyConfirm;

ChplApiKeyConfirm.propTypes = {
  hash: string.isRequired,
};

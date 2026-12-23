import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Skeleton,
  Typography,
} from '@mui/material';
import { node, string } from 'prop-types';

import { useDeleteSubscriber } from 'api/subscriptions';
import { ChplSkeletonGate } from 'components/util';
import { utilStyles } from 'themes';

const styles = {
  content: {
    display: 'grid',
    gap: '8px',
    gridTemplateColumns: '1fr',
  },
};

function ChplUnsubscribeAllFrame({ children }) {
  return (
    <Container sx={styles.content}>
      <Typography variant="h1">
        Unsubscribe
      </Typography>
      { children }
    </Container>
  );
}

ChplUnsubscribeAllFrame.propTypes = {
  children: node.isRequired,
};

function ChplUnsubscribeAllLoading() {
  return (
    <>
      <Box component="span" role="status" sx={utilStyles.visuallyHidden}>Unsubscribing</Box>
      <ChplUnsubscribeAllFrame>
        <Skeleton variant="text" width="60%" height="24px" aria-hidden="true" />
      </ChplUnsubscribeAllFrame>
    </>
  );
}

function ChplUnsubscribeAll(props) {
  const { hash } = props;
  const [message, setMessage] = useState(undefined);
  const deleteSubscriber = useDeleteSubscriber();

  useEffect(() => {
    deleteSubscriber.mutate({
      hash,
    }, {
      onSuccess: () => {
        setMessage('You have been unsubscribed from all CHPL notifications');
      },
      onError: (error) => {
        setMessage(error.response.data.error);
      },
    });
  }, []);

  const renderUnsubscribe = () => (
    <ChplUnsubscribeAllFrame>
      <Typography>
        { message }
      </Typography>
    </ChplUnsubscribeAllFrame>
  );

  return (
    <ChplSkeletonGate
      isLoading={!message}
      skeleton={<ChplUnsubscribeAllLoading />}
    >
      { renderUnsubscribe }
    </ChplSkeletonGate>
  );
}

export default ChplUnsubscribeAll;

ChplUnsubscribeAll.propTypes = {
  hash: string.isRequired,
};

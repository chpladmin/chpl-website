import React, { useContext, useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';

import ChplAnnouncementsView from './announcements-view';

import {
  useDeleteAnnouncement,
  useFetchAnnouncements,
  usePostAnnouncement,
  usePutAnnouncement,
} from 'api/announcements';
import ChplSystemMaintenanceLoading from 'components/system-maintenance/system-maintenance-loading';
import { ChplSkeletonGate } from 'components/util';
import { UserContext } from 'shared/contexts';

function ChplAnnouncements() {
  const { hasAnyRole } = useContext(UserContext);
  const { data, isLoading, isSuccess } = useFetchAnnouncements({ getFuture: hasAnyRole(['chpl-admin', 'chpl-onc']) });
  const deleteAnnouncementMutation = useDeleteAnnouncement();
  const postAnnouncement = usePostAnnouncement();
  const putAnnouncement = usePutAnnouncement();
  const { enqueueSnackbar } = useSnackbar();
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setAnnouncements(data);
  }, [data, isLoading, isSuccess]);

  const deleteAnnouncement = (request, onSuccess) => {
    deleteAnnouncementMutation.mutate(request, {
      onSuccess,
      onError: (error) => {
        const message = error.response.data?.error
              || error.response.data?.errorMessages.join(' ');
        enqueueSnackbar(message, {
          variant: 'error',
        });
      },
    });
  };

  const save = (request, onSuccess) => {
    const { mutate } = request.id ? putAnnouncement : postAnnouncement;
    mutate({
      ...request,
    }, {
      onSuccess,
      onError: (error) => {
        const message = error.response.data?.error
              || error.response.data?.errorMessages.join(' ');
        enqueueSnackbar(message, {
          variant: 'error',
        });
      },
    });
  };

  const handleDispatch = (action, payload, onSuccess) => {
    switch (action) {
      case 'delete':
        deleteAnnouncement(payload, onSuccess);
        break;
      case 'save':
        save(payload, onSuccess);
        break;
        // no default
    }
  };

  const isProcessing = postAnnouncement.isLoading || putAnnouncement.isLoading || deleteAnnouncementMutation.isLoading;

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={(
        <ChplSystemMaintenanceLoading
          editable
          fieldGroups={[[{ flex: '1 1 100%', lines: 2 }], 3]}
          icon={AnnouncementOutlinedIcon}
          label="Loading announcements"
          title="Announcements"
        />
      )}
    >
      { () => (
        <ChplAnnouncementsView
          announcements={announcements}
          dispatch={handleDispatch}
          isProcessing={isProcessing}
        />
      )}
    </ChplSkeletonGate>
  );
}

export default ChplAnnouncements;

ChplAnnouncements.propTypes = {
};

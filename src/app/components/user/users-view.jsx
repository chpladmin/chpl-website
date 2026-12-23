import React, { useContext, useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Container,
  Skeleton,
  Typography,
} from '@mui/material';
import {
  arrayOf,
  bool,
  func,
  number,
  string,
} from 'prop-types';

import ChplUserInvite from './user-invite';
import ChplUserView from './user-view';
import ChplUserEdit from './user-edit';

import { usePutUser } from 'api/users';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { compareStrings } from 'services/sort.service';
import { user as userPropType } from 'shared/prop-types';
import { UserContext, useAnalyticsContext } from 'shared/contexts';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    minHeight: 'calc(100vh - 188px)',
  },
  header: {
    padding: '16px',
    marginBottom: '16px',
    display: 'flex',
    gap: '8px',
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    border: '.5px solid #c2c6ca',
    borderRadius: '8px',
    boxShadow: 'rgb(149 157 165 / 10%) 0px 4px 8px',
    alignItems: 'stretch',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
    },
  },
  users: {
    display: 'grid',
    gap: '16px',
    gridTemplateColumns: 'repeat(auto-fill, minmax(225px, 1fr))',
    [theme.breakpoints.up('lg')]: {
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    },
  },
  cardHeaderAction: {
    margin: '0',
  },
};

// Inside the real Manage Users card: the search and invite row and each user
// card are outlined, with shapes for what waits on data
const loadingStyles = {
  header: {
    padding: '16px',
    marginBottom: '16px',
    display: 'flex',
    gap: '8px',
    flexDirection: 'column',
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    alignItems: 'stretch',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
    },
  },
  search: {
    flex: 1,
    borderRadius: '4px',
  },
  button: {
    borderRadius: '4px',
  },
  // A ChplUserView card: its name, its fields and its Edit button
  user: {
    border: `1px solid ${palette.skeletonBorder}`,
    borderRadius: '8px',
    display: 'grid',
    gridTemplateRows: '64px auto 50px',
  },
  userHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: '16px',
  },
  userContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '16px',
  },
  userField: {
    display: 'flex',
    flexDirection: 'column',
  },
  userActions: {
    display: 'flex',
    alignItems: 'center',
    padding: '8px',
  },
};

const valueWidths = ['80%', '55%', '70%', '40%'];

// The Manage Users card while its users load: its real title, a shape for the
// count, the search and invite row, and a grid of user cards. The status holds
// only the label, so screen readers don't read the real title as part of it.
function ChplUsersViewLoading({ announce = true }) {
  return (
    <Container disableGutters maxWidth="lg">
      <Box sx={styles.container}>
        { announce
          && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading users</Box>}
        <Card>
          <CardHeader
            title="Manage Users"
            sx={{
              '& .MuiCardHeader-action': styles.cardHeaderAction,
            }}
            action={<Skeleton variant="text" width="80px" height="24px" aria-hidden="true" />}
          />
          <CardContent aria-hidden="true">
            <Box sx={loadingStyles.header}>
              <Skeleton variant="rectangular" height="56px" sx={loadingStyles.search} />
              <Skeleton variant="rectangular" width="160px" height="40px" sx={loadingStyles.button} />
            </Box>
            <Box sx={styles.users}>
              {[...Array(6)].map((_user, userIdx) => (
                // eslint-disable-next-line react/no-array-index-key
                <Box key={userIdx} sx={loadingStyles.user}>
                  <Box sx={loadingStyles.userHeader}>
                    <Skeleton variant="text" width="60%" height="32px" />
                  </Box>
                  <Box sx={loadingStyles.userContent}>
                    {[...Array(4)].map((_field, fieldIdx) => (
                      // eslint-disable-next-line react/no-array-index-key
                      <Box key={fieldIdx} sx={loadingStyles.userField}>
                        <Skeleton variant="text" width="35%" height="20px" />
                        <Skeleton variant="text" width={valueWidths[(userIdx + fieldIdx) % valueWidths.length]} height="22px" />
                      </Box>
                    ))}
                  </Box>
                  <Box sx={loadingStyles.userActions}>
                    <Skeleton variant="rectangular" width="64px" height="36px" sx={loadingStyles.button} />
                  </Box>
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>
      </Box>
    </Container>
  );
}

function ChplUsersView({
  dispatch,
  groupNames,
  users: initialUsers,
  organizationId = undefined,
  isLoading = false,
}) {
  const { analytics } = useAnalyticsContext();
  const { hasAnyRole } = useContext(UserContext);
  const { isLoading: isProcessing, mutate } = usePutUser();
  const [activeUser, setActiveUser] = useState(undefined);
  const [errors, setErrors] = useState([]);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const handleFilter = (event) => {
    const regex = new RegExp(event.target.value, 'i');
    if (event.target.value.length > 0) {
      eventTrack({
        ...analytics,
        event: 'Search User',
        label: event.target.value,
      });
    }
    setUsers(initialUsers
      .filter((u) => regex.test(u.fullName)
                     || regex.test(u.email)
              || regex.test(u.subjectName)));
  };

  const handleDispatch = (action, data) => {
    switch (action) {
      case 'cancel':
        setActiveUser(undefined);
        setErrors([]);
        handleFilter({ target: { value: '' } });
        eventTrack({
          ...analytics,
          event: 'Cancel User Edit',
        });
        dispatch('cancel');
        break;
      case 'delete':
        setActiveUser(undefined);
        eventTrack({
          ...analytics,
          event: 'Delete User',
        });
        dispatch('delete', data);
        break;
      case 'edit':
        setActiveUser(data);
        setErrors([]);
        eventTrack({
          ...analytics,
          event: 'Edit User',
        });
        dispatch('edit', 'user');
        break;
      case 'invite':
        eventTrack({
          ...analytics,
          event: 'Send Invite',
        });
        dispatch('invite', data);
        break;
      case 'save':
        setErrors([]);
        mutate(data, {
          onSuccess: () => {
            setActiveUser(undefined);
            eventTrack({
              ...analytics,
              event: 'Save User',
            });
            dispatch('refresh');
          },
          onError: (error) => {
            if (error.response?.data?.error) {
              setErrors([error.response.data.error]);
            } else if (error.response?.data?.errorMessages?.length > 0) {
              setErrors(error.response.data.errorMessages);
            }
          },
        });
        break;
        // no default
    }
  };

  const displayUser = (userToDisplay) => (
    <ChplUserView
      key={userToDisplay.cognitoId}
      user={userToDisplay}
      dispatch={handleDispatch}
    />
  );

  const displayUserEdit = (userToEdit) => (
    <ChplUserEdit
      user={userToEdit}
      errors={errors}
      dispatch={handleDispatch}
      isProcessing={isProcessing}
      organizationId={organizationId}
    />
  );

  if (!hasAnyRole(['chpl-admin', 'chpl-onc', 'chpl-onc-acb', 'chpl-developer'])) {
    return null;
  }

  return (
    <ChplSkeletonGate
      isLoading={isLoading}
      skeleton={<ChplUsersViewLoading />}
    >
      { () => (
        <Container disableGutters maxWidth="lg">
          { activeUser
            && (
              displayUserEdit(activeUser)
            )}
          { !activeUser
            && (
              <Box sx={styles.container}>
                <Card>
                  <CardHeader
                    title="Manage Users"
                    sx={{
                      '& .MuiCardHeader-action': styles.cardHeaderAction,
                    }}
                    action={(
                      <Typography>
                        (
                        {users.length}
                        {' '}
                        user
                        {users.length === 1 ? '' : 's'}
                        )
                      </Typography>
                    )}
                  />
                  <CardContent>
                    <Box sx={styles.header}>
                      <ChplTextField
                        id="user-filter"
                        name="userFilter"
                        label="Search by Name or Email"
                        onChange={handleFilter}
                      />
                      <ChplUserInvite
                        groupNames={groupNames}
                        dispatch={handleDispatch}
                      />
                    </Box>
                    <Box sx={styles.users}>
                      { [...users]
                        .sort((a, b) => compareStrings(a.fullName, b.fullName))
                        .map((u) => displayUser(u))}
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            )}
        </Container>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplUsersView;
export { ChplUsersViewLoading };

ChplUsersViewLoading.propTypes = {
  announce: bool,
};

ChplUsersView.propTypes = {
  users: arrayOf(userPropType).isRequired,
  dispatch: func.isRequired,
  groupNames: arrayOf(string).isRequired,
  organizationId: number,
  isLoading: bool,
};

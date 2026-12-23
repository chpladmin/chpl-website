import React, {
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Skeleton,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AddIcon from '@mui/icons-material/Add';
import { useSnackbar } from 'notistack';
import { bool, oneOf } from 'prop-types';

import {
  useDeleteUserFromAcb,
  useFetchAcbs,
  useFetchUsersAtAcb,
  usePostUserInvitation,
} from 'api/acbs';
import { useFetchAtls } from 'api/atls';
import ChplOncOrganization from 'components/onc-organization/onc-organization';
import { ChplOncOrganizationViewLoading } from 'components/onc-organization/onc-organization-view';
import ChplUsers from 'components/user/users';
import { ChplUsersViewLoading } from 'components/user/users-view';
import {
  ChplPageBody,
  ChplPageHeader,
  ChplSkeletonGate,
} from 'components/util';
import { eventTrack } from 'services/analytics.service';
import { compareOrganizations } from 'services/sort.service';
import { AnalyticsContext, UserContext, useAnalyticsContext } from 'shared/contexts';
import { theme, utilStyles } from 'themes';

const styles = {
  ...utilStyles,
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: '16px',
    minHeight: 'calc(100vh - 247px)',
    [theme.breakpoints.up('md')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 3fr',
      alignItems: 'start',
    },
  },
  navigation: {
    display: 'flex',
    flexDirection: 'column',
  },
  menuItems: {
    padding: '8px',
    justifyContent: 'space-between',
    '&.Mui-disabled': {
      color: '#000',
      backgroundColor: '#f9f9f9',
      fontWeight: 600,
    },
  },
};

const loadingStyles = {
  // A menu button's padding and layout, without the highlight the real menu
  // gives its disabled (selected) item
  menuItem: {
    padding: '8px',
    justifyContent: 'space-between',
    pointerEvents: 'none',
  },
};

// ONC staff see the menu of organizations, with shapes for the names, beside
// the real maintenance card. Anyone else usually has a single organization,
// which opens straight away: its card, and for an ONC-ACB the card of its users
function ChplOncOrganizationsLoading({ orgType, showMenu }) {
  const label = orgType === 'acb' ? 'Loading ONC-ACBs' : 'Loading ONC-ATLs';
  const status = (
    <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">{ label }</Box>
  );
  if (!showMenu) {
    return (
      <>
        { status }
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <ChplOncOrganizationViewLoading />
          { orgType === 'acb'
            && <ChplUsersViewLoading announce={false} />}
        </Box>
      </>
    );
  }
  return (
    <>
      { status }
      <Box sx={styles.container}>
        <Box sx={styles.navigation}>
          <Card aria-hidden="true">
            {[...Array(6)].map((_org, idx) => (
              <Button
                // eslint-disable-next-line react/no-array-index-key
                key={idx}
                component="div"
                role="presentation"
                tabIndex={-1}
                disabled
                disableRipple
                fullWidth
                variant="text"
                endIcon={<ArrowForwardIcon />}
                sx={loadingStyles.menuItem}
              >
                <Skeleton variant="text" width="70%" height="24px" />
              </Button>
            ))}
          </Card>
        </Box>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <Card>
            <CardContent>
              <Typography>
                ONC Organization maintenance
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                variant="contained"
                color="primary"
                disabled
                endIcon={<AddIcon />}
              >
                Create
              </Button>
            </CardActions>
          </Card>
        </Box>
      </Box>
    </>
  );
}

ChplOncOrganizationsLoading.propTypes = {
  orgType: oneOf(['acb', 'atl']).isRequired,
  showMenu: bool.isRequired,
};

const none = [];

function ChplOncOrganizations({ orgType = 'acb' }) {
  const { hasAnyRole } = useContext(UserContext);
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const [activeId, setActiveId] = useState(undefined);
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState('');
  const [users, setUsers] = useState([]);
  const { mutate: remove } = useDeleteUserFromAcb();
  const { mutate: invite } = usePostUserInvitation();
  const acbQuery = useFetchAcbs(true);
  const atlQuery = useFetchAtls(true);
  const orgQuery = orgType === 'acb' ? acbQuery : atlQuery;
  const orgs = useMemo(() => {
    if (!orgQuery.data) { return none; }
    return [...(orgType === 'acb' ? orgQuery.data.acbs : orgQuery.data.atls)].sort(compareOrganizations);
  }, [orgQuery.data, orgType]);
  const userQuery = useFetchUsersAtAcb(orgs.find((org) => org.id === activeId), orgType);
  const roles = ['chpl-onc-acb'];
  let analyticsData;

  useEffect(() => {
    if (orgs.length === 1) {
      setActiveId(orgs[0].id);
    }
  }, [orgs]);

  useEffect(() => {
    if (orgType !== 'acb') { return; }
    if (userQuery.isLoading || !userQuery.isSuccess) { return; }
    setUsers(userQuery.data.users);
  }, [userQuery.data, userQuery.isLoading, userQuery.isSuccess, orgType]);

  const navigate = (target) => {
    const next = target || (orgs.length === 1 ? orgs[0] : undefined);
    setActiveId(next?.id);
    eventTrack({
      ...analyticsData.analytics,
      event: 'Navigate to Organization',
      label: target.name,
    });
    setIsCreating(false);
    setIsEditing('');
    if (!next) {
      setUsers([]);
    }
  };

  const handleDispatch = (action, payload) => {
    switch (action) {
      case 'cancel':
        setIsEditing('');
        break;
      case 'delete':
        remove({ id: activeId, userId: payload }, {
          onSuccess: () => {
            setIsEditing('');
          },
          onError: (error) => {
            console.log({ error });
          },
        });
        break;
      case 'edit':
        if (isCreating) {
          navigate(undefined);
        } else {
          setIsEditing(payload);
        }
        break;
      case 'invite':
        invite({ groupName: 'chpl-onc-acb', email: payload.email, organizationId: activeId }, {
          onSuccess: () => {
            enqueueSnackbar(`Email sent successfully to ${payload.email}`, {
              variant: 'success',
            });
          },
          onError: () => {
            enqueueSnackbar('Email was not sent', {
              variant: 'error',
            });
          },
        });
        break;
      case 'refresh':
        setIsEditing('');
        break;
        // no default
    }
  };

  analyticsData = {
    analytics: {
      ...analytics,
      category: orgType === 'acb' ? 'ONC-ACBs' : 'ONC-ATLs',
    },
  };

  // A single organization opens straight away, so wait for it to be selected too
  return (
    <>
      <ChplPageHeader text={orgType === 'acb' ? 'ONC-ACBs' : 'ONC-ATLs'} />
      <ChplPageBody>
        <ChplSkeletonGate
          isLoading={orgQuery.isLoading || (orgs.length === 1 && !activeId)}
          skeleton={(
            <ChplOncOrganizationsLoading
              orgType={orgType}
              showMenu={hasAnyRole(['chpl-admin', 'chpl-onc'])}
            />
          )}
        >
          { () => (
            <AnalyticsContext.Provider value={analyticsData}>
              <Box sx={orgs.length > 1 ? styles.container : undefined}>
                { orgs.length > 1
                  && (
                    <Box sx={styles.navigation}>
                      <Card>
                        { orgs.map((org) => (
                          <Button
                            key={org.name}
                            onClick={() => navigate(org)}
                            disabled={orgs.find((o) => o.id === activeId)?.name === org.name}
                            id={`onc-organizations-navigation-${org.name}`}
                            fullWidth
                            variant="text"
                            color="primary"
                            endIcon={<ArrowForwardIcon />}
                            sx={styles.menuItems}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                flexDirection: 'row',
                                gap: '4px',
                              }}
                            >
                              { org.retired ? <Chip size="small" color="default" variant="outlined" label="Retired" /> : '' }
                              { org.name }
                            </Box>
                          </Button>
                        ))}
                      </Card>
                    </Box>
                  )}
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  { activeId
                    && (
                      <>
                        { isEditing !== 'user'
                          && (
                            <ChplOncOrganization
                              dispatch={handleDispatch}
                              organization={orgs.find((org) => org.id === activeId)}
                              orgType={orgType}
                            />
                          )}
                        { isEditing !== 'org' && orgType === 'acb'
                          && (
                            <ChplUsers
                              users={users}
                              groupNames={roles}
                              dispatch={handleDispatch}
                              organizationId={activeId}
                              isLoading={userQuery.isInitialLoading}
                            />
                          )}
                      </>
                    )}
                  { !activeId && !isCreating
                    && (
                      <Card>
                        <CardContent>
                          <Typography>
                            ONC Organization maintenance
                          </Typography>
                        </CardContent>
                        { hasAnyRole(['chpl-admin', 'chpl-onc'])
                          && (
                            <CardActions>
                              <Button
                                variant="contained"
                                color="primary"
                                onClick={() => setIsCreating(true)}
                                endIcon={<AddIcon />}
                                id="create-new-organization"
                              >
                                Create
                              </Button>
                            </CardActions>
                          )}
                      </Card>
                    )}
                  { isCreating && hasAnyRole(['chpl-admin', 'chpl-onc'])
                    && (
                      <ChplOncOrganization
                        dispatch={handleDispatch}
                        organization={{}}
                        orgType={orgType}
                        isCreating
                      />
                    )}
                </Box>
              </Box>
            </AnalyticsContext.Provider>
          )}
        </ChplSkeletonGate>
      </ChplPageBody>
    </>
  );
}

export default ChplOncOrganizations;

ChplOncOrganizations.propTypes = {
  orgType: oneOf(['acb', 'atl']),
};

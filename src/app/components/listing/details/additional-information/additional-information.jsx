import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  Skeleton,
  Typography,
} from '@mui/material';
import { useSelector } from 'react-redux';
import { bool } from 'prop-types';

import ChplIcsFamily from 'components/listing/details/ics-family/ics-family';
import { ChplLink } from 'components/util';
import { getDisplayDateFormat } from 'services/date-util';
import { listing as listingType } from 'shared/prop-types/listing';

const getRelatives = (source, user, isParent, listings) => listings.map((listing) => (
  <ListItem key={listing.chplProductNumber}>
    { listing.id
      && (
        <ChplLink
          href={`#/listing/${listing.id}`}
          text={`${listing.chplProductNumber} (${getDisplayDateFormat(listing.certificationDay)})`}
          external={false}
          router={{ sref: 'listing', params: { id: listing?.id } }}
          analytics={{
            event: `Navigate to Listing from ${isParent ? 'ICS Source for' : 'Inherits From'} - ${listing.chplProductNumber}`,
            category: 'Listing Details',
            label: source.chplProductNumber,
            aggregationName: source.product.name,
            group: user?.role,
          }}
        />
      )}
    { !listing.id
      && (
        <Typography>{ listing.chplProductNumber }</Typography>
      )}
  </ListItem>
));

// Laid out as for a listing without ICS relatives, so there's no family diagram
function ChplAdditionalInformationLoading() {
  return (
    <Box sx={{ gap: '8px', display: 'flex', flexDirection: 'column' }}>
      <Card>
        <CardHeader title="Certification History" />
        <CardContent>
          <Typography variant="subtitle1">Inherited Certified Status (ICS):</Typography>
          <Skeleton variant="text" width="64px" height="24px" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader title="Estimated Number of Promoting Interoperability Users" />
        <CardContent>
          <Skeleton variant="text" width="45%" height="24px" />
        </CardContent>
      </Card>
    </Box>
  );
}

function ChplAdditionalInformation({ isConfirming = false, listing }) {
  const [currentPi, setCurrentPi] = useState(undefined);
  const user = useSelector((state) => state.userInfo.user);

  useEffect(() => {
    if (listing.promotingInteroperabilityUserHistory?.length > 0) {
      setCurrentPi([...listing.promotingInteroperabilityUserHistory].sort((a, b) => (a.userCountDate < b.userCountDate ? 1 : -1))[0]);
    }
  }, [listing]);

  return (
    <>
      <Box
        sx={{
          gap: '8px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        { listing.edition !== null && listing.edition.name === '2014'
        && (
          <Card>
            <CardHeader title="Test Results Summary" />
            <CardContent>
              { listing.reportFileLocation
                && (
                  <ChplLink
                    href={listing.reportFileLocation}
                    text={listing.reportFileLocation}
                    analytics={{
                      event: 'Navigate to Test Results Summary',
                      category: 'Listing Details',
                      label: listing.chplProductNumber,
                      aggregationName: listing.product.name,
                      group: user?.role,
                    }}
                  />
                )}
              { !listing.reportFileLocation
                && (
                  <Typography>No report on file.</Typography>
                )}
            </CardContent>
          </Card>
        )}
        { listing.ics !== null
        && (
          <Card>
            <CardHeader title="Certification History" />
            <CardContent>
              { listing.ics.inherits !== null
                && (
                  <>
                    <Typography variant="subtitle1">Inherited Certified Status (ICS):</Typography>
                    <Typography gutterBottom>{ listing.ics.inherits ? 'True' : 'False' }</Typography>
                  </>
                )}
              { listing.ics.inherits === null
                && (
                  <>
                    <Typography gutterBottom>N/A</Typography>
                  </>
                )}
              { listing.ics.parents?.length > 0
                && (
                  <>
                    <Typography variant="subtitle1">Inherits From:</Typography>
                    <List>
                      { getRelatives(listing, user, false, listing.ics.parents) }
                    </List>
                  </>
                )}
              { listing.ics.children?.length > 0
                && (
                  <>
                    <Typography variant="subtitle1">ICS Source for:</Typography>
                    <List>
                      { getRelatives(listing, user, true, listing.ics.children) }
                    </List>
                  </>
                )}
              { (listing.ics.parents?.length > 0 || listing.ics.children?.length > 0) && (listing.edition === null || listing.edition?.name === '2015') && !isConfirming
                && (
                  <ChplIcsFamily
                    id={listing.id}
                  />
                )}
            </CardContent>
          </Card>
        )}
        { listing.otherAcb !== null
        && (
          <Card>
            <CardHeader title="Other ACB" />
            <CardContent>
              <Typography>{ listing.otherAcb }</Typography>
            </CardContent>
          </Card>
        )}
        { listing.targetedUsers?.length > 0
        && (
          <Card>
            <CardHeader title="Developer Identified Targeted Users" />
            <CardContent>
              <List>
                { listing.targetedUsers.map((tu) => (
                  <ListItem key={tu.targetedUserName}>
                    { tu.targetedUserName }
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader title="Estimated Number of Promoting Interoperability Users" />
          <CardContent>
            { currentPi
            && (
              <Typography>
                { currentPi.userCount }
                , last updated on
                {' '}
                { getDisplayDateFormat(currentPi.userCountDate) }
              </Typography>
            )}
            { !currentPi
            && (
              <Typography>No Promoting Interoperability Users data exists.</Typography>
            )}
          </CardContent>
        </Card>
      </Box>
    </>
  );
}

export default ChplAdditionalInformation;
export { ChplAdditionalInformationLoading };

ChplAdditionalInformation.propTypes = {
  isConfirming: bool,
  listing: listingType.isRequired,
};

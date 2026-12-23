import React, { useContext, useEffect, useState } from 'react';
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
import { bool } from 'prop-types';
import { useSelector } from 'react-redux';

import { ChplLink, ChplSkeletonGate } from 'components/util';
import { getDisplayDateFormat } from 'services/date-util';
import { getStatusIcon } from 'services/listing.service';
import { FlagContext, UserContext } from 'shared/contexts';
import { listing as listingType } from 'shared/prop-types/listing';
import { theme, utilStyles } from 'themes';

const styles = {
  dataContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    flexWrap: 'nowrap',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      gap: '8px',
      flexWrap: 'wrap',
    },
  },
  dataBox: {
    width: '100%',
    [theme.breakpoints.up('sm')]: {
      width: '48%',
    },
    overflowWrap: 'anywhere',
  },
};

const loadingFields = [
  'CHPL Product Number:',
  'ONC-ACB Certification ID:',
  'Certification Date:',
  'Version:',
  'Certification Status:',
  'ONC-Authorized Certification Body:',
  'ONC-Authorized Testing Laboratory:',
  'Mandatory Disclosures:',
];
const loadingValueWidths = ['70%', '50%', '45%', '35%', '40%', '75%', '65%', '55%'];

// A label is a string, or [label, lines] for a value of several lines
const renderLoadingFields = (labels) => (
  <Box sx={styles.dataContainer}>
    { labels.map((entry, idx) => {
      const [label, lines] = Array.isArray(entry) ? entry : [entry, 1];
      return (
        <Box key={label} sx={styles.dataBox}>
          <Typography variant="subtitle1">{ label }</Typography>
          {[...Array(lines)].map((_line, lineIdx) => (
            // eslint-disable-next-line react/no-array-index-key
            <Skeleton key={lineIdx} variant="text" width={loadingValueWidths[(idx + lineIdx) % loadingValueWidths.length]} height="24px" />
          ))}
        </Box>
      );
    })}
  </Box>
);

// Only the fields every listing, or every active developer, shows have their real labels
function ChplListingInformationLoading({ announce = true }) {
  return (
    <Box
      sx={{
        gap: '16px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      { announce
        && <Box component="span" sx={utilStyles.visuallyHidden} role="status" aria-live="polite">Loading listing information</Box>}
      { renderLoadingFields(loadingFields) }
      <Card>
        <CardHeader title="Developer" />
        <CardContent>
          { renderLoadingFields(['Developer:', 'Developer Website:', 'Self-Developer:', ['Address:', 2], ['Contact:', 3]]) }
        </CardContent>
      </Card>
      <Card>
        <CardHeader title="Conditions and Maintenance of Certification" />
        <CardContent>
          { renderLoadingFields(['Attestations:']) }
        </CardContent>
      </Card>
    </Box>
  );
}

ChplListingInformationLoading.propTypes = {
  announce: bool,
};

function ChplListingInformation({ listing: initialListing }) {
  const user = useSelector((state) => state.userInfo.user);
  const { hti5ErdIsOn } = useContext(FlagContext);
  const { hasAnyRole } = useContext(UserContext);
  const [listing, setListing] = useState(undefined);

  useEffect(() => {
    setListing({
      ...initialListing,
      chplProductNumberHistory: [...new Set(initialListing.chplProductNumberHistory?.map((item) => item.chplProductNumber))]
        .filter((item) => item !== initialListing.chplProductNumber)
        .sort((a, b) => (a < b ? -1 : 1)),
    });
  }, [initialListing]);

  const canSeeEdition = () => listing.edition && (listing.edition.name !== '2015');

  const canViewRwtDates = () => {
    if (hasAnyRole(['chpl-admin', 'chpl-onc'])) { return true; }
    if (hasAnyRole(['chpl-onc-acb']) && user.organizations.some((o) => o.id === listing.certifyingBody.id)) { return true; }
    if (hasAnyRole(['chpl-developer']) && user.organizations.some((o) => o.id === listing.developer.id)) { return true; }
    return false;
  };

  const renderInformation = () => (
    <Box
      sx={{
        gap: '16px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={styles.dataContainer}>
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">CHPL Product Number:</Typography>
          <Typography gutterBottom>{listing.chplProductNumber}</Typography>
        </Box>
        { listing.acbCertificationId
         && (
           <Box sx={styles.dataBox}>
             <Typography variant="subtitle1">ONC-ACB Certification ID:</Typography>
             <Typography gutterBottom>{listing.acbCertificationId}</Typography>
           </Box>
         )}
        { listing.chplProductNumberHistory.length > 0
         && (
           <Box sx={styles.dataBox}>
             <Typography variant="subtitle1">Previous CHPL Product Numbers:</Typography>
             <List>
               {listing.chplProductNumberHistory.map((prev) => (
                 <ListItem key={prev}>
                   { prev }
                 </ListItem>
               ))}
             </List>
           </Box>
         )}
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">Certification Date:</Typography>
          <Typography gutterBottom>{getDisplayDateFormat(listing.certificationDay)}</Typography>
          { listing.product.ownerHistory?.length > 0
           && (
             <Box sx={styles.dataBox}>
               <Typography variant="subtitle1">Previous Developer:</Typography>
               <List>
                 {listing.product.ownerHistory.map((prev) => (
                   <ListItem key={prev.developer.id}>
                     {prev.developer.name}
                     <br />
                     Transfer Date:
                     {' '}
                     {getDisplayDateFormat(prev.transferDay)}
                   </ListItem>
                 ))}
               </List>
             </Box>
           )}
        </Box>
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">Version:</Typography>
          <Typography gutterBottom>{listing.version.version}</Typography>
        </Box>
        { canSeeEdition()
           && (
           <Box sx={styles.dataBox}>
             <Typography variant="subtitle1">Certification Edition:</Typography>
             <Typography gutterBottom>{listing.edition ? `${listing.edition.name}${listing.curesUpdate ? ' Cures Update' : ''}` : ''}</Typography>
           </Box>
           )}
        { listing.currentStatus
          && (
            <Box sx={styles.dataBox}>
              <Typography variant="subtitle1">Certification Status:</Typography>
              <Typography gutterBottom>
                {listing.currentStatus.status.name }
                { getStatusIcon(listing.currentStatus.status) }
              </Typography>
            </Box>
          )}
        { listing.practiceType?.name
         && (
           <Box sx={styles.dataBox}>
             <Typography variant="subtitle1">Practice Type:</Typography>
             <Typography gutterBottom>{listing.practiceType.name}</Typography>
           </Box>
         )}
        { listing.classificationType?.name
         && (
           <Box sx={styles.dataBox}>
             <Typography variant="subtitle1">Classification Type:</Typography>
             <Typography gutterBottom>{listing.classificationType.name}</Typography>
           </Box>
         )}
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">ONC-Authorized Certification Body:</Typography>
          <Typography gutterBottom>{listing.certifyingBody.name}</Typography>
        </Box>
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">ONC-Authorized Testing Laboratory:</Typography>
          { listing.testingLabs.map((atl) => (
            <Typography gutterBottom key={atl.testingLab.id}>{atl.testingLab.name}</Typography>
          ))}
          { listing.productAdditionalSoftware
           && (
             <>
               <Typography variant="subtitle1">Relied Upon Software:</Typography>
               <Typography gutterBottom>{listing.productAdditionalSoftware}</Typography>
             </>
           )}
          { listing.svapNoticeUrl
           && (
             <>
               <Typography variant="subtitle1">Standards Version Advancement Process Notice:</Typography>
               <ChplLink
                 href={listing.svapNoticeUrl}
                 analytics={{
                   event: 'Go to SVAP Notice',
                   category: 'Listing Details',
                   label: listing.chplProductNumber,
                   aggregationName: listing.product.name,
                   group: user?.role,
                 }}
               />
             </>
           )}
        </Box>
        <Box sx={styles.dataBox}>
          <Typography variant="subtitle1">Mandatory Disclosures:</Typography>
          { listing.mandatoryDisclosures
            ? (
              <ChplLink
                href={listing.mandatoryDisclosures}
                analytics={{
                  event: 'Go to Mandatory Disclosures',
                  category: 'Listing Details',
                  label: listing.chplProductNumber,
                  aggregationName: listing.product.name,
                  group: user?.role,
                }}
              />
            ) : (
              <Typography gutterBottom>No report on File</Typography>
            )}
        </Box>
      </Box>
      <Card>
        <CardHeader title="Developer" />
        <CardContent>
          <Box sx={styles.dataContainer}>
            <Box sx={styles.dataBox}>
              <Typography variant="subtitle1">Developer:</Typography>
              <ChplLink
                href={`#/organizations/developers/${listing.developer.id}`}
                text={listing.developer.name}
                analytics={{
                  event: 'Navigate to Developer',
                  category: 'Listing Details',
                  label: listing.chplProductNumber,
                  aggregationName: listing.product.name,
                  group: user?.role,
                }}
                external={false}
                router={{ sref: 'organizations.developers.developer', params: { id: listing.developer.id } }}
              />
            </Box>
            { listing.developer.statuses?.length > 0 && listing.developer.statuses?.some((status) => !status.endDate)
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">Developer Status:</Typography>
                  <Typography gutterBottom>{listing.developer.statuses.find((status) => !status.endDate).status.name}</Typography>
                </Box>
              )}
            { listing.developer.website
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">Developer Website:</Typography>
                  <ChplLink
                    href={listing.developer.website}
                    analytics={{
                      event: 'Go to Developer Website',
                      category: 'Listing Details',
                      label: listing.chplProductNumber,
                      aggregationName: listing.product.name,
                      group: user?.role,
                    }}
                  />
                </Box>
              )}
            <Box sx={styles.dataBox}>
              <Typography variant="subtitle1">Self-Developer:</Typography>
              <Typography gutterBottom>{listing.developer.selfDeveloper ? 'Yes' : 'No'}</Typography>
            </Box>
            { listing.developer.address
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">Address:</Typography>
                  <Typography variant="body1" gutterBottom>
                    <Box component="span" sx={utilStyles.srOnly}>Line 1:</Box>
                    {listing.developer.address.line1}
                    {listing.developer.address.line2
                     && (
                       <>
                         ,
                         {' '}
                         <Box component="span" sx={utilStyles.srOnly}>Line 2:</Box>
                         {listing.developer.address.line2}
                       </>
                     )}
                    <br />
                    <Box component="span" sx={utilStyles.srOnly}>City:</Box>
                    {listing.developer.address.city}
                    ,
                    {' '}
                    <Box component="span" sx={utilStyles.srOnly}>State:</Box>
                    {listing.developer.address.state}
                    {' '}
                    <Box component="span" sx={utilStyles.srOnly}>Zipcode:</Box>
                    {listing.developer.address.zipcode}
                    ,
                    {' '}
                    <Box component="span" sx={utilStyles.srOnly}>Country:</Box>
                    {listing.developer.address.country}
                  </Typography>
                </Box>
              )}
            { listing.product.contact
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">Contact:</Typography>
                  <Typography variant="body1" gutterBottom>
                    <Box component="span" sx={utilStyles.srOnly}>Full name:</Box>
                    {listing.product.contact.fullName}
                    {listing.product.contact.title
                     && (
                       <>
                         ,
                         {' '}
                         <Box component="span" sx={utilStyles.srOnly}>Title:</Box>
                         {listing.product.contact.title}
                       </>
                     )}
                    <br />
                    <Box component="span" sx={utilStyles.srOnly}>Phone:</Box>
                    {listing.product.contact.phoneNumber}
                    <br />
                    <Box component="span" sx={utilStyles.srOnly}>Email:</Box>
                    {listing.product.contact.email}
                  </Typography>
                </Box>
              )}
            { !listing.product.contact && listing.developer.contact
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1">Contact:</Typography>
                  <Typography variant="body1" gutterBottom>
                    <Box component="span" sx={utilStyles.srOnly}>Full name:</Box>
                    {listing.developer.contact.fullName}
                    { listing.developer.contact.title
                     && (
                       <>
                         ,
                         {' '}
                         <Box component="span" sx={utilStyles.srOnly}>Title:</Box>
                         {listing.developer.contact.title}
                       </>
                     )}
                    <br />
                    <Box component="span" sx={utilStyles.srOnly}>Phone:</Box>
                    {listing.developer.contact.phoneNumber}
                    <br />
                    <Box component="span" sx={utilStyles.srOnly}>Email:</Box>
                    {listing.developer.contact.email}
                  </Typography>
                </Box>
              )}
          </Box>
        </CardContent>
      </Card>
      <Card>
        <CardHeader title="Conditions and Maintenance of Certification" />
        <CardContent>
          <Box sx={styles.dataContainer}>
            <Box sx={styles.dataBox}>
              <Typography variant="subtitle1">Attestations:</Typography>
              <ChplLink
                href={`#/organizations/developers/${listing.developer.id}`}
                text={listing.developer.name}
                analytics={{
                  event: 'Navigate to Attestations',
                  category: 'Listing Details',
                  label: listing.chplProductNumber,
                  aggregationName: listing.product.name,
                  group: user?.role,
                }}
                external={false}
                router={{ sref: 'organizations.developers.developer', params: { id: listing.developer.id } }}
              />
            </Box>
            { ((!hti5ErdIsOn && (listing.rwtPlansUrl || listing.rwtPlansCheckDate)) || listing.rwtResultsUrl || listing.rwtResultsCheckDate)
              && (
                <Box sx={styles.dataBox}>
                  <Typography variant="subtitle1" gutterBottom>Real World Testing:</Typography>
                  { listing.rwtPlansUrl && !hti5ErdIsOn
                   && (
                     <>
                       <Typography variant="subtitle2">Plans:</Typography>
                       <ChplLink
                         href={listing.rwtPlansUrl}
                         analytics={{
                           event: 'Go to Real World Testing Plans',
                           category: 'Listing Details',
                           label: listing.chplProductNumber,
                           aggregationName: listing.product.name,
                           group: user?.role,
                         }}
                       />
                     </>
                   )}
                  { listing.rwtPlansCheckDate && canViewRwtDates() && !hti5ErdIsOn
                   && (
                     <>
                       <Typography variant="subtitle2">Last ONC-ACB RWT Plans Completeness Check:</Typography>
                       <Typography gutterBottom>{getDisplayDateFormat(listing.rwtPlansCheckDate)}</Typography>
                     </>
                   )}
                  { listing.rwtResultsUrl
                   && (
                     <>
                       <Typography variant="subtitle2">Results:</Typography>
                       <ChplLink
                         href={listing.rwtResultsUrl}
                         analytics={{
                           event: 'Go to Real World Testing Results',
                           category: 'Listing Details',
                           label: listing.chplProductNumber,
                           aggregationName: listing.product.name,
                           group: user?.role,
                         }}
                       />
                     </>
                   )}
                  { listing.rwtResultsCheckDate && canViewRwtDates()
                   && (
                     <>
                       <Typography variant="subtitle2">Last ONC-ACB RWT Results Completeness Check:</Typography>
                       <Typography gutterBottom>{getDisplayDateFormat(listing.rwtResultsCheckDate)}</Typography>
                     </>
                   )}
                </Box>
              )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );

  return (
    <ChplSkeletonGate
      isLoading={!listing}
      skeleton={<ChplListingInformationLoading />}
    >
      { renderInformation }
    </ChplSkeletonGate>
  );
}

export default ChplListingInformation;
export { ChplListingInformationLoading };

ChplListingInformation.propTypes = {
  listing: listingType.isRequired,
};

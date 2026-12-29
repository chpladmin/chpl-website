import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Container,
  IconButton,
  Skeleton,
  Typography,
  Fade,
} from '@mui/material';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import BlockIcon from '@mui/icons-material/Block';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CodeIcon from '@mui/icons-material/Code';
import DescriptionIcon from '@mui/icons-material/Description';
import DeveloperModeIcon from '@mui/icons-material/DeveloperMode';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import ImageIcon from '@mui/icons-material/Image';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';

import LandingBackgroundLogo from '../../../../assets/images/Certified-HealthIT-Product-List-LogoWhite.svg';

import { useFetchAnnouncements } from 'api/announcements';
import { ChplFilterSearchBar, useFilterContext } from 'components/filter';
import { ChplLink, ChplSkeletonGate } from 'components/util';
import { palette, theme, utilStyles } from 'themes';

const styles = {
  announcement: {
    marginBottom: '8px',
    color: palette.white,
  },
  heroSection: {
    paddingTop: '64px',
    paddingBottom: '80px',
    [theme.breakpoints.up('sm')]: {
      paddingTop: '48px',
    },
  },
  infoBox: {
    marginTop: '16px',
    padding: '16px',
    backgroundColor: palette.white,
    border: `1px solid ${palette.primary}`,
    borderRadius: '8px',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
  },
  carouselControls: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '8px',
  },
  carouselButton: {
    color: palette.white,
    '&:disabled': {
      color: palette.divider,
    },
  },
  shortcutCard: {
    display: 'flex',
    flexDirection: 'row',
    width: '100%',
    [theme.breakpoints.up('sm')]: {
      width: '100%',
    },
    [theme.breakpoints.up('md')]: {
      width: '48%',
    },
    [theme.breakpoints.up('lg')]: {
      width: '25%',
    },
  },
  shortcutCards: {
    width: '-webkit-fill-available',
    '& a': {
      fontSize: 'large',
    },
  },
  shortcutCardContainer: {
    display: 'flex',
    flexDirection: 'column',
    gridGap: '16px',
    flexWrap: 'nowrap',
    padding: '0 16px',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      padding: '0',
    },
    [theme.breakpoints.up('md')]: {
      flexWrap: 'wrap',
      justifyContent: 'space-evenly',
      padding: '0',
    },
    [theme.breakpoints.up('lg')]: {
      flexWrap: 'nowrap',
      padding: '0',
    },
  },
  shortcutCardText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    marginTop: '-4px',
  },
  complianceCard: {
    width: '100%',
    flexDirection: 'column',
    display: 'flex',
    [theme.breakpoints.up('sm')]: {
      width: '50%',
      flexDirection: 'row',
    },
  },
  complianceCardContent: {
    width: '100%',
    '& a': {
      fontSize: 'large',
    },
  },
  complianceCardsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gridGap: '16px',
    padding: '0 16px',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      padding: '0',
    },
  },
  helpCard: {
    width: '100%',
    flexDirection: 'column',
    display: 'flex',
    [theme.breakpoints.up('sm')]: {
      width: '33.3%',
      flexDirection: 'row',
    },
  },
  helpCardContent: {
    width: '100%',
    '& a': {
      fontSize: 'large',
    },
  },
  helpCardsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gridGap: '16px',
    padding: '0 16px',
    [theme.breakpoints.up('sm')]: {
      flexDirection: 'row',
      padding: '0',
    },
  },
  landingPageBackground: {
    backgroundPosition: '60vw 40vh',
    backgroundRepeat: 'no-repeat',
    backgroundColor: 'rgba(2,23,60,1)',
    backgroundImage: `linear-gradient(rgba(2,23,60,0.55), rgba(2,23,60,0.55)), url(${LandingBackgroundLogo})`,
    backgroundBlendMode: 'normal, soft-light',
    backgroundSize: '500px',
    minHeight: '75vh',
    flexGrow: 1,
    flexShrink: 0,
  },
  subHeaders: {
    color: palette.white,
    padding: '0 16px',
    [theme.breakpoints.up('sm')]: {
      padding: '0',
    },
  },
};

// On the page's dark background the skeletons are light
const onDark = { bgcolor: 'rgba(255, 255, 255, 0.15)' };

// The whole landing page while its announcements load. Unlike the other
// skeletons, each container (the search bar, the announcement and every card) is
// one solid block the size of the real one, rather than a frame of shapes. The
// blocks sit in the page's own containers, so they wrap at the same widths
const loadingStyles = {
  heroText: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  block: {
    ...onDark,
    borderRadius: '8px',
    width: '100%',
  },
  announcement: {
    marginTop: '16px',
  },
};

// Heights of the real containers: the search bar's 16px padding around its
// 48px field, and each kind of card with its padding and usual lines of text
const blockHeights = {
  announcement: '88px',
  compliance: '112px',
  help: '132px',
  searchBar: '80px',
  shortcut: '112px',
};

function ChplLandingPageLoading() {
  const renderBlocks = (count, wrapper, height) => [...Array(count)].map((_block, idx) => (
    // eslint-disable-next-line react/no-array-index-key
    <Box key={idx} sx={wrapper}>
      <Skeleton variant="rounded" height={height} sx={loadingStyles.block} />
    </Box>
  ));

  const renderHeading = (width) => (
    <Skeleton variant="text" width={width} height="40px" sx={[onDark, styles.subHeaders]} />
  );

  return (
    <Box role="status" aria-live="polite">
      <Box component="span" sx={utilStyles.visuallyHidden}>Loading the CHPL</Box>
      <Box aria-hidden="true">
        <Box
          sx={[{
            width: '100%',
          }, styles.heroSection]}
        >
          <Container maxWidth="md" sx={loadingStyles.heroText}>
            <Skeleton variant="text" width="85%" height="56px" />
            <Skeleton variant="text" width="100%" height="24px" />
            <Skeleton variant="text" width="65%" height="24px" />
          </Container>
        </Box>
        <Box
          sx={[{
            pb: 16,
          }, styles.landingPageBackground]}
        >
          <Container maxWidth="md">
            <Box
              sx={{
                position: 'relative',
                top: '-32px',
              }}
            >
              <Skeleton variant="rounded" height={blockHeights.searchBar} sx={loadingStyles.block} />
            </Box>
            <Skeleton variant="text" width="30%" height="40px" sx={onDark} />
            <Skeleton variant="rounded" height={blockHeights.announcement} sx={[loadingStyles.block, loadingStyles.announcement]} />
            <Box
              sx={{
                pt: 6,
                pb: 4,
              }}
            >
              { renderHeading('65%') }
            </Box>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <Box sx={styles.shortcutCardContainer}>
                { renderBlocks(4, styles.shortcutCard, blockHeights.shortcut) }
              </Box>
              <Box
                sx={{
                  pt: 4,
                  pb: 4,
                }}
              >
                { renderHeading('70%') }
              </Box>
              <Box sx={styles.helpCardsContainer}>
                { renderBlocks(3, styles.helpCard, blockHeights.help) }
              </Box>
              <Box
                sx={{
                  pt: 4,
                  pb: 4,
                }}
              >
                { renderHeading('40%') }
              </Box>
              <Box sx={styles.complianceCardsContainer}>
                { renderBlocks(2, styles.complianceCard, blockHeights.compliance) }
              </Box>
            </Box>
          </Container>
        </Box>
      </Box>
    </Box>
  );
}

function ChplLandingPage() {
  const { data, isLoading, isSuccess } = useFetchAnnouncements({ getFuture: false });
  // The search bar's filter options load too, and take longer than the
  // announcements; without waiting on them the cards arrive alone, beside a
  // search bar that is still a skeleton
  const { isLoading: filtersAreLoading } = useFilterContext();
  const [announcements, setAnnouncements] = useState([]);
  const [currentAnnouncementIndex, setCurrentAnnouncementIndex] = useState(0);

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setAnnouncements([...data].sort((a, b) => a.startDate - b.startDate));
  }, [data, isLoading, isSuccess]);

  const handlePrevious = () => {
    setCurrentAnnouncementIndex((prev) => (prev === 0 ? announcements.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentAnnouncementIndex((prev) => (prev === announcements.length - 1 ? 0 : prev + 1));
  };

  return (
    <ChplSkeletonGate
      isLoading={isLoading || filtersAreLoading}
      skeleton={<ChplLandingPageLoading />}
    >
      { () => (
        <>
          <Box
            sx={[{
              width: '100%',
            }, styles.heroSection]}
          >
            <Container maxWidth="md">
              <Typography align="center" variant="h1" gutterBottom>
                Welcome to the Certified Health IT Product List
              </Typography>
              <Typography align="center" variant="body1">
                The Certified Health IT Product List (CHPL) is a comprehensive and authoritative listing of all certified health information technology that have been successfully tested and certified by the ONC Health IT Certification program
              </Typography>
            </Container>
          </Box>
          <Box
            sx={[{
              pb: 16,
            }, styles.landingPageBackground]}
          >
            <Box sx={styles.landingPageImageryBackground}>
              <Container maxWidth="md">
                <Box
                  sx={{
                    position: 'relative',
                    top: '-32px',
                  }}
                >
                  <ChplFilterSearchBar
                    hideAdvancedSearch
                  />
                </Box>
                {announcements.length > 0 && (
                <>
                  <Typography sx={styles.announcement} variant="h2" id="announcements-heading">
                    Announcement
                    {announcements.length > 1 ? 's' : ''}
                  </Typography>
                  <Box
                    sx={[{
                      mb: 4,
                    }, styles.infoBox]}
                  >
                    {announcements.length === 1 ? (
                    // Single announcement - no carousel
                      <Box>
                        <Typography color="textPrimary" variant="body1">
                          <strong>{announcements[0].title}</strong>
                        </Typography>
                        {announcements[0].text && (
                        <Typography variant="body2">
                          {announcements[0].text}
                        </Typography>
                        )}
                      </Box>
                    ) : (
                    // Multiple announcements - show carousel
                      <Box sx={styles.carouselControls} role="region" aria-label="Announcement carousel">
                        <IconButton
                          onClick={handlePrevious}
                          sx={styles.carouselButton}
                          size="small"
                          color="primary"
                          aria-label="Previous announcement"
                        >
                          <ChevronLeftIcon color="primary" />
                        </IconButton>
                        <Fade in key={currentAnnouncementIndex} timeout={500}>
                          <Box
                            sx={{
                              flexGrow: 1,
                              flexDirection: 'column',
                            }}
                          >
                            <Typography color="textPrimary" variant="body1">
                              <strong>{announcements[currentAnnouncementIndex].title}</strong>
                            </Typography>
                            {announcements[currentAnnouncementIndex].text && (
                            <Typography variant="body2">
                              {announcements[currentAnnouncementIndex].text}
                            </Typography>
                            )}
                            <Typography variant="caption" aria-live="polite">
                              Announcement
                              {' '}
                              {currentAnnouncementIndex + 1}
                              {' '}
                              of
                              {' '}
                              {announcements.length}
                            </Typography>
                          </Box>
                        </Fade>
                        <IconButton
                          onClick={handleNext}
                          sx={styles.carouselButton}
                          size="small"
                          color="primary"
                          aria-label="Next announcement"
                        >
                          <ChevronRightIcon color="primary" />
                        </IconButton>
                      </Box>
                    )}
                  </Box>
                </>
                )}
                <Box
                  sx={{
                    pt: 6,
                    pb: 4,
                  }}
                >
                  <Typography sx={styles.subHeaders} align="left" component="h3" variant="h2" gutterBottom>
                    Use our shortcuts to help find a particular category of listings
                  </Typography>
                </Box>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <Box sx={styles.shortcutCardContainer}>
                    <Box sx={styles.shortcutCard}>
                      <Card sx={styles.shortcutCards}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <CodeIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/api-documentation"
                                  text="API Information"
                                  external={false}
                                  router={{ sref: 'shortcut.api-documentation' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'API Info for 2015 Ed. Products' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                This list includes all health IT products that have been certified to at least one API Criteria
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.shortcutCard}>
                      <Card sx={styles.shortcutCards}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <AssignmentTurnedInOutlinedIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/real-world-testing"
                                  text="Real World Testing"
                                  external={false}
                                  router={{ sref: 'shortcut.real-world-testing' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'Real World Testing' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                This list includes Health IT Module(s) eligible for Real World Testing, which is an annual Condition and Maintenance of Certification requirement
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.shortcutCard}>
                      <Card sx={styles.shortcutCards}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <ImageIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/charts"
                                  text="Charts"
                                  external={false}
                                  router={{ sref: 'charts' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'Charts' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                Charts are a dynamic display of the data currently on the CHPL
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.shortcutCard}>
                      <Card sx={styles.shortcutCards}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <TrendingUpIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/svap"
                                  text="SVAP Information"
                                  external={false}
                                  router={{ sref: 'shortcut.svap' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'SVAP' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                Standards Version Advancement Process (SVAP) This list includes Health IT Module(s) utilizing advanced interoperability standards through the SVAP process, promoting streamlined adoption and improved communication
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      pt: 4,
                      pb: 4,
                    }}
                  >
                    <Typography sx={styles.subHeaders} align="left" variant="h2">
                      Need Help? Learn more about CHPL through our documentation
                    </Typography>
                  </Box>
                  <Box sx={styles.helpCardsContainer}>
                    <Box sx={styles.helpCard}>
                      <Card sx={styles.helpCardContent}>
                        <CardContent>
                          <Box
                            sx={{
                              p: 4,
                              display: 'flex',
                              justifyContent: 'center',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <DescriptionIcon fontSize="large" style={{ color: theme.palette.primary.dark }} />
                            <Box>
                              <Typography align="center">
                                <ChplLink
                                  href="#/resources/overview"
                                  text="CHPL Overview"
                                  external={false}
                                  router={{ sref: 'resources.overview' }}
                                  analytics={{ event: 'Use Documentation Button', category: 'Navigation', label: 'CHPL Overview' }}
                                />
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.helpCard}>
                      <Card sx={styles.helpCardContent}>
                        <CardContent>
                          <Box
                            sx={{
                              p: 4,
                              display: 'flex',
                              justifyContent: 'center',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <DeveloperModeIcon fontSize="large" style={{ color: theme.palette.primary.dark }} />
                            <Box>
                              <Typography align="center">
                                <ChplLink
                                  href="#/resources/api"
                                  text="CHPL API"
                                  external={false}
                                  router={{ sref: 'resources.api' }}
                                  analytics={{ event: 'Use Documentation Button', category: 'Navigation', label: 'CHPL API' }}
                                />
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.helpCard}>
                      <Card sx={styles.helpCardContent}>
                        <CardContent>
                          <Box
                            sx={{
                              p: 4,
                              display: 'flex',
                              justifyContent: 'center',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: '8px',
                            }}
                          >
                            <MenuBookIcon fontSize="large" style={{ color: theme.palette.primary.dark }} />
                            <Box
                              sx={{
                                display: 'flex',
                                gap: '4px',
                              }}
                            >
                              <Typography align="center">
                                <ChplLink
                                  href="https://www.healthit.gov/sites/default/files/policy/chpl_public_user_guide.pdf"
                                  text="Training Guide"
                                  external={false}
                                  analytics={{ event: 'Use Documentation Button', category: 'Navigation', label: 'Training Guide' }}
                                />
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      pt: 4,
                      pb: 4,
                    }}
                  >
                    <Typography sx={styles.subHeaders} align="left" variant="h2">
                      Check our compliance pages
                    </Typography>
                  </Box>
                  <Box sx={styles.complianceCardsContainer}>
                    <Box sx={styles.complianceCard}>
                      <Card sx={styles.complianceCardContent}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <BlockIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/banned-developers"
                                  text="Banned Developers"
                                  external={false}
                                  router={{ sref: 'shortcut.banned-developers' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'Banned Developers' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                This is a list of health IT developers currently precluded from certifying any health IT products under the ONC Health IT Certification Program
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                    <Box sx={styles.complianceCard}>
                      <Card sx={styles.complianceCardContent}>
                        <CardContent>
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'row',
                              gap: '8px',
                            }}
                          >
                            <ErrorOutlineOutlinedIcon style={{ color: theme.palette.primary.dark }} />
                            <Box sx={styles.shortcutCardText}>
                              <Typography>
                                <ChplLink
                                  href="#/corrective-action"
                                  text="Products: Corrective Actions"
                                  external={false}
                                  router={{ sref: 'shortcut.corrective-action' }}
                                  analytics={{ event: 'Use Shortcut Button', category: 'Navigation', label: 'Products: Corrective Action' }}
                                />
                              </Typography>
                              <Typography variant="body2">
                                This is a list of all health IT products for which a non-conformity has been recorded. ONC-ACB or ONC determines that the product does not comply with a requirement of certification
                              </Typography>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    </Box>
                  </Box>
                </Box>
              </Container>
            </Box>
          </Box>
        </>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplLandingPage;

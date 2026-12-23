import React, { useEffect, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { object } from 'prop-types';

import ChplSedTaskParticipantsView from './sed-task-participants-view';

import { eventTrack } from 'services/analytics.service';
import { sortCriteria } from 'services/criteria.service';
import { compareStrings } from 'services/sort.service';
import { useAnalyticsContext } from 'shared/contexts';
import { palette, utilStyles, theme } from 'themes';

const styles = {
  ...utilStyles,
  accordion: {
    borderRadius: '4px',
    display: 'grid',
    borderColor: palette.divider,
    borderWidth: '.5px',
    borderStyle: 'solid',
  },
  accordionSummary: {
    backgroundColor: `${palette.white} !important`,
    borderRadius: '4px',
    padding: '0 4px',
    borderBottom: `.5px solid ${palette.divider}`,
  },
  summaryText: {
    textTransform: 'none',
  },
  accordionDetails: {
    borderRadius: '0 0 8px 8px',
  },
  taskData: {
    display: 'grid',
    flexDirection: 'column',
    gridTemplateColumns: '1fr',
    gridGap: '16px',
    [theme.breakpoints.up('sm')]: {
      gridTemplateColumns: '1fr 1fr',
    },
  },
  rotate: {
    transform: 'rotate(180deg)',
  },
};

const makeRounded = (val) => Math.round(val * 1000) / 1000;

const makePercentage = (val) => `${makeRounded(val * 100)}%`;

function ChplSedTaskView({ task: initialTask }) {
  const { analytics } = useAnalyticsContext();
  const [expanded, setExpanded] = useState(false);
  const [meanExperience, setMeanExperience] = useState(0);
  const [task, setTask] = useState(undefined);
  const [occupations, setOccupations] = useState([]);

  const getIcon = () => (expanded
    ? (
      <>
        <Typography color="primary" variant="body2">Hide Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" sx={styles.rotate} />
      </>
    )
    : (
      <>
        <Typography color="primary" variant="body2">Show Details</Typography>
        <ExpandMoreIcon color="primary" fontSize="large" />
      </>
    ));

  useEffect(() => {
    if (!initialTask) { return; }
    setTask(initialTask);
    setMeanExperience(makeRounded(initialTask.testParticipants.reduce((sum, participant) => sum + participant.productExperienceMonths, 0) / initialTask.testParticipants.length));
    const occupationsObj = initialTask.testParticipants.reduce((obj, participant) => {
      if (!obj[participant.occupation]) {
        return {
          ...obj,
          [participant.occupation]: 1,
        };
      }
      return {
        ...obj,
        [participant.occupation]: obj[participant.occupation] + 1,
      };
    }, {});
    setOccupations(Object
      .entries(occupationsObj)
      .map(([key, value]) => ({
        name: key,
        count: value,
        percentage: makePercentage(value / initialTask.testParticipants.length),
      }))
      .sort((a, b) => compareStrings(a.name, b.name)));
  }, [initialTask]);

  const handleAccordionChange = () => {
    eventTrack({
      ...analytics,
      event: expanded ? `Hide Details - ${task.description}` : `Show Details - ${task.description}`,
    });
    setExpanded(!expanded);
  };

  if (!task) { return null; }

  return (
    <Accordion
      sx={styles.accordion}
      onChange={handleAccordionChange}
      id={`task-id-${task.friendlyId}`}
    >
      <AccordionSummary
        sx={styles.accordionSummary}
        expandIcon={getIcon()}
        id={`task-id-${task.friendlyId}-header`}
      >
        <Typography variant="subtitle1" sx={styles.summaryText}>
          {task.description}
        </Typography>
      </AccordionSummary>
      <AccordionDetails
        sx={styles.accordionDetails}
        id={`task-id-${task.friendlyId}-details`}
      >
        <CardContent>
          <Box sx={styles.taskData}>
            <Card sx={styles.fullWidthGridRow} id="summary">
              <CardHeader title="Summary" />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Task Description</TableCell>
                    <TableCell>{ task.description }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Associated Certification Criteria</TableCell>
                    <TableCell>
                      <List>
                        {[...task.criteria]
                          .sort(sortCriteria)
                          .map((criterion) => (
                            <ListItem key={criterion.id}>
                              { criterion.removed && 'Removed | ' }
                              { criterion.number }
                            </ListItem>
                          ))}
                      </List>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
            <Card id="rating">
              <CardHeader title="Rating" />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Rating Scale</TableCell>
                    <TableCell>{ task.taskRatingScale }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Rating</TableCell>
                    <TableCell>{ task.taskRating }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Rating - Standard Deviation</TableCell>
                    <TableCell>{ task.taskRatingStddev }</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
            <Card>
              <CardHeader title="Task Time" />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Task Time - Mean (s) </TableCell>
                    <TableCell>{ task.taskTimeAvg }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Time - Standard Deviation (s)</TableCell>
                    <TableCell>{ task.taskTimeStddev }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Time Deviation - Observed/Optimal (s)</TableCell>
                    <TableCell>
                      { task.taskTimeDeviationObservedAvg }
                      {' '}
                      /
                      {' '}
                      { task.taskTimeDeviationOptimalAvg }
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
            <Card id="success">
              <CardHeader title="Task Success" />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Task Success - Mean (%) </TableCell>
                    <TableCell>{ task.taskSuccessAverage }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Success - Standard Deviation (%)</TableCell>
                    <TableCell>{ task.taskSuccessStddev }</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
            <Card>
              <CardHeader title="Task Errors" />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Task Errors - Mean (%) </TableCell>
                    <TableCell>{ task.taskErrors }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Errors - Standard Deviation (%)</TableCell>
                    <TableCell>{ task.taskErrorsStddev }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Task Path Deviation - Observed/Optimal (# of Steps)</TableCell>
                    <TableCell>
                      { task.taskPathDeviationObserved }
                      {' '}
                      /
                      {' '}
                      { task.taskPathDeviationOptimal }
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
            <Card sx={styles.fullWidthGridRow} id="participants">
              <CardHeader title="Participants" />
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'row',
                  justifyContent: 'flex-end',
                  p: 4,
                }}
              >
                <ChplSedTaskParticipantsView
                  participants={task.testParticipants}
                  task={task}
                />
              </Box>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell size="medium">Description</TableCell>
                    <TableCell size="medium">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Total Number of Participants</TableCell>
                    <TableCell>{ task.testParticipants.length }</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Occupation Breakdown</TableCell>
                    <TableCell>
                      <List>
                        {occupations
                          .map((occupation) => (
                            <ListItem key={occupation.name}>
                              { occupation.name }
                              :
                              {' '}
                              { occupation.count}
                              {' '}
                              /
                              { task.testParticipants.length }
                              {' '}
                              (
                              { occupation.percentage }
                              )
                            </ListItem>
                          ))}
                      </List>
                    </TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>Product Experience - Mean (Months)</TableCell>
                    <TableCell>{ meanExperience }</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
          </Box>
        </CardContent>
      </AccordionDetails>
    </Accordion>
  );
}

export default ChplSedTaskView;

ChplSedTaskView.propTypes = {
  task: object.isRequired,
};

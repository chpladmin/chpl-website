import React from 'react';
import { arrayOf, bool, func } from 'prop-types';

import ChplEditableJobEdit from './editable-job-edit';
import ChplSystemTriggerCreate from './system-trigger-create';
import ChplUserTriggerEdit from './user-trigger-edit';

import { acb as acbPropType, job as jobType } from 'shared/prop-types';

function ChplJobEdit({
  acbs = [],
  dispatch,
  isProcessing = false,
  job,
}) {
  if (job.jobDataMap?.editableJobFields) {
    return (
      <ChplEditableJobEdit
        job={job}
        dispatch={dispatch}
        isProcessing={isProcessing}
      />
    );
  }

  if (job.group === 'systemJobs') {
    return (
      <ChplSystemTriggerCreate
        job={job}
        dispatch={dispatch}
        isProcessing={isProcessing}
      />
    );
  }

  if (job.job.group === 'chplJobs' && acbs.length > 0) {
    return (
      <ChplUserTriggerEdit
        acbs={acbs}
        trigger={job}
        dispatch={dispatch}
        isProcessing={isProcessing}
      />
    );
  }

  return null;
}

export default ChplJobEdit;

ChplJobEdit.propTypes = {
  acbs: arrayOf(acbPropType),
  dispatch: func.isRequired,
  isProcessing: bool,
  job: jobType.isRequired,
};

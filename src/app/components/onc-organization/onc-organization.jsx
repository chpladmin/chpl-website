import React, { useEffect, useState } from 'react';
import { bool, func, string } from 'prop-types';

import ChplOncOrganizationEdit from './onc-organization-edit';
import ChplOncOrganizationView from './onc-organization-view';

import { usePostAcb, usePutAcb } from 'api/acbs';
import { usePostAtl, usePutAtl } from 'api/atls';
import { acb as acbPropType } from 'shared/prop-types';

function ChplOncOrganization({
  dispatch,
  organization,
  orgType,
  isCreating = false,
}) {
  const [errors, setErrors] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const postAcb = usePostAcb();
  const putAcb = usePutAcb();
  const postAtl = usePostAtl();
  const putAtl = usePutAtl();
  const isProcessing = postAcb.isLoading || putAcb.isLoading || postAtl.isLoading || putAtl.isLoading;

  useEffect(() => {
    setIsEditing(isCreating);
  }, [isCreating]);

  const handleDispatch = (action, payload) => {
    const { mutate } = isCreating ? (orgType === 'acb' ? postAcb : postAtl) : (orgType === 'acb' ? putAcb : putAtl); // eslint-disable-line no-nested-ternary
    switch (action) {
      case 'cancel':
        setErrors([]);
        setIsEditing(false);
        dispatch('edit', '');
        break;
      case 'edit':
        setErrors([]);
        setIsEditing(true);
        dispatch('edit', 'org');
        break;
      case 'save':
        setErrors([]);
        mutate(payload, {
          onSuccess: () => {
            setIsEditing(false);
            dispatch('edit', '');
          },
          onError: (error) => {
            if (error.response?.data?.error) {
              setErrors([error.response.data.error]);
            } else {
              setErrors(error.response?.data?.errorMessages ?? ['An error occurred. Please check your input and try again']);
            }
          },
        });
        break;
        // no default
    }
  };

  if (!organization) { return null; }

  if (isEditing) {
    return (
      <ChplOncOrganizationEdit
        organization={organization}
        dispatch={handleDispatch}
        errors={errors}
        isProcessing={isProcessing}
      />
    );
  }

  return (
    <ChplOncOrganizationView
      organization={organization}
      dispatch={handleDispatch}
    />
  );
}

export default ChplOncOrganization;

ChplOncOrganization.propTypes = {
  dispatch: func.isRequired,
  organization: acbPropType.isRequired,
  orgType: string.isRequired,
  isCreating: bool,
};

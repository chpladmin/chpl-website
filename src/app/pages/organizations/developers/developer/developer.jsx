import React, { useEffect, useState } from 'react';
import { useSnackbar } from 'notistack';
import { number, oneOfType, string } from 'prop-types';

import ChplDeveloperEdit from './developer-edit';
import ChplDeveloperJoin from './developer-join';
import ChplDeveloperLoading from './developer-loading';
import ChplDeveloperSplit from './developer-split';
import ChplDeveloperView from './developer-view';
import ChplProductEdit from './product-edit';
import ChplProductMerge from './product-merge';
import ChplProductSplit from './product-split';
import ChplVersionEdit from './version-edit';
import ChplVersionMerge from './version-merge';
import ChplVersionSplit from './version-split';

import { useDeleteUserFromDeveloper, useFetchDeveloperHierarchy } from 'api/developer';
import { usePostCreateInvitation } from 'api/users';
import ChplAttestationCreate from 'components/attestation/attestation-create';
import ChplAttestationEdit from 'components/attestation/attestation-edit';
import ChplDemographicsCreate from 'components/demographics/demographics-create';
import ChplRwtResultsCreate from 'components/real-world-testing/rwt-results-create';
import ChplSbulCreate from 'components/sbul/sbul-create';
import { ChplPageBody, ChplPageHeader, ChplSkeletonGate } from 'components/util';
import { AnalyticsContext, DeveloperContext, useAnalyticsContext } from 'shared/contexts';

function ChplDeveloperPage({ id }) {
  const { analytics } = useAnalyticsContext();
  const { enqueueSnackbar } = useSnackbar();
  const { data, isLoading, isSuccess } = useFetchDeveloperHierarchy({ id });
  const { mutate: deleteUserFromDeveloper } = useDeleteUserFromDeveloper();
  const { mutate: createInvitation } = usePostCreateInvitation();
  const [changeRequest, setChangeRequest] = useState(undefined);
  const [developer, setDeveloper] = useState(undefined);
  const [product, setProduct] = useState(undefined);
  const [version, setVersion] = useState(undefined);
  const [state, setState] = useState('view');

  useEffect(() => {
    if (isLoading || !isSuccess) {
      return;
    }
    setDeveloper(data);
  }, [data, isLoading, isSuccess]);

  const handleDispatch = (action, payload) => {
    switch (action) {
      case 'cancel':
        setState('view');
        break;
      case 'createAttestation':
      case 'createDemographics':
      case 'createRwtResults':
      case 'createSbul':
      case 'edit':
      case 'join':
      case 'split':
        setState(action);
        break;
      case 'editAttestation':
        setState(action);
        setChangeRequest(payload);
        break;
      case 'editProduct':
        setState(action);
        setProduct(payload);
        break;
      case 'editVersion':
        setState(action);
        setVersion({ version: payload.version, productId: payload.productId });
        break;
      case 'invite':
        createInvitation({
          ...payload,
          organizationId: developer.id,
        }, {
          onSuccess: () => {
            enqueueSnackbar(`Email sent successfully to ${payload.email}`, {
              variant: 'success',
            });
          },
          onError: (error) => {
            enqueueSnackbar(error.data?.error ?? 'An unexpected error has occurred.', {
              variant: 'error',
            });
          },
        });
        break;
      case 'delete':
        deleteUserFromDeveloper({ userId: payload, id: developer.id }, {
          onSuccess: () => {
            enqueueSnackbar('User removed', {
              variant: 'success',
            });
          },
          onError: () => {
            enqueueSnackbar('An unexpected error has occurred.', {
              variant: 'error',
            });
          },
        });
        break;
      case 'mergeProduct':
        setState(action);
        setProduct(payload);
        break;
      case 'splitProduct':
        setState(action);
        setProduct(payload);
        break;
      case 'mergeVersion':
        setState(action);
        setProduct(developer.products.find((p) => p.id === payload.product.id));
        setVersion(payload.product.versions.find((v) => v.id === payload.version));
        break;
      case 'splitVersion':
        setState(action);
        setVersion(payload.product.versions.find((v) => v.id === payload.version));
        break;
      default:
        console.error(`Unknown action: ${action} with payload: ${JSON.stringify(payload)}`);
    }
  };

  const renderDeveloper = () => {
    const developerState = {
      developer,
    };

    const analyticsData = {
      analytics: {
        ...analytics,
        category: 'Developer',
        label: developer.name,
      },
    };

    return (
      <AnalyticsContext.Provider value={analyticsData}>
        <DeveloperContext.Provider value={developerState}>
          <ChplPageHeader text={developer.name} />
          <ChplPageBody>
            { state === 'view'
              && (
                <ChplDeveloperView
                  dispatch={handleDispatch}
                />
              )}
            { state === 'edit'
              && (
                <ChplDeveloperEdit
                  dispatch={handleDispatch}
                />
              )}
            { state === 'editProduct'
              && (
                <ChplProductEdit
                  dispatch={handleDispatch}
                  productId={product.productId}
                  product={product}
                />
              )}
            { state === 'editVersion'
              && (
                <ChplVersionEdit
                  dispatch={handleDispatch}
                  productId={version.productId}
                  version={version.version}
                />
              )}
            { state === 'join'
              && (
                <ChplDeveloperJoin
                  dispatch={handleDispatch}
                />
              )}
            { state === 'mergeProduct'
              && (
                <ChplProductMerge
                  dispatch={handleDispatch}
                  developer={developer}
                  product={product}
                />
              )}
            { state === 'mergeVersion'
              && (
                <ChplVersionMerge
                  dispatch={handleDispatch}
                  product={product}
                  version={version}
                />
              )}
            { state === 'split'
              && (
                <ChplDeveloperSplit
                  dispatch={handleDispatch}
                />
              )}
            { state === 'splitProduct'
              && (
                <ChplProductSplit
                  dispatch={handleDispatch}
                  product={product}
                />
              )}
            { state === 'splitVersion'
              && (
                <ChplVersionSplit
                  dispatch={handleDispatch}
                  version={version}
                />
              )}
            { state === 'createAttestation'
              && (
                <ChplAttestationCreate
                  dispatch={handleDispatch}
                />
              )}
            { state === 'createDemographics'
              && (
                <ChplDemographicsCreate
                  dispatch={handleDispatch}
                />
              )}
            { state === 'createRwtResults'
              && (
                <ChplRwtResultsCreate
                  dispatch={handleDispatch}
                />
              )}
            { state === 'createSbul'
              && (
                <ChplSbulCreate
                  dispatch={handleDispatch}
                />
              )}
            { state === 'editAttestation'
              && (
                <ChplAttestationEdit
                  dispatch={handleDispatch}
                  changeRequest={changeRequest}
                />
              )}
          </ChplPageBody>
        </DeveloperContext.Provider>
      </AnalyticsContext.Provider>
    );
  };

  return (
    // TEMPORARY (OCD-5614): a real load always opens in the view state, so the
    // other states, such as join, preview their own skeletons
    <ChplSkeletonGate
      ignorePreview={state !== 'view'}
      isLoading={isLoading || !isSuccess || !developer}
      skeleton={(
        <ChplDeveloperLoading id={id} />
      )}
    >
      { renderDeveloper }
    </ChplSkeletonGate>
  );
}

export default ChplDeveloperPage;

ChplDeveloperPage.propTypes = {
  id: oneOfType([number, string]).isRequired,
};

import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Container,
  Divider,
  MenuItem,
  Typography,
} from '@mui/material';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { func, object } from 'prop-types';
import { useFormik } from 'formik';
import * as yup from 'yup';

import ChplConfirmStepLoading from './confirm-step-loading';

import { useFetchProductsByDeveloper } from 'api/product';
import { ChplSkeletonGate, ChplTextField } from 'components/util';
import { compareStrings } from 'services/sort.service';

const styles = {
  buttonCard: {
    padding: '32px',
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    backgroundColor: '#f5f9fd',
    whiteSpace: 'pre-wrap',
  },
  buttonCardFocused: {
    boxShadow: '0px 0px 16px 4px #337ab750',
    fontWeight: '600',
    backgroundColor: '#ffffff',
  },
  buttonContent: {
    display: 'flex',
    alignItems: 'center',
    flexDirection: 'column',
    whiteSpace: 'pre-wrap',
  },
  developerConfirm: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '32px',
    padding: '32px 0',
    alignItems: 'start',
  },
  developerSubContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'self-start',
    textAlign: 'center',
    gap: '32px',
  },
  developerInfo: {
    display: 'grid',
    gap: '16px',
    flexDirection: 'row',
    gridTemplateColumns: '1fr 1fr',
  },
  extraLargeIcons: {
    marginBottom: '8px',
    fontSize: '2em',
  },
  formContainer: {
    display: 'flex',
    gap: '16px',
    flexDirection: 'column',
  },
  formSubContainer: {
    display: 'grid',
    gap: '16px',
    flexDirection: 'row',
    gridTemplateColumns: '1fr',
  },
  orContainer: {
    display: 'flex',
    gap: '4px',
    flexDirection: 'column',
    paddingTop: '32px',
  },
  rejectButton: {
    backgroundColor: '#c44f65',
    color: '#ffffff',
    '&:hover': {
      backgroundColor: '#853544',
    },
  },
  selectedDeveloper: {
    fontWeight: '100',
    paddingTop: '8px',
  },
  verticalDivider: {
    height: '25%',
  },
};

const validationSchema = yup.object({
  name: yup.string()
    .required('Product Name is required'),
});

function ChplConfirmProduct({ developer, product: initialProduct, dispatch }) {
  const {
    data,
    isInitialLoading,
    isLoading,
    isSuccess,
  } = useFetchProductsByDeveloper({ id: developer.id });
  const [selectedProduct, setSelectedProduct] = useState('');
  const [products, setProducts] = useState([]);
  const [isCreating, setIsCreating] = useState(true);
  let formik;

  useEffect(() => {
    if (isLoading || !isSuccess) { return; }
    setProducts([...data.products]
      .sort((a, b) => compareStrings(a.name, b.name)));
  }, [data, isLoading, isSuccess]);

  useEffect(() => {
    const selected = products.find((p) => p.id === initialProduct.id);
    if (selected) {
      setSelectedProduct(selected);
    }
    setIsCreating(!initialProduct.id || products.length === 0);
  }, [initialProduct, products]);

  const handleCreationToggle = (creating) => {
    if (isCreating !== creating) {
      if (isCreating) {
        dispatch('select', selectedProduct);
      } else {
        formik.handleSubmit();
      }
      setIsCreating(creating);
    }
  };

  const handleChange = (...args) => {
    formik.handleChange(...args);
    formik.handleSubmit();
  };

  const handleSelectOnChange = (event) => {
    dispatch('select', event.target.value);
    setSelectedProduct(event.target.value);
  };

  const submit = () => {
    dispatch('edit', {
      name: formik.values.name,
    });
  };

  formik = useFormik({
    initialValues: {
      name: initialProduct?.name || '',
    },
    onSubmit: () => {
      submit();
    },
    validationSchema,
  });

  // The query is disabled when the developer is new, so wait on isInitialLoading.
  // Until the effect above has copied the products into state, the step would
  // open on the create form and then jump to the select
  return (
    <ChplSkeletonGate
      isLoading={isInitialLoading || (data?.products?.length > 0 && products.length === 0)}
      skeleton={<ChplConfirmStepLoading entity="product" isCreating={isCreating} label="Loading products" />}
    >
      { () => (
        <Container maxWidth="md">
          <Box sx={styles.developerConfirm}>
            <Box sx={styles.developerSubContainer}>
              <Button
                variant="outlined"
                fullWidth
                disabled={products?.length === 0}
                sx={[styles.buttonCard, !isCreating && styles.buttonCardFocused]}
                onClick={() => handleCreationToggle(false)}
              >
                <Box component="span" sx={styles.buttonContent}>
                  <CheckCircleIcon color="primary" sx={styles.extraLargeIcons} />
                  { selectedProduct
                    ? (
                      <>
                        {`Use "${selectedProduct.name}"`}
                      </>
                    ) : (
                      <>
                        Choose A Product To Use
                      </>
                    )}
                </Box>
              </Button>
              <Box sx={styles.orContainer}>
                <Divider />
                <Typography>OR</Typography>
                <Divider />
              </Box>
              <Button
                variant="outlined"
                fullWidth
                sx={[styles.buttonCard, isCreating && styles.buttonCardFocused]}
                onClick={() => handleCreationToggle(true)}
              >
                <Box component="span" sx={styles.buttonContent}>
                  <AddCircleIcon color="primary" sx={styles.extraLargeIcons} />
                  Create a Product
                </Box>
              </Button>
            </Box>
            <Divider />
            {isCreating
              ? (
                <Card>
                  <CardHeader title="Create A New Product" />
                  <CardContent>
                    <Box sx={styles.formContainer}>
                      <ChplTextField
                        id="name"
                        name="name"
                        label="Product Name"
                        value={formik.values.name}
                        error={formik.touched.name && !!formik.errors.name}
                        helperText={formik.touched.name && formik.errors.name}
                        onChange={handleChange}
                        onBlur={formik.handleBlur}
                      />
                    </Box>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader title="Select An Existing Product" />
                  <CardContent>
                    <ChplTextField
                      select
                      id="selected-product"
                      name="selectedProduct"
                      label="Select a Product"
                      required
                      value={selectedProduct}
                      onChange={handleSelectOnChange}
                    >
                      {products.map((item) => (
                        <MenuItem value={item} key={item.id}>
                          {item.name}
                        </MenuItem>
                      ))}
                    </ChplTextField>
                  </CardContent>
                </Card>
              )}
          </Box>
        </Container>
      )}
    </ChplSkeletonGate>
  );
}

export default ChplConfirmProduct;

ChplConfirmProduct.propTypes = {
  developer: object.isRequired,
  product: object.isRequired,
  dispatch: func.isRequired,
};

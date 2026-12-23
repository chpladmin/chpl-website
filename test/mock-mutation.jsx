/* eslint-env jest */
import { useState } from 'react';
import { act } from '@testing-library/react';

// A stand-in for a react-query useMutation result. Like react-query v4, it
// turns isLoading on one task after mutate() is called, so tests see the same
// gap the real hook leaves. succeed() and fail() settle the latest request,
// calling onSuccess or onError and then onSettled.
//
//   const put = mockMutation();
//   usePutThing.mockImplementation(put.useMutation);
//   ...
//   put.fail({ response: { data: { error: 'Save failed' } } });
const mockMutation = () => {
  let setIsLoading = () => {};
  let options = {};
  let pending;

  const mutate = jest.fn((variables, mutateOptions = {}) => {
    options = mutateOptions;
    pending = setTimeout(() => act(() => setIsLoading(true)), 0);
  });

  const useMutation = () => {
    const [isLoading, setLoading] = useState(false);
    setIsLoading = setLoading;
    return { isLoading, mutate };
  };

  const settle = (callback, value) => act(() => {
    clearTimeout(pending);
    setIsLoading(false);
    options[callback]?.(value);
    options.onSettled?.();
  });

  return {
    fail: (error) => settle('onError', error),
    mutate,
    succeed: (data) => settle('onSuccess', data),
    useMutation,
  };
};

export default mockMutation;

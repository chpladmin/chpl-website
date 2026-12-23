// react-query v4 publishes a mutation's isLoading to components from a
// setTimeout(0) scheduled when mutate() is called. Returning this from a Formik
// onSubmit, after the request has been sent, keeps isSubmitting on until one
// task later, by which time isLoading has taken over. A fast double-click can't
// slip through the gap between the two, and if no request was sent, Formik
// still clears isSubmitting, so the action bar can't get stuck.
const waitForMutationState = () => new Promise((resolve) => {
  setTimeout(resolve, 0);
});

export default waitForMutationState;

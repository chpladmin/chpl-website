import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Fab } from '@mui/material';
import { useRouter } from '@uirouter/react';
import { node } from 'prop-types';

// TEMPORARY (OCD-5614): a design aid for checking each page's skeleton against
// the page it stands in for. It's off unless env-config.js sets
// window.__env.SKELETON_PREVIEW to true: the container's SKELETON_PREVIEW
// variable does that, and so does `yarn start --env skeletonPreview`. When it's
// on, a button cycles the current page between its normal loading, its skeleton
// and its skeleton drawn over the loaded page. See "Previewing skeletons" in
// LOADING-SKELETONS.md.

const MODES = ['off', 'skeleton', 'overlay'];
const LABELS = {
  off: 'Skeleton: normal',
  skeleton: 'Skeleton: on',
  overlay: 'Skeleton: overlay',
};

// The action bar's buttons and message toggles all have ids starting with this
const ACTION_BAR_SELECTOR = '[id^="action-bar-"]';

const styles = {
  fab: {
    position: 'fixed',
    right: '16px',
    bottom: '16px',
    // Above the action bar's messages drawer (1298), below MUI dialogs (1300)
    zIndex: 1299,
    textTransform: 'none',
  },
  // Clears the action bar and the error and warning toggles that sit above it
  aboveActionBar: {
    bottom: '176px',
  },
};

const SkeletonPreviewContext = createContext(null);

// `__env` is injected at runtime from outside this repo, so the underscores are not ours to rename
// eslint-disable-next-line no-underscore-dangle
const isSkeletonPreviewEnabled = () => window.__env?.SKELETON_PREVIEW === true;

// Whether an action bar is on screen. Its owner page mounts and unmounts it, so
// watch the document rather than ask every page to report it
function useActionBarShowing(enabled) {
  const [showing, setShowing] = useState(false);

  useEffect(() => {
    if (!enabled) { return undefined; }
    const check = () => setShowing(!!document.querySelector(ACTION_BAR_SELECTOR));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [enabled]);

  return showing;
}

function ChplSkeletonPreviewFab() {
  const context = useContext(SkeletonPreviewContext);
  const actionBarShowing = useActionBarShowing(!!context);

  if (!context) { return null; }

  const { mode, registered, setMode } = context;
  if (registered === 0) { return null; }

  const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];

  return (
    <Fab
      variant="extended"
      size="small"
      color="primary"
      id="skeleton-preview-toggle"
      aria-label={`${LABELS[mode]}. Switch to ${LABELS[next].toLowerCase()}`}
      onClick={() => setMode(next)}
      sx={[styles.fab, actionBarShowing && styles.aboveActionBar]}
    >
      { LABELS[mode] }
    </Fab>
  );
}

function SkeletonPreviewProvider({ children }) {
  const router = useRouter();
  const enabled = isSkeletonPreviewEnabled();
  const [mode, setMode] = useState('off');
  const [registered, setRegistered] = useState(0);

  // Every page opens in its normal loading. A change of only dynamic params,
  // such as a search page's filters, isn't a new page
  useEffect(() => {
    if (!enabled) { return undefined; }
    return router.transitionService.onSuccess({}, (transition) => {
      if (!transition.dynamic()) { setMode('off'); }
    });
  }, [enabled, router]);

  const register = useCallback(() => {
    setRegistered((count) => count + 1);
    return () => setRegistered((count) => count - 1);
  }, []);

  const value = useMemo(() => ({
    mode, register, registered, setMode,
  }), [mode, register, registered]);

  if (!enabled) { return children; }

  return (
    <SkeletonPreviewContext.Provider value={value}>
      { children }
    </SkeletonPreviewContext.Provider>
  );
}

// The current page's preview mode: 'off', 'skeleton' or 'overlay'. Calling it
// registers the caller as a skeleton on the page, which is what makes the
// button appear. Always 'off' when the preview isn't enabled
function useSkeletonPreview() {
  const context = useContext(SkeletonPreviewContext);
  const register = context?.register;

  useEffect(() => (register ? register() : undefined), [register]);

  return context?.mode ?? 'off';
}

export { ChplSkeletonPreviewFab, SkeletonPreviewProvider, useSkeletonPreview };

SkeletonPreviewProvider.propTypes = {
  children: node.isRequired,
};

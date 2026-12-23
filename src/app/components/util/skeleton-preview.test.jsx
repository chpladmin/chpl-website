import React, { useState } from 'react';
import { node } from 'prop-types';
import {
  act,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import {
  ChplSkeletonPreviewFab,
  SkeletonPreviewProvider,
  useSkeletonPreview,
} from './skeleton-preview';

let onTransitionSuccess;
const mockRouter = {
  transitionService: {
    onSuccess: jest.fn((criteria, callback) => {
      onTransitionSuccess = callback;
      return jest.fn();
    }),
  },
};

jest.mock('@uirouter/react', () => ({
  useRouter: () => mockRouter,
}));

function Page() {
  const mode = useSkeletonPreview();
  return <div data-testid="mode">{ mode }</div>;
}

function Harness({ children }) {
  return (
    <SkeletonPreviewProvider>
      { children }
      <ChplSkeletonPreviewFab />
    </SkeletonPreviewProvider>
  );
}

Harness.propTypes = {
  children: node.isRequired,
};

const renderPage = () => render(<Harness><Page /></Harness>);
const button = () => screen.queryByRole('button', { name: /^Skeleton:/ });
const mode = () => screen.getByTestId('mode').textContent;
const transition = (dynamic) => act(() => { onTransitionSuccess({ dynamic: () => dynamic }); });

describe('the skeleton preview', () => {
  /* eslint-disable no-underscore-dangle -- `__env` is injected at runtime from outside this repo */
  beforeEach(() => {
    onTransitionSuccess = undefined;
    jest.clearAllMocks();
  });

  afterEach(() => {
    delete window.__env;
  });

  describe('when the flag is off', () => {
    it.each([
      ['there is no env-config', undefined],
      ['the flag is missing', {}],
      ['the flag is not exactly true', { SKELETON_PREVIEW: 'true' }],
    ])('shows no button and leaves pages in normal mode when %s', (description, env) => {
      window.__env = env;
      renderPage();

      expect(button()).toBeNull();
      expect(mode()).toBe('off');
      expect(mockRouter.transitionService.onSuccess).not.toHaveBeenCalled();
    });
  });

  describe('when the flag is on', () => {
    beforeEach(() => {
      window.__env = { SKELETON_PREVIEW: true };
    });

    it('shows no button on a page without a skeleton', () => {
      render(<Harness><div>No skeleton here</div></Harness>);

      expect(button()).toBeNull();
    });

    it('shows the button once a skeleton registers, in normal mode', () => {
      renderPage();

      expect(button()).toHaveTextContent('Skeleton: normal');
      expect(button()).toHaveAccessibleName('Skeleton: normal. Switch to skeleton: on');
      expect(mode()).toBe('off');
    });

    it('cycles normal, on, overlay and back to normal', () => {
      renderPage();

      fireEvent.click(button());
      expect(button()).toHaveTextContent('Skeleton: on');
      expect(mode()).toBe('skeleton');

      fireEvent.click(button());
      expect(button()).toHaveTextContent('Skeleton: overlay');
      expect(mode()).toBe('overlay');

      fireEvent.click(button());
      expect(button()).toHaveTextContent('Skeleton: normal');
      expect(mode()).toBe('off');
    });

    it('hides the button when the last skeleton on the page unmounts', () => {
      function Toggle() {
        const [showing, setShowing] = useState(true);
        return (
          <>
            <button type="button" onClick={() => setShowing(false)}>Leave</button>
            { showing && <Page /> }
            { showing && <Page /> }
          </>
        );
      }
      render(<Harness><Toggle /></Harness>);
      expect(button()).not.toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Leave' }));

      expect(button()).toBeNull();
    });

    it('goes back to normal mode on a new page', () => {
      renderPage();
      fireEvent.click(button());
      expect(mode()).toBe('skeleton');

      transition(false);

      expect(mode()).toBe('off');
    });

    it('keeps the mode when only dynamic parameters change, such as filters', () => {
      renderPage();
      fireEvent.click(button());

      transition(true);

      expect(mode()).toBe('skeleton');
    });

    it('moves the button up while an action bar is on screen', async () => {
      renderPage();
      expect(button()).not.toHaveStyle({ bottom: '176px' });

      const actionBar = document.createElement('div');
      actionBar.id = 'action-bar-save';
      await act(async () => { document.body.appendChild(actionBar); });
      expect(button()).toHaveStyle({ bottom: '176px' });

      await act(async () => { actionBar.remove(); });
      expect(button()).not.toHaveStyle({ bottom: '176px' });
    });
  });
  /* eslint-enable no-underscore-dangle */
});

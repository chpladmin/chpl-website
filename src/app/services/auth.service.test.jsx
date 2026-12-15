import { getLoginLandingState } from './auth.service';

describe('getLoginLandingState', () => {
  it('sends ONC users to the Compliance Dashboard', () => {
    expect(getLoginLandingState({ role: 'chpl-onc' })).toBe('compliance-dashboard');
  });

  it.each(['chpl-admin', 'chpl-onc-acb', 'chpl-developer', 'chpl-cms-staff', 'chpl-onc-extra'])('has no special landing for %s', (role) => {
    expect(getLoginLandingState({ role })).toBeNull();
  });

  it.each([undefined, null, {}, { role: null }])('has no special landing without a usable user (%p)', (user) => {
    expect(getLoginLandingState(user)).toBeNull();
  });
});

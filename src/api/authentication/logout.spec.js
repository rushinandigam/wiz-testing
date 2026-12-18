import { test, expect } from '@playwright/test';
import { authUsers, getUser } from '../../data/auth-test-data.js';
import {
  apiUrl,
  loginAndGetToken,
  logout,
} from '../../helpers/auth-helpers.js';

const roles = Object.keys(authUsers);

test.describe('WIZ-19: Logout API', () => {

  for (const role of roles) {
    test(`${role} - should logout successfully and invalidate token`, async ({ request }) => {
      const user = getUser(role);

      const { token } = await loginAndGetToken(request, user);

      // First logout should succeed.
      const logoutResponse = await logout(request, token);

      expect(logoutResponse.status()).toBe(200);

      const result = await logoutResponse.json();

      expect(result.status).toBe(0);
      expect(result.message).toBe('Logout successful');

      // Same token must no longer work.
      const secondLogoutResponse = await logout(request, token);

      expect(secondLogoutResponse.status()).toBe(401);
    });
  }

  test('should reject logout without authorization token', async ({ request }) => {
    const response = await request.post(apiUrl('/auth/logout'));

    expect(response.status()).toBe(401);
  });

  test('should reject logout with invalid token', async ({ request }) => {
    const response = await request.post(apiUrl('/auth/logout'), {
      headers: {
        Authorization: 'Bearer invalid-token',
      },
    });

    expect(response.status()).toBe(401);
  });

});
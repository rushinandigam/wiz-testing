import { test, expect } from '@playwright/test';
import { getUser, resetTargetUid } from '../../data/auth-test-data.js';
import {
  apiUrl,
  loginAndGetToken,
} from '../../helpers/auth-helpers.js';

test.describe('WIZ-17: Password Recovery API', () => {

  test('Head should request own password recovery', async ({ request }) => {
    const head = getUser('head');

    const response = await request.post(apiUrl('/auth/forgot-password'), {
      data: {
        iid: head.iid,
        uid: head.uid,
      },
    });

    expect(response.status()).toBe(200);

    const result = await response.json();

    expect(result.status).toBe(0);
    expect(result.message).toBe('Password reset link sent');
  });

  test('should not disclose whether a user exists', async ({ request }) => {
    const head = getUser('head');

    const validResponse = await request.post(
      apiUrl('/auth/forgot-password'),
      {
        data: {
          iid: head.iid,
          uid: head.uid,
        },
      }
    );

    const invalidResponse = await request.post(
      apiUrl('/auth/forgot-password'),
      {
        data: {
          iid: head.iid,
          uid: 'unknown-user-that-does-not-exist',
        },
      }
    );

    expect(validResponse.status()).toBe(200);
    expect(invalidResponse.status()).toBe(200);

    const validResult = await validResponse.json();
    const invalidResult = await invalidResponse.json();

    // Both responses should avoid revealing account existence.
    expect(invalidResult.message).toBe(validResult.message);
  });

  test('should reject missing UID', async ({ request }) => {
    const head = getUser('head');

    const response = await request.post(
      apiUrl('/auth/forgot-password'),
      {
        data: {
          iid: head.iid,
        },
      }
    );

    expect(response.status()).toBe(400);
  });

  test('should reject missing institution ID', async ({ request }) => {
    const head = getUser('head');

    const response = await request.post(
      apiUrl('/auth/forgot-password'),
      {
        data: {
          uid: head.uid,
        },
      }
    );

    expect(response.status()).toBe(400);
  });

  test('Head should reset a disposable Student/Monitor account', async ({ request }) => {
    test.skip(
      process.env.RUN_DESTRUCTIVE_RECOVERY_TESTS !== 'true',
      'Enable RUN_DESTRUCTIVE_RECOVERY_TESTS=true to run this destructive test'
    );

    test.skip(
      !resetTargetUid,
      'RESET_TARGET_UID is required'
    );

    const head = getUser('head');

    const { token } = await loginAndGetToken(request, head);

    const response = await request.post(
      apiUrl('/auth/reset-password'),
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        data: {
          uid: resetTargetUid,
        },
      }
    );

    expect(response.status()).toBe(200);

    const result = await response.json();

    expect(result.status).toBe(0);
    expect(result.message).toBe('Password reset successful');
    expect(result.body.must_change_pwd).toBe(true);

    // API must not expose the temporary password.
    expect(result.body).not.toHaveProperty('password');
    expect(result.body).not.toHaveProperty('temporary_password');
  });

  test('should reject recovery request with invalid data types', async ({ request }) => {
    const response = await request.post(
      apiUrl('/auth/forgot-password'),
      {
        data: {
          iid: 'invalid-institution-id',
          uid: 12345,
        },
      }
    );

    expect(response.status()).toBe(400);
  });

});
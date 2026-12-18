import { test, expect } from '@playwright/test';
import { authUsers, getUser } from '../../data/auth-test-data.js';
import { apiUrl, login } from '../../helpers/auth-helpers.js';

const roles = Object.keys(authUsers);

test.describe('WIZ-15: Login API', () => {

  for (const role of roles) {
    test(`${role} - should login successfully`, async ({ request }) => {
      const user = getUser(role);

      const response = await login(request, user);

      expect(response.status()).toBe(200);

      const result = await response.json();

      expect(result.status).toBe(0);
      expect(result.message).toBe('Login successful');

      expect(result.body).toMatchObject({
        iid: user.iid,
        uid: user.uid,
      });

      expect(result.body.token).toBeTruthy();
      expect(result.body.name).toBeTruthy();
      expect(result.body.expires_at).toBeTruthy();
      expect(typeof result.body.must_change_pwd).toBe('boolean');
    });
  }

  test('should reject incorrect password', async ({ request }) => {
    const user = getUser('head');

    const response = await request.post(apiUrl('/auth/login'), {
      data: {
        iid: user.iid,
        uid: user.uid,
        password: 'IncorrectPassword@123',
        role: user.role,
      },
    });

    expect(response.status()).toBe(401);

    const result = await response.json();

    expect(result.status).toBe('AUTH-001');
    expect(result.message).toBe('Invalid credentials');
  });

  test('should reject nonexistent institution ID', async ({ request }) => {
    const user = getUser('head');

    const response = await request.post(apiUrl('/auth/login'), {
      data: {
        iid: 0,
        uid: user.uid,
        password: user.password,
        role: user.role,
      },
    });

    expect(response.status()).toBe(401);
  });

  test('should reject role mismatch', async ({ request }) => {
    const user = getUser('head');

    const response = await request.post(apiUrl('/auth/login'), {
      data: {
        iid: user.iid,
        uid: user.uid,
        password: user.password,
        role: 'student',
      },
    });

    expect(response.status()).toBe(401);
  });

  test('should reject missing password', async ({ request }) => {
    const user = getUser('head');

    const response = await request.post(apiUrl('/auth/login'), {
      data: {
        iid: user.iid,
        uid: user.uid,
        role: user.role,
      },
    });

    expect(response.status()).toBe(400);
  });

  test('should reject unsupported role', async ({ request }) => {
    const user = getUser('head');

    const response = await request.post(apiUrl('/auth/login'), {
      data: {
        iid: user.iid,
        uid: user.uid,
        password: user.password,
        role: 'unknown',
      },
    });

    expect(response.status()).toBe(400);
  });

});
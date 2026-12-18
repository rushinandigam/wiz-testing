import { expect } from '@playwright/test';

const BASE_URL = process.env.API_BASE_URL?.replace(/\/+$/, '');

if (!BASE_URL) {
  throw new Error('API_BASE_URL is missing in .env');
}

export function apiUrl(path) {
  return `${BASE_URL}${path}`;
}

export async function login(request, user) {
  const response = await request.post(apiUrl('/auth/login'), {
    data: {
      iid: user.iid,
      uid: user.uid,
      password: user.password,
      role: user.role,
    },
  });

  return response;
}

export async function loginAndGetToken(request, user) {
  const response = await login(request, user);

  expect(
    response.status(),
    `Login failed for ${user.role}`
  ).toBe(200);

  const result = await response.json();

  expect(result.status).toBe(0);
  expect(result.body).toBeTruthy();
  expect(result.body.token).toBeTruthy();

  return {
    token: result.body.token,
    response,
    body: result.body,
  };
}

export function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function changePassword(
  request,
  token,
  currentPassword,
  newPassword
) {
  return request.put(apiUrl('/auth/password'), {
    headers: authHeaders(token),
    data: {
      current_password: currentPassword,
      new_password: newPassword,
    },
  });
}

export async function logout(request, token) {
  return request.post(apiUrl('/auth/logout'), {
    headers: authHeaders(token),
  });
}
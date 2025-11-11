import { test, expect, request } from '@playwright/test';
import { getAccessToken } from '../utils/helpers.js';
import { currentEnv } from '../configs/envConfig.js';

const EMAIL = 'trainee81.glophics@gmail.com';
const OLD_PASSWORD = '123456';
const NEW_PASSWORD = '1234567';

test('Old access token is revoked after password change', async ({ request }) => {
  const baseUrl = currentEnv.baseUrl;

  // Step 1: Log in via API and get token
  const loginResponse = await request.post(`${baseUrl}api/login`, {
    data: { email: EMAIL, password: OLD_PASSWORD }
  });

  expect(loginResponse.ok()).toBeTruthy();
  const oldToken = (await loginResponse.json()).accessToken;
  expect(oldToken).toBeTruthy();
  console.log('✅ Got old access token:', oldToken);

  // Step 2: Change password via API
  const changeResponse = await request.post(`${baseUrl}api/change-password`, {
    data: { oldPassword: OLD_PASSWORD, newPassword: NEW_PASSWORD },
    headers: { Authorization: `Bearer ${oldToken}` }
  });
  expect(changeResponse.ok()).toBeTruthy();
  console.log('🔄 Password changed');

  // Step 3: Try to use old token to access a protected API
  const protectedResponse = await request.get(`${baseUrl}api/protected-resource`, {
    headers: { Authorization: `Bearer ${oldToken}` }
  });

  // Expect 401 Unauthorized or similar
  expect(protectedResponse.status()).toBe(401);
  console.log('✅ Old token is revoked, access denied as expected');
});

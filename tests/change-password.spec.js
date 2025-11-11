import { test, expect, chromium, request as pwRequest } from '@playwright/test';
import { login } from '../utils/login.js';
import { getAccessToken } from '../utils/helpers.js';
import { isNotificationVisible } from '../utils/helpers.js';
import { currentEnv } from '../configs/envConfig.js';

const EMAIL = 'trainee81.glophics@gmail.com';
const OLD_PASSWORD = '1234567';
const NEW_PASSWORD = '123456';

const MAIN_WIDTH = 1920;
const MAIN_HEIGHT = 1080;
const HALF_WIDTH = MAIN_WIDTH / 2;


test.describe('Change Password Logs Out Other Devices + API Token Check', () => {
  test.setTimeout(180000); // 3 minutes

  test('Browser B should be logged out and old token revoked', async () => {
    const baseUrl = currentEnv.baseUrl;
    console.log(`🔧 Testing environment: ${baseUrl}`);

    // --- launch browsers side-by-side ---
    const browserA = await chromium.launch({
      headless: false,
      args: [`--window-position=0,0`, `--window-size=${HALF_WIDTH},${MAIN_HEIGHT}`],
    });
    const contextA = await browserA.newContext();
    const pageA = await contextA.newPage();

    const browserB = await chromium.launch({
      headless: false,
      args: [`--window-position=${HALF_WIDTH},0`, `--window-size=${HALF_WIDTH},${MAIN_HEIGHT}`],
    });
    const contextB = await browserB.newContext();
    const pageB = await contextB.newPage();

    // --- login both browsers ---
    const loginA = await login(pageA, EMAIL, OLD_PASSWORD);
    const loginB = await login(pageB, EMAIL, OLD_PASSWORD);

    if (!loginA || !loginB) {
      console.error('⚠️ Cannot continue test because login failed');
      await browserA.close();
      await browserB.close();
      return;
    }
    console.log('✅ Both browsers logged in');

    // --- token before change ---
    const oldTokenA = await getAccessToken(pageA);
    console.log('🔑 Browser A token before change:', oldTokenA);

    // --- Browser A: go to profile and open password form (CLICK UPDATE) ---
    await pageA.goto(`${baseUrl}mypage/profile`, { waitUntil: 'networkidle' });

    // Click "Update" (opens the password change form/section)
    await pageA.click('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/button');
    // wait for form inputs to appear
    await pageA.waitForSelector('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form', { state: 'visible', timeout: 10000 });

    // fill old/new passwords
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[1]/div/input',
      OLD_PASSWORD
    );
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[2]/div/input',
      NEW_PASSWORD
    );
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[3]/div/input',
      NEW_PASSWORD
    );
    await pageA.click('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[5]/button[2]');

    console.log('🔄 Browser A changed the password (clicked Update -> Save)');

    const newTokenA = await getAccessToken(pageA);
    console.log('🔑 Browser A token after change:', newTokenA);

    // --- poll Browser B for logout ---
    let loggedOut = false;
    for (let i = 0; i < 10; i++) { 
      await pageB.reload({ waitUntil: 'networkidle' });
      if (!(await isNotificationVisible(pageB))) {
        loggedOut = true;
        break;
      }
      console.log(`🔄 Browser B still logged in… retry ${i + 1}`);
      await pageB.waitForTimeout(1500);
        // --- token after logout ---
      const newTokenB = await getAccessToken(pageB);
      console.log('🔑 Browser B new token:', newTokenB);
    }

    expect(loggedOut).toBeTruthy();
    console.log('✅ Browser B logged out');

    // --- token after logout ---
    const newTokenB = await getAccessToken(pageB);
    console.log('🔑 Browser B token after logout:', newTokenB);
    expect(newTokenB).toBeNull();

    // --- API check with old token (protected endpoint should reject) ---
    const apiRequest = await pwRequest.newContext({
      baseURL: baseUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${oldTokenB}` },
    });

    // replace with your actual protected endpoint if different
    const protectedResponse = await apiRequest.get('/api/user-profile');
    expect([401, 403]).toContain(protectedResponse.status());
    console.log('✅ Old token rejected by API (status:', protectedResponse.status(), ')');

    await apiRequest.dispose();

    // --- revert password back to original (click Update first, then Save) ---
    // Note: we log in again with NEW_PASSWORD to perform the revert because Browser A's session still has the ability to change
    // If Browser A still has session, proceed; otherwise you'd need an API revert flow.
    await pageA.goto(`${baseUrl}mypage/profile`, { waitUntil: 'networkidle' });

    await pageA.click('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/button');
    await pageA.waitForSelector('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form', { state: 'visible', timeout: 10000 });

    // fill fields to revert (note the flow: current password is NEW_PASSWORD now)
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[1]/div/input',
      NEW_PASSWORD
    );
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[2]/div/input',
      OLD_PASSWORD
    );
    await pageA.fill(
      '//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[3]/div/input',
      OLD_PASSWORD
    );

    await Promise.all([
      pageA.waitForResponse((res) => res.url().includes('/change-password') || res.url().includes('/api/change-password'), { timeout: 15000 }),
      pageA.click('//*[@id="__layout"]/div/div[1]/div[2]/main/div[1]/div[1]/div[2]/div[2]/form/div[5]/button[2]'),
    ]);
    console.log('♻️ Password reverted to original (clicked Update -> Save)');

    await browserA.close();
    await browserB.close();
  });
});

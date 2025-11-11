import { expect } from '@playwright/test';
import { currentEnv } from '../configs/envConfig.js';

export async function login(page, email, password) {
    console.log('🔐 Attempting to log in...');

    await page.goto(currentEnv.baseUrl, { waitUntil: 'networkidle' });

    const myAccountIcon = page.locator('a.up_links.icon_myaccount');
    await expect(myAccountIcon).toBeVisible({ timeout: 20000 });
    await myAccountIcon.click();

    const signInButton = page.locator('button', { hasText: 'Sign in to Account' });
    await expect(signInButton).toBeVisible({ timeout: 10000 });
    await signInButton.click();

    const loginModal = page.locator('.g-modal.g-modal--enter');
    await expect(loginModal).toBeVisible({ timeout: 15000 });

    const loginForm = page.locator('form.login_form');
    const emailInput = loginForm.locator('label:has-text("Email Address") >> xpath=following-sibling::input');
    const passwordInput = loginForm.locator('label:has-text("Password") >> xpath=following-sibling::input');

    await emailInput.fill(email);
    await passwordInput.fill(password);

    // Submit
    const signInModalButton = loginForm.locator('button:has-text("Sign In")');
    await signInModalButton.click();

    // Wait for either error or success
    const errorMsg = page.locator('//*[@id="#modal"]/div/div/div[2]/div/form/p');

    try {
        // Wait up to 5s for the error message
        await errorMsg.waitFor({ state: 'visible', timeout: 5000 });
        const text = await errorMsg.textContent();
        console.log('❌ Login error detected:', text.trim());
        return false; // login failed
    } catch (err) {
        // Error message did not appear, continue to check notification icon
    }

    // Wait for notification icon to appear (login success)
    const notificationIcon = page.locator('a.up_links.icon_notification');
    await notificationIcon.waitFor({ state: 'visible', timeout: 15000 });
    console.log('✅ Logged in successfully (notification icon displayed)');
    return true;
}

// utils/helpers.js
export async function isLoggedOut(page) {
  // Check if the notification icon is NOT visible
  const notificationVisible = await page.locator('a.icon_notification.active').isVisible().catch(() => false);
  // If the notification icon is not visible, consider the user logged out
  return !notificationVisible;
}

export async function getAccessToken(page) {
  // Check for token in localStorage
  const token = await page.evaluate(() => localStorage.getItem('access_token')).catch(() => null);
  if (token) return token;

  // Check cookies
  const cookies = await page.context().cookies();
  const authCookie = cookies.find(c => c.name === 'auth_client__token.local');
  if (authCookie) {
    console.log('🔑 Token found in cookie:', authCookie.value);
    return authCookie.value;
  }

  console.log('⚠️ Token not found');
  return null;
}

export async function isNotificationVisible(page) {
  try {
    return await page.locator('a.up_links.icon_notification.active').isVisible();
  } catch {
    return false;
  }
}


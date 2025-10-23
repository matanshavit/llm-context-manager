import { test, expect } from './fixtures/extension';

test('popup opens and shows content', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  await expect(page.locator('h1')).toContainText('My Extension');
  await expect(page.locator('button')).toBeVisible();
});

test('dropdown menu works', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);

  // Click dropdown button
  await page.getByText('Options').click();

  // Verify menu items appear
  await expect(page.getByText('Edit')).toBeVisible();
  await expect(page.getByText('Delete')).toBeVisible();
});

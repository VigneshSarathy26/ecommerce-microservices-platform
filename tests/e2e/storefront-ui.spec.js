// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('Amazon-style Storefront UI', () => {
  test('Customer can sign in, search products, add to cart, and view Order Summary', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Account & Lists/i }).click();
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Password').fill('Test@12345');
    await page.getByRole('button', { name: 'Login' }).click();

    await page.getByPlaceholder('Search products').fill('Laptop');
    await page.getByRole('button', { name: 'Search' }).click();

    await expect(page.getByText(/ProBook 15 Laptop/i)).toBeVisible();
    await page.getByRole('button', { name: 'Add to Cart' }).first().click();

    await page.getByRole('button', { name: /Open Cart/i }).click();
    await page.getByRole('button', { name: 'Checkout' }).click();

    await expect(page.getByText('Order Summary')).toBeVisible();
  });
});

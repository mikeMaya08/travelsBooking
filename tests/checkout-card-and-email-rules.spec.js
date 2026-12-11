import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Checkout card and email rules', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip();
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
  });

  test('any card number ending in 0002 is declined, not only the demo card', async () => {
    // Different number than the documented demo card; the gateway only looks at the last 4 digits.
    await planner.fillCardDetails({ number: '5555 5555 5555 0002' });
    await planner.pay();

    await expect(planner.payError).toHaveText('Your card was declined. Please try another card.');
    await expect(planner.confirmation).toHaveCount(0);
  });

  test('non-digit characters typed in the card number are dropped', async () => {
    await planner.cardNumberInput.fill('4242-4242-4242-4242');
    await expect(planner.cardNumberInput).toHaveValue('4242 4242 4242 4242');

    await planner.cardNumberInput.fill('card 4242 abc 4242 4242 4242');
    await expect(planner.cardNumberInput).toHaveValue('4242 4242 4242 4242');

    // The cleaned number is accepted.
    await planner.expiryInput.fill('1230');
    await planner.cvcInput.fill('123');
    await planner.pay();
    await expect(planner.confirmation).toContainText('card ending 4242');
  });

  test('the expiry is formatted as it is typed and a partial value is rejected', async () => {
    await planner.expiryInput.fill('1');
    await expect(planner.expiryInput).toHaveValue('1');
    await planner.expiryInput.fill('123');
    await expect(planner.expiryInput).toHaveValue('12/3');
    await planner.expiryInput.fill('12/30');
    await expect(planner.expiryInput).toHaveValue('12/30');
    await planner.expiryInput.fill('1230999');
    await expect(planner.expiryInput).toHaveValue('12/30');

    // A partial expiry is not accepted; completing it is.
    await planner.fillCardDetails({ expiry: '123' });
    await planner.pay();
    await expect(planner.expiryFormatError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    await planner.expiryInput.fill('12/30');
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed!');
  });

  test('month 00 is rejected as an invalid expiry', async () => {
    await planner.fillCardDetails({ expiry: '0030' });
    await planner.pay();
    await expect(planner.expiryFormatError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    await planner.expiryInput.fill('1230');
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed!');
  });

  test('a card expiring this month is accepted while one that expired last month is rejected', async () => {
    // Computed from today's date so the test does not age.
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const thisMonth = `${pad(now.getMonth() + 1)}${pad(now.getFullYear() % 100)}`;
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = `${pad(lastMonthDate.getMonth() + 1)}${pad(lastMonthDate.getFullYear() % 100)}`;

    await planner.fillCardDetails({ expiry: lastMonth });
    await planner.pay();
    await expect(planner.expiredCardError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    await planner.expiryInput.fill(thisMonth);
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed!');
  });

  test('the shortest well-formed email (a@b.c) is accepted and shown in the confirmation', async () => {
    await planner.emailInput.fill('a@b.c');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('We sent the summary to a@b.c');
  });
});

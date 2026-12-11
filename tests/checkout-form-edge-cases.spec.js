import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Checkout form edge cases', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ travelers: 1 });
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
  });

  test('an email without "@" is rejected until it is corrected', async () => {
    await planner.fillTravelerDetails('Ana Torres', 'ana.example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.emailError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    await planner.emailInput.fill('ana@example.com');
    await planner.pay();
    await expect(planner.confirmation).toContainText('bookings for $155');
  });

  test('a name made only of spaces is rejected', async () => {
    await planner.fillTravelerDetails('   ', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.nameError).toBeVisible();
    await expect(planner.emailError).toHaveCount(0);
    await expect(planner.confirmation).toHaveCount(0);

    await planner.fullNameInput.fill('Ana Torres');
    await planner.pay();
    await expect(planner.confirmation).toContainText('bookings for $155');
  });

  test('a 2-digit CVC is rejected and a 4-digit CVC is accepted', async () => {
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails({ cvc: '12' });
    await planner.pay();
    await expect(planner.cvcError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    await planner.cvcInput.fill('1234');
    await planner.pay();
    await expect(planner.confirmation).toContainText('bookings for $155');
  });

  test('going back after a declined card keeps the trip and clears the payment error', async () => {
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails({ number: '4000 0000 0000 0002' });
    await planner.pay();
    await expect(planner.payError).toHaveText('Your card was declined. Please try another card.');

    await planner.backToTripButton.click();
    await expect(planner.itineraryItem('Boutique Roma Norte')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$155');

    await planner.goToCheckout();
    await expect(planner.payError).toHaveCount(0);
    await expect(planner.payButton).toHaveText('Pay $155');
  });

  test('the checkout form starts empty again after going back to the trip', async () => {
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await expect(planner.fullNameInput).toHaveValue('Ana Torres');

    await planner.backToTripButton.click();
    await planner.goToCheckout();

    await expect(planner.fullNameInput).toHaveValue('');
    await expect(planner.emailInput).toHaveValue('');
    await expect(planner.cardNumberInput).toHaveValue('');
  });
});

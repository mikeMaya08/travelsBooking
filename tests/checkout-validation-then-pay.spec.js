import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Checkout validation before paying', () => {
  test('blank and invalid traveler details are rejected, then the user corrects them and books the trip', async ({ page }) => {
    const planner = new TripPlannerPage(page);
    const traveler = { name: 'Ana Torres', email: 'ana@example.com' };

    await planner.open();
    await planner.startTrip({ travelers: 1 });

    // Build a small trip: hotel (flat) + tour (per person), 1 traveler.
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    // 210 + 50
    await expect(planner.tripTotal).toHaveText('$260');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $260');

    // Attempt 1: nothing filled in -> both traveler fields are rejected, no booking is made.
    await planner.pay();
    await expect(planner.nameError).toBeVisible();
    await expect(planner.emailError).toBeVisible();
    await expect(planner.confirmation).toBeHidden();

    // Attempt 2: valid name but malformed email -> only the email error remains.
    await planner.fillTravelerDetails(traveler.name, 'ana-at-example');
    await planner.pay();
    await expect(planner.nameError).toBeHidden();
    await expect(planner.emailError).toBeVisible();
    await expect(planner.confirmation).toBeHidden();

    // The amount to pay is unchanged by failed attempts.
    await expect(planner.payButton).toHaveText('Pay $260');

    // Attempt 3: correct the email, add card details and pay.
    await planner.fillTravelerDetails(traveler.name, traveler.email);
    await planner.fillCardDetails();
    await planner.pay();

    // Booking is confirmed with the corrected details and the original total.
    await expect(planner.confirmation).toContainText('Trip confirmed! 2 bookings for $260');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);
    await expect(planner.confirmation).toContainText(`We sent the summary to ${traveler.email}`);
    await expect(planner.nameError).toBeHidden();
    await expect(planner.emailError).toBeHidden();
  });
});

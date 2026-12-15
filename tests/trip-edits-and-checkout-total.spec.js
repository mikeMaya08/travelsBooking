import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

const traveler = { name: 'Ana Torres', email: 'ana@example.com' };

test.describe('Trip edits and checkout total', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    // Dec 10 - Dec 12: a 3-day trip for one traveler.
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12', travelers: 1 });
  });

  test('a trip with items on different days is booked as one confirmation with the combined total', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);

    // 210 + 50, regardless of the day each item is scheduled on.
    await expect(planner.tripTotal).toHaveText('$260');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $260');
    await planner.fillTravelerDetails(traveler.name, traveler.email);
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('Trip confirmed! 2 bookings for $260');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);
  });

  test('removing the only item of a later day removes that day block and keeps the rest of the trip', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');

    await planner.removeItem('Teotihuacan Sunrise Tour');

    // Day 2 had only that item, so its block disappears; Day 1 and the total are untouched.
    await expect(planner.dayGroup(2)).toHaveCount(0);
    await expect(planner.dayGroup(1)).toContainText('Hotel Casa Reforma');
    await expect(planner.tripTotal).toHaveText('$210');

    // The removed tour is available again in its category.
    await planner.selectCategory('Tours');
    await expect(planner.addButton('Teotihuacan Sunrise Tour')).toBeEnabled();
  });

  test('removing an item after going back from checkout updates the amount to pay', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $260');

    // Go back, drop the tour and return to checkout.
    await planner.backToTripButton.click();
    await planner.removeItem('Teotihuacan Sunrise Tour');
    await expect(planner.tripTotal).toHaveText('$210');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $210');
    await planner.fillTravelerDetails(traveler.name, traveler.email);
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('Trip confirmed! 1 bookings for $210');
  });
});

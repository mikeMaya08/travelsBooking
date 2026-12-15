import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

// INTENTIONALLY BROKEN TEST (repair-loop demo).
// Several expected values do not match what the app really shows. They depend on
// runtime data, so each failure only becomes visible after the previous one is fixed.
test.describe('Intentional failure for 3-round repair demo', () => {
  test('hotel + flight trip: totals, payment and booking confirmation', async ({ page }) => {
    const planner = new TripPlannerPage(page);
    const traveler = { name: 'Ana Torres', email: 'ana@example.com' };

    await planner.open();
    await planner.startTrip({ travelers: 1 });

    // Empty trip before adding anything.
    await expect(planner.tripTotal).toHaveText('$0');

    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Flights', 'Flight MTY → MEX');
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toBeVisible();
    await expect(planner.itineraryItem('Flight MTY → MEX')).toBeVisible();

    // Total of the two selected items.
    await expect(planner.tripTotal).toHaveText('$355');

    await planner.goToCheckout();
    await planner.fillTravelerDetails(traveler.name, traveler.email);
    await planner.fillCardDetails();
    await planner.pay();

    // Confirmation summary and booking code.
    await expect(planner.confirmation).toContainText('Trip confirmed! 2 bookings for $355');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);
  });
});

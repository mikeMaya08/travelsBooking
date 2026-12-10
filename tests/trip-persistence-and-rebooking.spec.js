import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Trip persistence and rebooking', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ travelers: 1 });
  });

  test('a planned trip survives a page reload', async ({ page }) => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await expect(planner.tripTotal).toHaveText('$260');

    // The app stores the trip in the browser (localStorage), so it is still there after reloading.
    await page.reload();

    await expect(planner.itineraryItem('Hotel Casa Reforma')).toBeVisible();
    await expect(planner.itineraryItem('Teotihuacan Sunrise Tour')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$260');
  });

  test('going back from checkout keeps the trip, and after paying the user can plan another trip', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $210');

    // Back to the plan: nothing is lost.
    await planner.backToTripButton.click();
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$210');

    // Check out again and pay.
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed!');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);

    // Start over: the trip is empty and the booked hotel can be added to a new trip.
    await planner.planAnotherTripButton.click();
    await expect(planner.emptyTripMessage).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$0');
    await planner.selectCategory('Hotels');
    await expect(planner.addButton('Hotel Casa Reforma')).toBeEnabled();
  });
});

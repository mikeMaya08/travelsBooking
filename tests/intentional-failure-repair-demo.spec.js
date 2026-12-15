import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

// INTENTIONALLY BROKEN TEST (repair-loop demo).
// The flow is valid: search a hotel in Mexico City, add it to the trip and go to checkout.
// It contains three independent defects that surface one after another, so each
// test-repair attempt should unblock the next failure:
//   1. Wrong category tab name        -> fails at selectCategory
//   2. Wrong expected card title      -> fails at the cardTitles assertion
//   3. Wrong checkout button name     -> fails when going to checkout
test.describe('Intentional failure for repair demo', () => {
  test('Mexico City · Hotels: find "reforma", add it and go to checkout', async ({ page }) => {
    const planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ destination: 'Mexico City' });

    // Defect 1: the real tab is "Hotels", there is no "Lodging" tab.
    await planner.selectCategory('Lodging');
    await planner.search('reforma');

    // Defect 2: the real card title is "Hotel Casa Reforma".
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma Deluxe']);

    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toBeVisible();

    // Defect 3: the real button is "Confirm trip" (planner.confirmTripButton).
    await page.getByRole('button', { name: 'Checkout now' }).click();
    await expect(planner.fullNameInput).toBeVisible();
  });
});

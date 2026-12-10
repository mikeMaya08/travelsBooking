import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Itinerary management', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    // Dec 10 - Dec 12: a 3-day trip.
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12', travelers: 1 });
  });

  test('items can be moved between days and the itinerary regroups without changing the total', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');

    // New items land on Day 1.
    await expect(planner.dayGroup(1)).toContainText('Hotel Casa Reforma');
    await expect(planner.dayGroup(1)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(2)).toHaveCount(0);
    await expect(planner.tripTotal).toHaveText('$260');

    // Move the tour to Day 2.
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).not.toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).toContainText('Hotel Casa Reforma');

    // Move the hotel to Day 3: Day 1 becomes empty and disappears.
    await planner.moveToDay('Hotel Casa Reforma', 3);
    await expect(planner.dayGroup(3)).toContainText('Hotel Casa Reforma');
    await expect(planner.dayGroup(1)).toHaveCount(0);

    await expect(planner.tripTotal).toHaveText('$260');
  });

  test('removing items updates the total, frees the catalog button and empties the trip', async () => {
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Xochimilco Boat Ride');
    // 210 + 36
    await expect(planner.tripTotal).toHaveText('$246');
    await expect(planner.addedButton('Xochimilco Boat Ride')).toBeVisible();

    await planner.removeItem('Hotel Casa Reforma');
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toHaveCount(0);
    await expect(planner.tripTotal).toHaveText('$36');

    // The removed hotel can be added again from its category.
    await planner.selectCategory('Hotels');
    await expect(planner.addButton('Hotel Casa Reforma')).toBeEnabled();

    // Removing the last item leaves an empty trip that cannot be confirmed.
    await planner.removeItem('Xochimilco Boat Ride');
    await expect(planner.emptyTripMessage).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$0');
    await expect(planner.confirmTripButton).toBeDisabled();
  });
});

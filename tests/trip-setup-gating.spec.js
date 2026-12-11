import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Trip setup gating', () => {
  test('the catalog stays locked until destination, dates and travelers are set and Search is clicked', async ({ page }) => {
    const planner = new TripPlannerPage(page);

    await planner.open();

    // Locked state: hint and placeholder are shown, every category tab and the checkout are disabled.
    await expect(planner.setupHint).toBeVisible();
    await expect(planner.lockedCatalogMessage).toBeVisible();
    await expect(planner.categoryTabs).toHaveCount(7);
    for (const tab of await planner.categoryTabs.all()) {
      await expect(tab).toBeDisabled();
    }
    await expect(planner.confirmTripButton).toBeDisabled();

    // Search only becomes available once every field is filled in.
    await expect(planner.tripSearchButton).toBeDisabled();
    await planner.setDestination('Mexico City');
    await expect(planner.tripSearchButton).toBeDisabled();
    await planner.setDates('2026-12-10', '2026-12-12');
    await expect(planner.tripSearchButton).toBeDisabled();
    await planner.setTravelers(1);
    await expect(planner.tripSearchButton).toBeEnabled();

    // Clicking Search unlocks the planner and shows the Mexico City hotels.
    await planner.submitTripSetup();
    await expect(planner.setupHint).toBeHidden();
    await expect(planner.lockedCatalogMessage).toBeHidden();
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);
    await expect(planner.itinerary).toContainText('Mexico City · 3 days · 1 traveler');
    for (const tab of await planner.categoryTabs.all()) {
      await expect(tab).toBeEnabled();
    }
  });

  test('a departure date before the arrival date keeps Search disabled until the range is corrected', async ({ page }) => {
    const planner = new TripPlannerPage(page);

    await planner.open();
    await planner.setDestination('Cancun');
    await planner.setTravelers(2);

    // Invalid range: departure (Dec 10) is before arrival (Dec 12).
    await planner.setDates('2026-12-12', '2026-12-10');
    await expect(planner.tripSearchButton).toBeDisabled();
    await expect(planner.setupHint).toBeVisible();

    // Corrected range enables Search and unlocks the Cancun catalog.
    await planner.setDates('2026-12-10', '2026-12-12');
    await expect(planner.tripSearchButton).toBeEnabled();
    await planner.submitTripSetup();
    await expect(planner.setupHint).toBeHidden();
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);
    await expect(planner.itinerary).toContainText('Cancun · 3 days · 2 travelers');
  });

  test('a 10-day trip offers ten days in the itinerary and an item can be scheduled on the last one', async ({ page }) => {
    const planner = new TripPlannerPage(page);

    await planner.open();
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-19', travelers: 1 });
    await expect(planner.itinerary).toContainText('Mexico City · 10 days · 1 traveler');

    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayOptions('Teotihuacan Sunrise Tour')).toHaveCount(10);

    // Move the tour to the last day of the trip; Day 1 is no longer rendered.
    await planner.moveToDay('Teotihuacan Sunrise Tour', 10);
    await expect(planner.dayGroup(10)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).toHaveCount(0);

    // Moving between days does not change the price.
    await expect(planner.tripTotal).toHaveText('$50');
  });
});

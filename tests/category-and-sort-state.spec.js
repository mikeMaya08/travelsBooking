import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Category tab and sort state', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip();
  });

  test('the selected category tab is marked and follows the selection', async () => {
    const hotels = planner.categoryTabs.filter({ hasText: 'Hotels' });
    const flights = planner.categoryTabs.filter({ hasText: 'Flights' });

    // Hotels is the default category.
    await expect(hotels).toHaveAttribute('aria-selected', 'true');
    await expect(flights).toHaveAttribute('aria-selected', 'false');

    await planner.selectCategory('Flights');
    await expect(flights).toHaveAttribute('aria-selected', 'true');
    await expect(hotels).toHaveAttribute('aria-selected', 'false');
  });

  test('the sort order is kept when the destination changes', async () => {
    await planner.selectCategory('Tours');
    await planner.sortBy('Price: high to low');
    await expect(planner.cardTitles).toHaveText(['Teotihuacan Sunrise Tour', 'Xochimilco Boat Ride']);

    await planner.setDestination('Cancun');
    await planner.submitTripSetup();

    // Cancun tours by relevance would be Snorkeling first; price high to low puts Chichen Itza first.
    await expect(planner.sortSelect).toHaveValue('price-desc');
    await expect(planner.cardTitles).toHaveText(['Chichen Itza + Cenote', 'Snorkeling at Isla Mujeres']);
  });

  test('the selected category is kept when the destination changes', async () => {
    await planner.selectCategory('Dining');
    await planner.setDestination('Cancun');
    await planner.submitTripSetup();

    await expect(planner.categoryTabs.filter({ hasText: 'Dining' })).toHaveAttribute('aria-selected', 'true');
    await expect(planner.cardTitles).toHaveText(['Beachfront Dinner']);
  });
});

import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Setup draft and state reset', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
  });

  test('changed dates and travelers are not applied until Search is clicked', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12', travelers: 1 });
    await planner.selectCategory('Dining');
    await expect(planner.itinerary).toContainText('3 days · 1 traveler');
    await expect(planner.itemCard('Dinner at Pujol')).not.toContainText('total');

    // Edit the form without searching: the applied setup stays as it was.
    await planner.setDates('2026-12-10', '2026-12-15');
    await planner.setTravelers(5);
    await expect(planner.itinerary).toContainText('3 days · 1 traveler');
    await expect(planner.itemCard('Dinner at Pujol')).not.toContainText('total');

    // Searching applies both changes (10 to 15 December is 6 days; 120 x 5 = 600).
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('6 days · 5 travelers');
    await expect(planner.itemCard('Dinner at Pujol')).toContainText('$600 total');
  });

  test('Search is disabled when the travelers field is emptied and enabled again when refilled', async () => {
    await planner.setDestination('Mexico City');
    await planner.setDates('2026-12-10', '2026-12-12');
    await planner.setTravelers(2);
    await expect(planner.tripSearchButton).toBeEnabled();

    await planner.travelersInput.fill('');
    await expect(planner.travelersInput).toHaveValue('');
    await expect(planner.tripSearchButton).toBeDisabled();

    await planner.setTravelers(3);
    await expect(planner.tripSearchButton).toBeEnabled();
  });

  test('a reload keeps the trip but resets category, sort and search term', async () => {
    await planner.startTrip();
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.selectCategory('Dining');
    await planner.sortBy('Price: high to low');
    await planner.search('tacos');
    await expect(planner.cardTitles).toHaveText(['Tacos at El Califa']);

    await planner.page.reload();

    // The trip survives; the catalog filters do not.
    await expect(planner.itineraryItem('Boutique Roma Norte')).toBeVisible();
    await expect(planner.searchInput).toHaveValue('');
    await expect(planner.sortSelect).toHaveValue('relevance');
    await expect(planner.categoryTabs.filter({ hasText: 'Hotels' })).toHaveAttribute('aria-selected', 'true');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);
  });

  test('going back from checkout keeps the day each item was scheduled on', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12' });
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $50');
    await planner.backToTripButton.click();

    await expect(planner.dayHeadings).toHaveText(['Day 2']);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.tripTotal).toHaveText('$50');
  });
});

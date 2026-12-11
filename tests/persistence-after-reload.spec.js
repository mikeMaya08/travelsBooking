import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

// The app saves the trip setup (draft + applied) and the trip in localStorage.
// Checkout step and card data are never saved.
test.describe('State after reloading the page', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
  });

  test('reload keeps the trip setup and the catalog unlocked', async ({ page }) => {
    await planner.startTrip({ destination: 'Cancun', arrival: '2026-12-10', departure: '2026-12-13', travelers: 3 });
    await expect(planner.itinerary).toContainText('Cancun · 4 days · 3 travelers');

    await page.reload();

    // Setup form values are restored and the catalog stays usable without searching again.
    await expect(planner.destinationSelect).toHaveValue('cun');
    await expect(planner.arrivalInput).toHaveValue('2026-12-10');
    await expect(planner.departureInput).toHaveValue('2026-12-13');
    await expect(planner.travelersInput).toHaveValue('3');
    await expect(planner.setupHint).toBeHidden();
    await expect(planner.itinerary).toContainText('Cancun · 4 days · 3 travelers');
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);
  });

  test('reload keeps the day each item was scheduled on', async ({ page }) => {
    await planner.startTrip();
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');

    await page.reload();

    await expect(planner.dayHeadings).toHaveText(['Day 2']);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.tripTotal).toHaveText('$50');
  });

  test('reload during checkout returns to the trip and discards card data', async ({ page }) => {
    await planner.startTrip();
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();

    await page.reload();

    // The checkout step is not persisted: the trip is shown again, intact.
    await expect(planner.confirmTripButton).toBeVisible();
    await expect(planner.fullNameInput).toHaveCount(0);
    await expect(planner.itineraryItem('Boutique Roma Norte')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$155');

    // Opening checkout again shows an empty form.
    await planner.goToCheckout();
    await expect(planner.fullNameInput).toHaveValue('');
    await expect(planner.emailInput).toHaveValue('');
    await expect(planner.cardNumberInput).toHaveValue('');
    await expect(planner.cvcInput).toHaveValue('');
  });

  test('a destination chosen but not searched is restored as a draft only', async ({ page }) => {
    await planner.startTrip();
    await planner.setDestination('Cancun'); // changed in the form, Search not clicked

    await page.reload();

    await expect(planner.destinationSelect).toHaveValue('cun');
    // The applied trip is still Mexico City, so the catalog and header are unchanged.
    await expect(planner.itinerary).toContainText('Mexico City');
    await expect(planner.itinerary).not.toContainText('Cancun');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);
  });

  test('after booking, a reload shows an empty trip and no confirmation', async ({ page }) => {
    await planner.startTrip();
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed!');

    await page.reload();

    // The booked trip was cleared and saved as empty; the confirmation is not restored.
    await expect(planner.confirmation).toHaveCount(0);
    await expect(planner.emptyTripMessage).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$0');
    await expect(planner.itinerary).toContainText('Mexico City');
  });
});

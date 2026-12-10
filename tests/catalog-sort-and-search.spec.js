import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Catalog sorting and searching', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ travelers: 1 });
  });

  test('sorting hotels by price reorders the catalog and the cheapest hotel can be added', async () => {
    // Mexico City hotels: Boutique Roma Norte $155, Hotel Casa Reforma $210.
    await planner.sortBy('Price: low to high');
    await expect(planner.cardTitles).toHaveText(['Boutique Roma Norte', 'Hotel Casa Reforma']);

    await planner.sortBy('Price: high to low');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);

    // Back to the cheapest first and pick it.
    await planner.sortBy('Price: low to high');
    await planner.addItem('Hotels', 'Boutique Roma Norte');

    await expect(planner.itineraryItem('Boutique Roma Norte')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$155');
  });

  test('top rated sorting surfaces the best ticket, which is booked end to end', async () => {
    await planner.selectCategory('Tickets');
    // Relevance order: Frida Kahlo Museum (4.6) before Match at Estadio Azteca (4.8).
    await expect(planner.cardTitles).toHaveText(['Frida Kahlo Museum', 'Match at Estadio Azteca']);

    await planner.sortBy('Top rated');
    await expect(planner.cardTitles).toHaveText(['Match at Estadio Azteca', 'Frida Kahlo Museum']);

    await planner.addItem('Tickets', 'Match at Estadio Azteca');
    await expect(planner.tripTotal).toHaveText('$95');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $95');
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('Trip confirmed!');
    await expect(planner.confirmation).toContainText('$95');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);
  });

  test('searching by partial, case-insensitive name narrows a category and clearing restores it', async () => {
    await planner.selectCategory('Dining');
    await expect(planner.cardTitles).toHaveCount(2);

    await planner.search('TACOS');
    await expect(planner.cardTitles).toHaveText(['Tacos at El Califa']);
    await expect(planner.itemCard('Dinner at Pujol')).toHaveCount(0);

    await planner.addItem('Dining', 'Tacos at El Califa');
    await expect(planner.tripTotal).toHaveText('$14');

    await planner.clearSearch();
    await expect(planner.cardTitles).toHaveCount(2);
    // The added item stays added while the other one is still available.
    await expect(planner.addedButton('Tacos at El Califa')).toBeVisible();
    await expect(planner.addButton('Dinner at Pujol')).toBeEnabled();
  });
});

import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Catalog pricing and sorting', () => {
  test('a five-category trip for 3 travelers prices per-person and flat items correctly and is booked', async ({ page }) => {
    const planner = new TripPlannerPage(page);
    const traveler = { name: 'Ana Torres', email: 'ana@example.com' };

    await planner.open();
    await planner.startTrip({ travelers: 3 });

    // Per-person items (flight, dinner) are multiplied by travelers; hotel, car and transfer are flat.
    await planner.addItem('Flights', 'Flight MTY → MEX');
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.addItem('Cars', 'Compact car rental, 3 days');
    await planner.addItem('Transfers', 'Private airport driver');
    await planner.addItem('Dining', 'Dinner at Pujol');

    await expect(planner.itineraryItem('Flight MTY → MEX')).toContainText('$435');
    await expect(planner.itineraryItem('Boutique Roma Norte')).toContainText('$155');
    await expect(planner.itineraryItem('Compact car rental, 3 days')).toContainText('$85');
    await expect(planner.itineraryItem('Private airport driver')).toContainText('$33');
    await expect(planner.itineraryItem('Dinner at Pujol')).toContainText('$360');

    // 435 + 155 + 85 + 33 + 360
    await expect(planner.tripTotal).toHaveText('$1,068');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $1,068');
    await planner.fillTravelerDetails(traveler.name, traveler.email);
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('Trip confirmed! 5 bookings for $1,068');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]+$/);
  });

  test('the selected sort order stays active when switching categories', async ({ page }) => {
    const planner = new TripPlannerPage(page);

    await planner.open();
    await planner.startTrip({ travelers: 1 });

    // Hotels sorted by price, lowest first.
    await planner.sortBy('Price: low to high');
    await expect(planner.cardTitles).toHaveText(['Boutique Roma Norte', 'Hotel Casa Reforma']);

    // Dining keeps the same sort (default relevance order would list Pujol first).
    await planner.selectCategory('Dining');
    await expect(planner.sortSelect).toHaveValue('price-asc');
    await expect(planner.cardTitles).toHaveText(['Tacos at El Califa', 'Dinner at Pujol']);

    // Changing the sort in this category re-orders its results.
    await planner.sortBy('Top rated');
    await expect(planner.cardTitles).toHaveText(['Dinner at Pujol', 'Tacos at El Califa']);
  });

  test('per-person items show the total for all travelers only when there is more than one traveler', async ({ page }) => {
    const planner = new TripPlannerPage(page);

    await planner.open();
    await planner.startTrip({ travelers: 1 });
    await planner.selectCategory('Flights');

    // One traveler: the flight is marked per person but no extra total is shown.
    const flightCard = planner.itemCard('Flight MTY → MEX');
    await expect(flightCard).toContainText('price per person');
    await expect(flightCard).not.toContainText('total');

    // Re-run the search with 3 travelers: the card shows 145 x 3.
    await planner.setTravelers(3);
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('3 travelers');
    await expect(flightCard).toContainText('$435 total');

    // Flat-priced items never show a per-person total.
    await planner.selectCategory('Cars');
    await expect(planner.itemCard('Compact car rental, 3 days')).not.toContainText('total');
  });
});

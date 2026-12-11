import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Cancun catalog and trip', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ destination: 'Cancun', arrival: '2026-12-10', departure: '2026-12-13', travelers: 1 });
  });

  test('Cancun hotels can be sorted by price in both directions', async () => {
    // Hotels is the default category; relevance order follows the catalog.
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);

    await planner.sortBy('Price: low to high');
    await expect(planner.cardTitles).toHaveText(['Downtown Hotel', 'Laguna Azul Resort']);

    await planner.sortBy('Price: high to low');
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);
  });

  test('Cancun tours are ordered by price and by rating', async () => {
    await planner.selectCategory('Tours');
    await expect(planner.cardTitles).toHaveText(['Snorkeling at Isla Mujeres', 'Chichen Itza + Cenote']);

    // Chichen Itza costs more ($72 vs $62) but is rated lower (4.7 vs 4.8).
    await planner.sortBy('Price: high to low');
    await expect(planner.cardTitles).toHaveText(['Chichen Itza + Cenote', 'Snorkeling at Isla Mujeres']);

    await planner.sortBy('Top rated');
    await expect(planner.cardTitles).toHaveText(['Snorkeling at Isla Mujeres', 'Chichen Itza + Cenote']);
  });

  // Categories where Cancun has exactly one option.
  const singleOptionCategories = [
    { category: 'Flights', item: 'Flight MEX → Cancun' },
    { category: 'Cars', item: 'SUV rental, 4 days' },
    { category: 'Tickets', item: 'Xcaret Park' },
    { category: 'Dining', item: 'Beachfront Dinner' },
    { category: 'Transfers', item: 'Airport Taxi → Hotel Zone' },
  ];

  for (const { category, item } of singleOptionCategories) {
    test(`Cancun ${category} lists only "${item}"`, async () => {
      await planner.selectCategory(category);
      await expect(planner.cardTitles).toHaveText([item]);
    });
  }

  test('a 7-category Cancun trip for 2 travelers is priced correctly and booked', async () => {
    // Re-run the search with 2 travelers: per-person items double, the rest stay flat.
    await planner.setTravelers(2);
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('Cancun · 4 days · 2 travelers');

    await planner.addItem('Hotels', 'Laguna Azul Resort');
    await planner.addItem('Flights', 'Flight MEX → Cancun');
    await planner.addItem('Cars', 'SUV rental, 4 days');
    await planner.addItem('Tours', 'Snorkeling at Isla Mujeres');
    await planner.addItem('Tickets', 'Xcaret Park');
    await planner.addItem('Dining', 'Beachfront Dinner');
    await planner.addItem('Transfers', 'Airport Taxi → Hotel Zone');

    await expect(planner.itineraryItem('Laguna Azul Resort')).toContainText('$490');
    await expect(planner.itineraryItem('Flight MEX → Cancun')).toContainText('$330');
    await expect(planner.itineraryItem('SUV rental, 4 days')).toContainText('$145');
    await expect(planner.itineraryItem('Snorkeling at Isla Mujeres')).toContainText('$124');
    await expect(planner.itineraryItem('Xcaret Park')).toContainText('$210');
    await expect(planner.itineraryItem('Beachfront Dinner')).toContainText('$96');
    await expect(planner.itineraryItem('Airport Taxi → Hotel Zone')).toContainText('$26');

    // 490 + 330 + 145 + 124 + 210 + 96 + 26
    await expect(planner.tripTotal).toHaveText('$1,421');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $1,421');
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('Trip confirmed! 7 bookings for $1,421');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]+$/);
  });
});

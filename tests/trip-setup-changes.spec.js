import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Changing trip setup while planning', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
  });

  test('switching destination clears the trip, then a Cancun trip is booked', async () => {
    await planner.startTrip({ destination: 'Mexico City', travelers: 1 });
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await expect(planner.tripTotal).toHaveText('$210');

    // Changing the destination discards items from the previous city.
    await planner.setDestination('Cancun');
    // The deployed app applies setup changes only after clicking "Search".
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('Cancun');
    await expect(planner.emptyTripMessage).toBeVisible();
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toHaveCount(0);
    await expect(planner.tripTotal).toHaveText('$0');

    // The catalog now offers Cancun items only.
    await planner.selectCategory('Hotels');
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);

    await planner.addItem('Hotels', 'Laguna Azul Resort');
    await planner.addItem('Transfers', 'Airport Taxi → Hotel Zone');
    // 490 + 26
    await expect(planner.tripTotal).toHaveText('$516');

    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('2 bookings for $516');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]{6}$/);
  });

  test('changing the traveler count recalculates only per-person items before checkout', async () => {
    await planner.startTrip({ travelers: 1 });
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Flights', 'Flight MTY → MEX');
    // 210 + 145
    await expect(planner.tripTotal).toHaveText('$355');

    await planner.setTravelers(4);
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('4 travelers');
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toContainText('$210');
    await expect(planner.itineraryItem('Flight MTY → MEX')).toContainText('$580');
    // 210 + 145 x 4
    await expect(planner.tripTotal).toHaveText('$790');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $790');
  });

  test('shortening the trip moves items from removed days onto the last remaining day', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12', travelers: 1 });
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');

    await planner.moveToDay('Teotihuacan Sunrise Tour', 3);
    await expect(planner.dayGroup(3)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.itinerary).toContainText('3 days');

    // Departure on the arrival date makes a one-day trip.
    await planner.setDates('2026-12-10', '2026-12-10');
    await planner.submitTripSetup();
    // The app pluralizes ("1 traveler"), so accept "1 day" as well as "1 days".
    await expect(planner.itinerary).toContainText(/\b1 days?\b/);
    await expect(planner.dayGroup(1)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(3)).toHaveCount(0);
    await expect(planner.tripTotal).toHaveText('$50');
  });
});

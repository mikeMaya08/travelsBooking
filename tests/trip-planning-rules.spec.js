import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Trip planning rules', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
  });

  test('the traveler count is kept between 1 and 10', async () => {
    await planner.setDestination('Mexico City');
    await planner.setDates('2026-12-10', '2026-12-12');

    await planner.setTravelers(0);
    await expect(planner.travelersInput).toHaveValue('1');
    await planner.setTravelers(-3);
    await expect(planner.travelersInput).toHaveValue('1');
    await planner.setTravelers(25);
    await expect(planner.travelersInput).toHaveValue('10');

    await expect(planner.tripSearchButton).toBeEnabled();
    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('10 travelers');
  });

  test('10 travelers multiply per-person items only', async () => {
    await planner.startTrip({ travelers: 10 });
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await expect(planner.itemCard('Teotihuacan Sunrise Tour')).toContainText('$500 total');
    await expect(planner.itineraryItem('Teotihuacan Sunrise Tour')).toContainText('$500');

    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    // 50 x 10 + 210
    await expect(planner.tripTotal).toHaveText('$710');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $710');
  });

  test('new items start on Day 1 and share a single day block', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12' });
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.addItem('Tickets', 'Frida Kahlo Museum');

    await expect(planner.dayHeadings).toHaveText(['Day 1']);
    await expect(planner.dayGroup(1)).toContainText('Hotel Casa Reforma');
    await expect(planner.dayGroup(1)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).toContainText('Frida Kahlo Museum');
    await expect(planner.dayGroup(2)).toHaveCount(0);
  });

  test('day blocks are listed in chronological order, skipping empty days', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12' });
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');

    // The hotel goes to the last day and the tour to the middle day; Day 1 is left empty.
    await planner.moveToDay('Boutique Roma Norte', 3);
    await planner.moveToDay('Teotihuacan Sunrise Tour', 2);

    await expect(planner.dayHeadings).toHaveText(['Day 2', 'Day 3']);
    await expect(planner.dayGroup(2)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(3)).toContainText('Boutique Roma Norte');
    // 155 + 50
    await expect(planner.tripTotal).toHaveText('$205');
  });

  test('an item removed and added again starts on Day 1', async () => {
    await planner.startTrip({ arrival: '2026-12-10', departure: '2026-12-12' });
    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await planner.moveToDay('Teotihuacan Sunrise Tour', 3);
    await expect(planner.dayGroup(3)).toContainText('Teotihuacan Sunrise Tour');

    await planner.removeItem('Teotihuacan Sunrise Tour');
    await expect(planner.emptyTripMessage).toBeVisible();

    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(1)).toContainText('Teotihuacan Sunrise Tour');
    await expect(planner.dayGroup(3)).toHaveCount(0);
  });

  test('searching again in the same city keeps the trip and search term; a new city clears both', async () => {
    await planner.startTrip({ travelers: 1 });
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.search('boutique');
    await expect(planner.cardTitles).toHaveText(['Boutique Roma Norte']);

    // Same setup: nothing is lost.
    await planner.submitTripSetup();
    await expect(planner.itineraryItem('Boutique Roma Norte')).toBeVisible();
    await expect(planner.tripTotal).toHaveText('$155');
    await expect(planner.searchInput).toHaveValue('boutique');

    // New city: the trip and the search term are reset.
    await planner.setDestination('Cancun');
    await planner.submitTripSetup();
    await expect(planner.emptyTripMessage).toBeVisible();
    await expect(planner.searchInput).toHaveValue('');
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);
  });

  test('a changed destination is not applied until Search is clicked', async () => {
    await planner.startTrip({ travelers: 1 });

    await planner.setDestination('Cancun');
    await expect(planner.tripSearchButton).toBeEnabled();
    // Still showing the previous setup.
    await expect(planner.itinerary).toContainText('Mexico City');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);

    await planner.submitTripSetup();
    await expect(planner.itinerary).toContainText('Cancun');
    await expect(planner.cardTitles).toHaveText(['Laguna Azul Resort', 'Downtown Hotel']);
  });

  test('two consecutive bookings in different destinations get different codes', async () => {
    await planner.startTrip({ travelers: 1 });
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();
    await expect(planner.confirmation).toContainText('bookings for $210');
    const firstCode = (await planner.bookingCode.textContent()).trim();

    // Plan a second trip, now in Cancun.
    await planner.planAnotherTripButton.click();
    await planner.setDestination('Cancun');
    await planner.submitTripSetup();
    await planner.addItem('Hotels', 'Downtown Hotel');
    await expect(planner.tripTotal).toHaveText('$180');

    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();
    await planner.pay();

    await expect(planner.confirmation).toContainText('bookings for $180');
    await expect(planner.bookingCode).not.toHaveText(firstCode);
  });

  test('the confirmation shows the last 4 digits of any approved card and the email', async () => {
    await planner.startTrip({ travelers: 1 });
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails({ number: '5555 5555 5555 4444' });
    await planner.pay();

    await expect(planner.confirmation).toContainText('Payment approved · card ending 4444');
    await expect(planner.confirmation).toContainText('We sent the summary to ana@example.com');
  });
});

import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Trip rules and keyboard submits', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
  });

  test('an item already in the trip cannot be added twice', async () => {
    await planner.startTrip();
    await planner.addItem('Hotels', 'Hotel Casa Reforma');

    // The card button switches to "Added" and is disabled; the trip holds a single entry.
    await expect(planner.addedButton('Hotel Casa Reforma')).toBeDisabled();
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toHaveCount(1);
    await expect(planner.tripTotal).toHaveText('$210');
  });

  test('flat-priced items do not scale with the number of travelers', async () => {
    await planner.startTrip({ travelers: 10 });
    await planner.addItem('Hotels', 'Hotel Casa Reforma');
    await planner.addItem('Cars', 'Compact car rental, 3 days');
    await planner.addItem('Transfers', 'Private airport driver');

    await expect(planner.itinerary).toContainText('10 travelers');
    await expect(planner.itineraryItem('Hotel Casa Reforma')).toContainText('$210');
    await expect(planner.itineraryItem('Compact car rental, 3 days')).toContainText('$85');
    await expect(planner.itineraryItem('Private airport driver')).toContainText('$33');
    await expect(planner.tripTotal).toHaveText('$328');

    // No per-person total note on a flat-priced card.
    await planner.selectCategory('Hotels');
    await expect(planner.itemCard('Hotel Casa Reforma')).not.toContainText('total');

    await planner.goToCheckout();
    await expect(planner.payButton).toHaveText('Pay $328');
  });

  test('a trip that crosses the new year counts its days and offers each one', async () => {
    await planner.startTrip({ arrival: '2026-12-30', departure: '2027-01-02' });
    await expect(planner.itinerary).toContainText('4 days');

    await planner.addItem('Tours', 'Teotihuacan Sunrise Tour');
    await expect(planner.dayOptions('Teotihuacan Sunrise Tour')).toHaveCount(4);

    await planner.moveToDay('Teotihuacan Sunrise Tour', 4);
    await expect(planner.dayHeadings).toHaveText(['Day 4']);
    await expect(planner.dayGroup(4)).toContainText('Teotihuacan Sunrise Tour');
  });

  test('pressing Enter in the setup form starts planning', async () => {
    await planner.setDestination('Mexico City');
    await planner.setDates('2026-12-10', '2026-12-12');
    await planner.travelersInput.fill('2');
    await expect(planner.tripSearchButton).toBeEnabled();

    await planner.travelersInput.press('Enter');

    await expect(planner.setupHint).toBeHidden();
    await expect(planner.itinerary).toContainText('Mexico City · 3 days · 2 travelers');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma', 'Boutique Roma Norte']);
  });

  test('pressing Enter in the checkout form pays the trip', async () => {
    await planner.startTrip();
    await planner.addItem('Hotels', 'Boutique Roma Norte');
    await planner.goToCheckout();
    await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
    await planner.fillCardDetails();

    await planner.cvcInput.press('Enter');

    await expect(planner.confirmation).toContainText('Trip confirmed!');
    await expect(planner.confirmation).toContainText('bookings for $155');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]+$/);
  });
});

import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

// Each case searches a name fragment (lowercase) in one category and expects exactly one result.
const SEARCHES = [
  { city: 'Mexico City', category: 'Hotels', term: 'reforma', expected: 'Hotel Casa Reforma' },
  { city: 'Mexico City', category: 'Flights', term: 'gdl', expected: 'Flight GDL → MEX' },
  { city: 'Mexico City', category: 'Cars', term: 'compact', expected: 'Compact car rental, 3 days' },
  { city: 'Mexico City', category: 'Tours', term: 'xochimilco', expected: 'Xochimilco Boat Ride' },
  { city: 'Mexico City', category: 'Tickets', term: 'azteca', expected: 'Match at Estadio Azteca' },
  { city: 'Mexico City', category: 'Dining', term: 'pujol', expected: 'Dinner at Pujol' },
  { city: 'Mexico City', category: 'Transfers', term: 'driver', expected: 'Private airport driver' },
  { city: 'Cancun', category: 'Hotels', term: 'laguna', expected: 'Laguna Azul Resort' },
  { city: 'Cancun', category: 'Tickets', term: 'xcaret', expected: 'Xcaret Park' },
  { city: 'Cancun', category: 'Tours', term: 'cenote', expected: 'Chichen Itza + Cenote' },
];

test.describe('Searching the catalog by a name fragment', () => {
  for (const { city, category, term, expected } of SEARCHES) {
    test(`${city} · ${category}: searching "${term}" finds only "${expected}"`, async ({ page }) => {
      const planner = new TripPlannerPage(page);
      await planner.open();
      await planner.startTrip({ destination: city });

      await planner.selectCategory(category);
      await planner.search(term);
      await expect(planner.cardTitles).toHaveText([expected]);

      // The found item can be added to the trip.
      await planner.addItem(category, expected);
      await expect(planner.itineraryItem(expected)).toBeVisible();
    });
  }
});

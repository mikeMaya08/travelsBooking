import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

const TOUR = 'Teotihuacan Sunrise Tour';
const DINNER = 'Dinner at Pujol'; // $120 per person
const usd = (n) => `$${n.toLocaleString('en-US')}`;

test.describe('Trip length', () => {
  const LENGTHS = [
    { arrival: '2026-12-10', departure: '2026-12-11', days: 2 },
    { arrival: '2026-12-10', departure: '2026-12-14', days: 5 },
    { arrival: '2026-12-10', departure: '2026-12-16', days: 7 },
  ];

  for (const { arrival, departure, days } of LENGTHS) {
    test(`a ${days}-day trip offers ${days} days and an item can be scheduled on the last one`, async ({ page }) => {
      const planner = new TripPlannerPage(page);
      await planner.open();
      await planner.startTrip({ arrival, departure });
      await expect(planner.itinerary).toContainText(`${days} days`);

      await planner.addItem('Tours', TOUR);
      await expect(planner.dayOptions(TOUR)).toHaveCount(days);

      // Scheduling on the last day moves the item out of Day 1.
      await planner.moveToDay(TOUR, days);
      await expect(planner.dayGroup(days)).toContainText(TOUR);
      await expect(planner.dayGroup(1)).toHaveCount(0);
    });
  }
});

test.describe('Traveler count and per-person pricing', () => {
  const COUNTS = [1, 2, 5];

  for (const travelers of COUNTS) {
    const label = travelers === 1 ? 'traveler' : 'travelers';
    test(`with ${travelers} ${label} the dinner for ${usd(120 * travelers)} is priced per person`, async ({ page }) => {
      const planner = new TripPlannerPage(page);
      await planner.open();
      await planner.startTrip({ travelers });
      await expect(planner.itinerary).toContainText(`${travelers} ${label}`);

      // The per-person total note only appears when there is more than one traveler.
      await planner.selectCategory('Dining');
      const card = planner.itemCard(DINNER);
      await expect(card).toContainText('price per person');
      if (travelers === 1) {
        await expect(card).not.toContainText('total');
      } else {
        await expect(card).toContainText(`${usd(120 * travelers)} total`);
      }

      await planner.addItem('Dining', DINNER);
      await expect(planner.itineraryItem(DINNER)).toContainText(usd(120 * travelers));
      await expect(planner.tripTotal).toHaveText(usd(120 * travelers));
    });
  }
});

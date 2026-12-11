import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

test.describe('Mexico City listings, sorting and search', () => {
  let planner;

  test.beforeEach(async ({ page }) => {
    planner = new TripPlannerPage(page);
    await planner.open();
    await planner.startTrip({ travelers: 1 });
  });

  test('flights can be sorted from the cheapest to the most expensive', async () => {
    await planner.selectCategory('Flights');
    await expect(planner.cardTitles).toHaveText(['Flight MTY → MEX', 'Flight GDL → MEX']);

    await planner.sortBy('Price: low to high');
    await expect(planner.cardTitles).toHaveText(['Flight GDL → MEX', 'Flight MTY → MEX']);
  });

  test('tours are ordered by price and by rating', async () => {
    await planner.selectCategory('Tours');
    await expect(planner.cardTitles).toHaveText(['Teotihuacan Sunrise Tour', 'Xochimilco Boat Ride']);

    await planner.sortBy('Price: low to high');
    await expect(planner.cardTitles).toHaveText(['Xochimilco Boat Ride', 'Teotihuacan Sunrise Tour']);

    await planner.sortBy('Top rated');
    await expect(planner.cardTitles).toHaveText(['Teotihuacan Sunrise Tour', 'Xochimilco Boat Ride']);
  });

  test('tickets sorted by price high to low put the premium match first', async () => {
    await planner.selectCategory('Tickets');
    await expect(planner.cardTitles).toHaveText(['Frida Kahlo Museum', 'Match at Estadio Azteca']);

    await planner.sortBy('Price: high to low');
    await expect(planner.cardTitles).toHaveText(['Match at Estadio Azteca', 'Frida Kahlo Museum']);
  });

  test('Cars offers a single option in Mexico City', async () => {
    await planner.selectCategory('Cars');
    await expect(planner.cardTitles).toHaveText(['Compact car rental, 3 days']);
  });

  test('Transfers offers a single option in Mexico City', async () => {
    await planner.selectCategory('Transfers');
    await expect(planner.cardTitles).toHaveText(['Private airport driver']);
  });

  test('search matches the item name only, not its description, and ignores case', async () => {
    // "Breakfast" appears only in the hotel description, not in a name.
    await planner.search('breakfast');
    await expect(planner.noResultsMessage).toBeVisible();
    await expect(planner.cardTitles).toHaveCount(0);

    await planner.search('CASA');
    await expect(planner.cardTitles).toHaveText(['Hotel Casa Reforma']);
  });

  test('the search term stays when switching category', async () => {
    await planner.selectCategory('Tours');
    await planner.search('tour');
    await expect(planner.cardTitles).toHaveText(['Teotihuacan Sunrise Tour']);

    // No dining option has "tour" in its name, but the term is kept.
    await planner.selectCategory('Dining');
    await expect(planner.noResultsMessage).toBeVisible();
    await expect(planner.searchInput).toHaveValue('tour');

    await planner.clearSearch();
    await expect(planner.cardTitles).toHaveText(['Dinner at Pujol', 'Tacos at El Califa']);
  });

  test('leading and trailing spaces in the search term are ignored', async () => {
    await planner.selectCategory('Dining');
    await planner.search('  tacos  ');
    await expect(planner.cardTitles).toHaveText(['Tacos at El Califa']);
  });
});

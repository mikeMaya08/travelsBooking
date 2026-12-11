import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

// Expected catalog (destination, category, details and USD price) used as test data.
// perPerson items are multiplied by the number of travelers; the others are flat.
const CATALOG = [
  { city: 'Mexico City', category: 'Hotels', name: 'Hotel Casa Reforma', meta: '3 nights · Breakfast included', rating: '4.7', price: 210, perPerson: false },
  { city: 'Mexico City', category: 'Hotels', name: 'Boutique Roma Norte', meta: '3 nights · Rooftop terrace', rating: '4.5', price: 155, perPerson: false },
  { city: 'Mexico City', category: 'Flights', name: 'Flight MTY → MEX', meta: 'Round trip · Nonstop', rating: '4.3', price: 145, perPerson: true },
  { city: 'Mexico City', category: 'Flights', name: 'Flight GDL → MEX', meta: 'Round trip · Nonstop', rating: '4.1', price: 120, perPerson: true },
  { city: 'Mexico City', category: 'Cars', name: 'Compact car rental, 3 days', meta: 'Mexico City Airport', rating: '4.2', price: 85, perPerson: false },
  { city: 'Mexico City', category: 'Tours', name: 'Teotihuacan Sunrise Tour', meta: '6 hours · Bilingual guide', rating: '4.9', price: 50, perPerson: true },
  { city: 'Mexico City', category: 'Tours', name: 'Xochimilco Boat Ride', meta: '3 hours', rating: '4.4', price: 36, perPerson: true },
  { city: 'Mexico City', category: 'Tickets', name: 'Frida Kahlo Museum', meta: 'General admission', rating: '4.6', price: 18, perPerson: true },
  { city: 'Mexico City', category: 'Tickets', name: 'Match at Estadio Azteca', meta: 'Premium seating', rating: '4.8', price: 95, perPerson: true },
  { city: 'Mexico City', category: 'Dining', name: 'Dinner at Pujol', meta: 'Tasting menu', rating: '4.9', price: 120, perPerson: true },
  { city: 'Mexico City', category: 'Dining', name: 'Tacos at El Califa', meta: 'Casual dinner', rating: '4.4', price: 14, perPerson: true },
  { city: 'Mexico City', category: 'Transfers', name: 'Private airport driver', meta: 'Sedan · 1 trip', rating: '4.7', price: 33, perPerson: false },
  { city: 'Cancun', category: 'Hotels', name: 'Laguna Azul Resort', meta: '4 nights · All-inclusive', rating: '4.8', price: 490, perPerson: false },
  // The app prints the rating 4.0 as "4".
  { city: 'Cancun', category: 'Hotels', name: 'Downtown Hotel', meta: '4 nights', rating: '4', price: 180, perPerson: false },
  { city: 'Cancun', category: 'Flights', name: 'Flight MEX → Cancun', meta: 'Round trip · Nonstop', rating: '4.4', price: 165, perPerson: true },
  { city: 'Cancun', category: 'Cars', name: 'SUV rental, 4 days', meta: 'Cancun Airport', rating: '4.3', price: 145, perPerson: false },
  { city: 'Cancun', category: 'Tours', name: 'Snorkeling at Isla Mujeres', meta: '5 hours · Catamaran', rating: '4.8', price: 62, perPerson: true },
  { city: 'Cancun', category: 'Tours', name: 'Chichen Itza + Cenote', meta: 'Full day', rating: '4.7', price: 72, perPerson: true },
  { city: 'Cancun', category: 'Tickets', name: 'Xcaret Park', meta: 'General admission', rating: '4.9', price: 105, perPerson: true },
  { city: 'Cancun', category: 'Dining', name: 'Beachfront Dinner', meta: 'Seafood · Terrace', rating: '4.5', price: 48, perPerson: true },
  { city: 'Cancun', category: 'Transfers', name: 'Airport Taxi → Hotel Zone', meta: '1 trip', rating: '4.1', price: 26, perPerson: false },
];

const TRAVELERS = 3;
const usd = (n) => `$${n.toLocaleString('en-US')}`;

test.describe('Every catalog item: details, price and booking', () => {
  for (const item of CATALOG) {
    test(`${item.city} · ${item.category}: "${item.name}" shows its details, is priced for ${TRAVELERS} travelers and books`, async ({ page }) => {
      const planner = new TripPlannerPage(page);
      const total = item.perPerson ? item.price * TRAVELERS : item.price;

      await planner.open();
      await planner.startTrip({ destination: item.city, travelers: TRAVELERS });

      // Card: details, rating and whether the price is per person.
      await planner.selectCategory(item.category);
      const card = planner.itemCard(item.name);
      await expect(card).toContainText(item.meta);
      await expect(card).toContainText(`★ ${item.rating}`);
      await expect(card).toContainText(usd(item.price));
      if (item.perPerson) {
        await expect(card).toContainText('price per person');
        await expect(card).toContainText(`${usd(total)} total`);
      } else {
        await expect(card).not.toContainText('price per person');
        await expect(card).not.toContainText('total');
      }

      // Itinerary: the line and the trip total use the per-person rule.
      await planner.addItem(item.category, item.name);
      await expect(planner.addedButton(item.name)).toBeDisabled();
      await expect(planner.itineraryItem(item.name)).toContainText(usd(total));
      await expect(planner.tripTotal).toHaveText(usd(total));

      // Checkout and payment with the approved demo card.
      await planner.goToCheckout();
      await expect(planner.payButton).toHaveText(`Pay ${usd(total)}`);
      await planner.fillTravelerDetails('Ana Torres', 'ana@example.com');
      await planner.fillCardDetails();
      await planner.pay();
      await expect(planner.confirmation).toContainText(`bookings for ${usd(total)}`);
    });
  }
});

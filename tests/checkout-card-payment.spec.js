import { test, expect } from '@playwright/test';
import { TripPlannerPage } from './pages/TripPlannerPage.js';

const traveler = { name: 'Ana Torres', email: 'ana@example.com' };
// Demo gateway cards (see the checkout note in the app).
const DECLINED_CARD = '4000 0000 0000 0002';

// Builds a one-item trip ($155) and opens the checkout with valid traveler details.
async function openCheckoutWithHotel(page) {
  const planner = new TripPlannerPage(page);
  await planner.open();
  await planner.startTrip({ travelers: 1 });
  await planner.addItem('Hotels', 'Boutique Roma Norte');
  await expect(planner.tripTotal).toHaveText('$155');
  await planner.goToCheckout();
  await planner.fillTravelerDetails(traveler.name, traveler.email);
  return planner;
}

test.describe('Checkout card payment', () => {
  test('a declined card shows an error and keeps the trip, then an approved card completes the booking', async ({ page }) => {
    const planner = await openCheckoutWithHotel(page);

    await planner.fillCardDetails({ number: DECLINED_CARD });
    await planner.pay();

    // While the gateway processes the payment, the form cannot be submitted or abandoned.
    await expect(planner.processingButton).toBeDisabled();
    await expect(planner.backToTripButton).toBeDisabled();

    // Declined: error is shown, nothing is booked and the amount is unchanged.
    await expect(planner.payError).toHaveText('Your card was declined. Please try another card.');
    await expect(planner.confirmation).toHaveCount(0);
    await expect(planner.payButton).toHaveText('Pay $155');

    // The user retries with the approved demo card and the same trip is booked.
    await planner.fillCardDetails();
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed! 1 bookings for $155');
    await expect(planner.confirmation).toContainText('Payment approved · card ending 4242');
    await expect(planner.bookingCode).toHaveText(/^WAY-[A-Z0-9]+$/);
    await expect(planner.payError).toHaveCount(0);
  });

  test('missing or incomplete card fields are rejected until a valid card is entered', async ({ page }) => {
    const planner = await openCheckoutWithHotel(page);

    // Traveler details are valid but no card data was entered.
    await planner.pay();
    await expect(planner.cardNumberError).toBeVisible();
    await expect(planner.expiryFormatError).toBeVisible();
    await expect(planner.cvcError).toBeVisible();
    await expect(planner.nameError).toHaveCount(0);
    await expect(planner.emailError).toHaveCount(0);
    await expect(planner.confirmation).toHaveCount(0);

    // A card number with fewer than 16 digits is still rejected.
    await planner.cardNumberInput.fill('4242 4242');
    await planner.pay();
    await expect(planner.cardNumberError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    // Complete card data: the booking goes through.
    await planner.fillCardDetails();
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed! 1 bookings for $155');
    await expect(planner.cardNumberError).toHaveCount(0);
  });

  test('an expired card and an invalid expiry month are rejected before a valid expiry is accepted', async ({ page }) => {
    const planner = await openCheckoutWithHotel(page);

    // Expiry 01/20 is in the past.
    await planner.fillCardDetails({ expiry: '0120' });
    await planner.pay();
    await expect(planner.expiredCardError).toBeVisible();
    await expect(planner.confirmation).toHaveCount(0);

    // Month 13 is not a valid MM/YY value.
    await planner.expiryInput.fill('1325');
    await planner.pay();
    await expect(planner.expiryFormatError).toBeVisible();
    await expect(planner.expiredCardError).toHaveCount(0);
    await expect(planner.confirmation).toHaveCount(0);

    // A future expiry is accepted.
    await planner.expiryInput.fill('1230');
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed! 1 bookings for $155');
    await expect(planner.expiryFormatError).toHaveCount(0);
  });

  test('card fields format what the user types: spaced card number, MM/YY expiry and numeric CVC', async ({ page }) => {
    const planner = await openCheckoutWithHotel(page);

    // Card number is grouped in fours and capped at 16 digits.
    await planner.cardNumberInput.fill('4242424242424242');
    await expect(planner.cardNumberInput).toHaveValue('4242 4242 4242 4242');
    await planner.cardNumberInput.fill('42424242424242429999');
    await expect(planner.cardNumberInput).toHaveValue('4242 4242 4242 4242');

    // Expiry accepts digits only and inserts the slash.
    await planner.expiryInput.fill('1230');
    await expect(planner.expiryInput).toHaveValue('12/30');

    // CVC drops non-digits and is capped at 4 digits.
    await planner.cvcInput.fill('12ab345');
    await expect(planner.cvcInput).toHaveValue('1234');

    // The formatted values are accepted by the checkout.
    await planner.pay();
    await expect(planner.confirmation).toContainText('Trip confirmed! 1 bookings for $155');
    await expect(planner.confirmation).toContainText('card ending 4242');
  });
});

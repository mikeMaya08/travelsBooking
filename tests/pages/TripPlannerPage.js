// Page object for the Wayfarer trip planner (catalog, "My trip" itinerary and checkout).
export class TripPlannerPage {
  constructor(page) {
    this.page = page;

    // Itinerary sidebar
    this.itinerary = page.getByRole('complementary', { name: 'My trip' });
    this.tripTotal = page.getByTestId('trip-total');
    this.confirmTripButton = page.getByRole('button', { name: 'Confirm trip' });

    // Checkout form
    this.fullNameInput = page.getByLabel('Full name');
    this.emailInput = page.getByLabel('Email');
    this.cardNumberInput = page.getByLabel('Card number');
    this.expiryInput = page.getByLabel('Expiry');
    this.cvcInput = page.getByLabel('CVC');
    this.payButton = page.getByRole('button', { name: /^Pay/ });
    this.backToTripButton = page.getByRole('button', { name: /Back to trip/ });
    // Inline validation messages (rendered with role="alert").
    this.nameError = page.getByRole('alert').filter({ hasText: 'Enter your full name' });
    this.emailError = page.getByRole('alert').filter({ hasText: 'Invalid email' });

    // Confirmation
    this.confirmation = page.getByRole('status');
    this.bookingCode = page.getByTestId('booking-code');

    // Trip setup and catalog filters
    this.destinationSelect = page.getByLabel('Destination');
    this.arrivalInput = page.getByLabel('Arrival');
    this.departureInput = page.getByLabel('Departure');
    this.tripSearchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.travelersInput = page.getByLabel('Travelers');
    this.searchInput = page.getByLabel('Search');
    this.noResultsMessage = page.getByText('No results for your search.');
    this.catalogCards = page.getByRole('article');
    this.cardTitles = page.getByRole('article').getByRole('heading', { level: 3 });
    this.sortSelect = page.getByLabel('Sort by');

    // Itinerary states
    this.emptyTripMessage = page.getByText('Nothing added yet.');
    this.planAnotherTripButton = page.getByRole('button', { name: 'Plan another trip' });

    // Locked state (before the first Search)
    this.setupHint = page.getByText('Choose a destination, dates and travelers, then click Search to start planning.');
    this.lockedCatalogMessage = page.getByText('Options will appear here after you search.');
    this.categoryTabs = page.getByRole('tab');

    // Card validation and payment feedback (inline messages are role="alert").
    this.cardNumberError = page.getByRole('alert').filter({ hasText: 'Enter a 16-digit card number' });
    this.expiryFormatError = page.getByRole('alert').filter({ hasText: 'Use MM/YY' });
    this.expiredCardError = page.getByRole('alert').filter({ hasText: 'Card expired' });
    this.cvcError = page.getByRole('alert').filter({ hasText: 'Enter the 3 or 4 digit CVC' });
    this.payError = page.getByTestId('pay-error');
    this.processingButton = page.getByRole('button', { name: 'Processing payment…' });

    // "Day N" headings of the itinerary, in display order (only days with items are rendered).
    this.dayHeadings = this.itinerary.locator('.day').getByRole('heading', { level: 4 });
  }

  // Options of the "Day for <item>" selector in the itinerary (one per trip day).
  dayOptions(itemName) {
    return this.itinerary.getByLabel(`Day for ${itemName}`).locator('option');
  }

  async sortBy(optionLabel) {
    await this.sortSelect.selectOption({ label: optionLabel });
  }

  // "Add" button of a catalog card (disabled once the item is in the trip).
  addButton(itemName) {
    return this.itemCard(itemName).getByRole('button', { name: /^Add\b/ });
  }

  // Itinerary block for a given day of the trip (only rendered when the day has items).
  dayGroup(day) {
    return this.itinerary.locator('.day').filter({
      has: this.page.getByRole('heading', { name: `Day ${day}`, exact: true }),
    });
  }

  async moveToDay(itemName, day) {
    await this.itinerary.getByLabel(`Day for ${itemName}`).selectOption({ label: `Day ${day}` });
  }

  async removeItem(itemName) {
    await this.itinerary.getByRole('button', { name: `Remove ${itemName}` }).click();
  }

  async setTravelers(count) {
    await this.travelersInput.fill(String(count));
  }

  async setDestination(label) {
    await this.destinationSelect.selectOption({ label });
  }

  async setDates(arrival, departure) {
    await this.arrivalInput.fill(arrival);
    await this.departureInput.fill(departure);
  }

  // Submits the trip setup; the catalog stays disabled until this is done.
  async submitTripSetup() {
    await this.tripSearchButton.click();
  }

  // Trip details are no longer prefilled: choose destination, dates and travelers, then start planning.
  async startTrip({ destination = 'Mexico City', arrival = '2026-12-10', departure = '2026-12-12', travelers = 1 } = {}) {
    await this.setDestination(destination);
    await this.setDates(arrival, departure);
    await this.setTravelers(travelers);
    await this.submitTripSetup();
  }

  async search(term) {
    await this.searchInput.fill(term);
  }

  async clearSearch() {
    await this.searchInput.fill('');
  }

  async selectCategory(category) {
    await this.page.getByRole('tab', { name: category }).click();
  }

  async open() {
    await this.page.goto('/');
  }

  // Catalog card for an item, scoped by its visible name.
  itemCard(itemName) {
    return this.page.getByRole('article').filter({ hasText: itemName });
  }

  // Switches to a category tab (e.g. "Hotels") and adds the named item to the trip.
  async addItem(category, itemName) {
    await this.page.getByRole('tab', { name: category }).click();
    // The card is already scoped to the item, so match the button by its "Add ..." prefix:
    // the deployed app now labels it "Add to trip" instead of "Add <item>".
    await this.itemCard(itemName).getByRole('button', { name: /^Add\b/ }).click();
  }

  // Button shown on a card once the item is already in the trip ("Added" / "<item> added").
  addedButton(itemName) {
    return this.itemCard(itemName).getByRole('button', { name: /added/i });
  }

  // Entry for an item in the "My trip" itinerary.
  itineraryItem(itemName) {
    return this.itinerary.getByRole('listitem').filter({ hasText: itemName });
  }

  async goToCheckout() {
    await this.confirmTripButton.click();
  }

  async fillTravelerDetails(name, email) {
    await this.fullNameInput.fill(name);
    await this.emailInput.fill(email);
  }

  // Demo (approved) card; the fields auto-format and expiry accepts digits only ("1230" becomes 12/30).
  async fillCardDetails({ number = '4242 4242 4242 4242', expiry = '1230', cvc = '123' } = {}) {
    await this.cardNumberInput.fill(number);
    await this.expiryInput.fill(expiry);
    await this.cvcInput.fill(cvc);
  }

  async pay() {
    await this.payButton.click();
  }
}

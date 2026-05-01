/// <reference types="cypress" />

describe('Checkout Flow — Critical Path', () => {
  beforeEach(() => {
    // We assume there is at least one approved restaurant in the system
    cy.visit('/');
  });

  it('should allow a customer to add an item and reach the checkout page', () => {
    // 1. Find and click on a restaurant card
    cy.contains('Trending Now').should('be.visible');
    // Click the first restaurant card
    cy.get('div[class*="fade-in-up"]').first().click();

    // 2. Add an item to the cart from the restaurant menu
    // We look for "Add" buttons in the menu
    cy.url().should('include', '/restaurants/');
    cy.contains('Order Now', { timeout: 10000 }).first().click();

    // 3. Verify cart badge updates
    cy.get('nav').contains('🛒').parent().should('contain', '1');

    // 4. Go to the Cart page
    cy.get('nav').contains('🛒').click();
    cy.url().should('include', '/cart');
    cy.contains('Review Cart').should('be.visible');

    // 5. Proceed to Checkout
    cy.contains(/Proceed to Checkout|Login to Checkout/).click();

    // 6. Verify we are on the login page (if not logged in) or checkout page
    cy.url().then((url) => {
      if (url.includes('/login')) {
        cy.contains('Welcome to Pottu Paru').should('be.visible');
        // Optional: Perform login here if you have test credentials
      } else {
        cy.url().should('include', '/checkout');
        cy.contains('Order Summary').should('be.visible');
      }
    });
  });
});

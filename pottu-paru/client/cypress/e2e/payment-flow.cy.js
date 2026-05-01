/// <reference types="cypress" />

describe('Payment Flow — Critical Path', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should complete an order using Cash on Delivery (COD)', () => {
    // ═══════════════════════════════════════
    // STEP 1: Browse restaurant and add item
    // ═══════════════════════════════════════
    cy.contains('Trending Now', { timeout: 15000 }).should('be.visible');
    cy.get('div[class*="fade-in-up"]').first().click();
    
    cy.url().should('include', '/restaurants/');
    cy.contains('Order Now', { timeout: 10000 }).first().click();

    // ═══════════════════════════════════════
    // STEP 2: Go to cart
    // ═══════════════════════════════════════
    cy.get('nav').contains('🛒').click();
    cy.url().should('include', '/cart');
    cy.contains('Review Cart').should('be.visible');

    // ═══════════════════════════════════════
    // STEP 3: Proceed to checkout
    // ═══════════════════════════════════════
    cy.contains(/Proceed to Checkout|Login to Checkout/).click();

    // ═══════════════════════════════════════
    // STEP 4: Handle Login (if redirected)
    // ═══════════════════════════════════════
    cy.url().then((url) => {
      if (url.includes('/login')) {
        if (!url.includes('/login/')) {
          cy.contains('Customer', { timeout: 10000 }).click();
        }
        cy.get('input[type="email"]').type('cypress-test@pottuparu.com'); 
        cy.get('input[type="password"]').type('Password123!'); 
        cy.contains('Sign In to Dashboard', { matchCase: false }).click();
        cy.url({ timeout: 15000 }).should('include', '/checkout');
      } else {
        cy.url().should('include', '/checkout');
      }
    });

    // ═══════════════════════════════════════
    // STEP 5: Checkout Wizard — Step 0: Delivery Address
    // ═══════════════════════════════════════
    cy.contains('Order Summary', { timeout: 15000 }).should('be.visible');

    // Handle address: either select existing or add new
    cy.get('body').then(($body) => {
      if ($body.text().includes('Deliver to this Address')) {
        cy.contains('Deliver to this Address').scrollIntoView().click();
      } else if ($body.text().includes('Save & Continue')) {
        // Form is already visible — fill it
        cy.get('input[required]').eq(0).type('123 Test Street', { force: true });
        cy.get('input[required]').eq(1).type('Chennai', { force: true });
        cy.get('input[required]').eq(2).type('600001', { force: true });
        cy.contains('Save & Continue').click();
      } else if ($body.text().includes('Add New Address')) {
        cy.contains('Add New Address').click();
        cy.get('input[required]').eq(0).type('123 Test Street', { force: true });
        cy.get('input[required]').eq(1).type('Chennai', { force: true });
        cy.get('input[required]').eq(2).type('600001', { force: true });
        cy.contains('Save & Continue').click();
      }
    });

    // ═══════════════════════════════════════
    // STEP 6: Checkout Wizard — Step 1: Payment Method
    // ═══════════════════════════════════════
    cy.contains('Payment Method', { timeout: 10000 }).should('be.visible');
    cy.contains('Cash on Delivery').click();

    // ═══════════════════════════════════════
    // STEP 7: Click Confirm Order
    // ═══════════════════════════════════════
    cy.contains('Confirm Order')
      .scrollIntoView()
      .should('be.visible')
      .should('not.be.disabled')
      .click();

    // ═══════════════════════════════════════
    // STEP 8: Wait for processing, then verify
    // ═══════════════════════════════════════
    // The button shows "⌛ Processing..." while the order is being placed.
    // Wait for the processing state to resolve — either navigate away or show error.
    cy.wait(3000); // Allow Firestore writes to complete

    // Check if an error appeared on the page
    cy.get('body').then(($body) => {
      const bodyText = $body.text();
      
      if (bodyText.includes('Failed to place order') || 
          bodyText.includes('not accepting orders') ||
          bodyText.includes('no longer exists') ||
          bodyText.includes('Unable to verify')) {
        // Order failed — log the error for debugging
        cy.log('⚠️ ORDER FAILED — Error displayed on checkout page');
        // Still check what error is shown
        cy.get('div').filter(':contains("Failed"),:contains("not accepting"),:contains("Unable")').first().then(($el) => {
          cy.log('Error message: ' + $el.text());
        });
      }
    });

    // Verify navigation to order confirmation
    cy.url({ timeout: 25000 }).should('not.include', '/checkout');
    cy.url().should('match', /\/order-confirmation\/|\/orders\//);
  });
});

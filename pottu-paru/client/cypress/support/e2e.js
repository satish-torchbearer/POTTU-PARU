// Cypress E2E support file
// Loaded before every test

// Suppress uncaught exceptions from the app (Firebase, etc.)
Cypress.on('uncaught:exception', (err) => {
  // Don't fail tests on Firebase auth/network errors
  if (err.message.includes('Firebase') || 
      err.message.includes('auth') ||
      err.message.includes('network') ||
      err.message.includes('chunk')) {
    return false;
  }
  // Let other errors fail the test
});

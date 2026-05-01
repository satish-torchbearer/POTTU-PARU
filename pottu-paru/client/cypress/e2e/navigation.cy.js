/// <reference types="cypress" />

describe('Pottu Paru — Navigation & Routing', () => {
  it('should load the login page', () => {
    cy.visit('/login');
    cy.contains('Welcome to').should('be.visible');
    cy.contains('Pottu Paru').should('be.visible');
  });

  it('should load the register page', () => {
    cy.visit('/register');
    cy.contains('Create Premium Account').should('be.visible');
    cy.get('#root').should('exist');
  });

  it('should load the restaurants page', () => {
    cy.visit('/restaurants');
    cy.title().should('contain', 'Pottu Paru');
    cy.get('#root').should('exist');
  });

  it('should load the about page', () => {
    cy.visit('/about');
    cy.contains('About').should('exist');
  });

  it('should load the contact page', () => {
    cy.visit('/contact');
    cy.contains('Contact').should('exist');
  });

  it('should handle 404 routes gracefully', () => {
    cy.visit('/non-existent-page-xyz', { failOnStatusCode: false });
    cy.get('#root').should('exist');
  });
});

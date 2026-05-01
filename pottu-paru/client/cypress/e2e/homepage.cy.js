/// <reference types="cypress" />

describe('Pottu Paru — Homepage', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('should load the homepage successfully', () => {
    cy.title().should('contain', 'Pottu Paru');
    cy.get('#root').should('exist');
  });

  it('should display the navigation bar', () => {
    cy.get('nav').should('be.visible');
    cy.contains('Pottu Paru').should('be.visible');
    cy.contains('Home').should('exist');
    cy.contains('Restaurants').should('exist');
  });

  it('should display the hero banner slider', () => {
    cy.get('.banner-slider').should('exist');
    cy.get('.banner-slide').should('have.length.at.least', 1);
  });

  it('should display restaurant cards', () => {
    // Wait for Firebase data to load
    cy.contains('Trending Now', { timeout: 15000 }).should('be.visible');
  });

  it('should display the footer', () => {
    cy.get('footer').scrollIntoView();
    cy.get('footer').should('be.visible');
    cy.contains('© 2026 Pottu Paru').should('exist');
  });

  it('should navigate to restaurants page', () => {
    cy.contains('Restaurants').click();
    cy.url().should('include', '/restaurants');
  });
});

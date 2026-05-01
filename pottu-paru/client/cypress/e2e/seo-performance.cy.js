/// <reference types="cypress" />

describe('Pottu Paru — Performance & SEO', () => {
  it('should have a valid page title', () => {
    cy.visit('/');
    cy.title().should('eq', 'Pottu Paru — Premium Food Delivery');
  });

  it('should have a meta description', () => {
    cy.visit('/');
    cy.get('meta[name="description"]')
      .should('have.attr', 'content')
      .and('contain', 'Pottu Paru');
  });

  it('should have a theme-color meta tag', () => {
    cy.visit('/');
    cy.get('meta[name="theme-color"]')
      .should('have.attr', 'content', '#E8640C');
  });

  it('should have Open Graph tags', () => {
    cy.visit('/');
    cy.get('meta[property="og:title"]').should('exist');
    cy.get('meta[property="og:description"]').should('exist');
  });

  it('should serve a valid robots.txt', () => {
    cy.request('/robots.txt').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.contain('User-agent');
    });
  });

  it('should serve a valid sitemap.xml', () => {
    cy.request('/sitemap.xml').then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.contain('urlset');
    });
  });

  it('should load all images without errors', () => {
    cy.visit('/');
    // Check that no images have broken src
    cy.get('img').each(($img) => {
      if ($img.attr('src') && !$img.attr('src').startsWith('data:')) {
        cy.wrap($img).should('be.visible')
          .and(($i) => {
            expect($i[0].naturalWidth).to.be.greaterThan(0);
          });
      }
    });
  });
});

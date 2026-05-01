import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // 1. Check localStorage — respect user's explicit choice
    const savedTheme = localStorage.getItem('pottu_paru_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme;

    // 2. Always default to light mode for first-time visitors
    return 'light';
  });

  useEffect(() => {
    // Apply theme to document root AND body
    const root = window.document.documentElement;
    const body = window.document.body;
    
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    body.classList.remove('light', 'dark');
    body.classList.add(theme);
    
    // Set data attribute for CSS selectors
    root.setAttribute('data-theme', theme);
    
    // Set color-scheme for system UI elements (scrollbar, inputs, etc.)
    root.style.colorScheme = theme;
    
    // Save to localStorage with persistence key
    localStorage.setItem('pottu_paru_theme', theme);
  }, [theme]);

  // Listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e) => {
      if (!localStorage.getItem('pottu_paru_theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

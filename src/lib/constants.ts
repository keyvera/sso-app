/**
 * Design System Constants
 * Standardized spacing, container widths, and design tokens
 */

export const SPACING = {
  container: {
    auth: 'max-w-7xl', // Auth pages (login, register, tenant)
    content: 'max-w-5xl', // Content pages (account)
    wide: 'max-w-6xl', // Home page
  },
  section: {
    vertical: 'py-24 lg:py-32', // Major sections
    verticalContent: 'py-12 lg:py-16', // Content sections
    horizontal: 'px-4 md:px-8', // Horizontal padding
  },
  card: {
    gap: 'gap-6 lg:gap-8', // Card grids
    padding: 'p-6', // Base card padding
  },
  form: {
    field: 'space-y-6', // Form fields (24px)
    section: 'space-y-8', // Form sections (32px)
  },
} as const;

export const TRANSITIONS = {
  fast: 'transition-all duration-200 ease-in-out', // Fast interactions (buttons, links)
  medium: 'transition-all duration-300 ease-in-out', // Medium interactions (cards, modals)
  slow: 'transition-all duration-500 ease-in-out', // Slow interactions (page transitions)
} as const;

export const TYPOGRAPHY = {
  heading: {
    hero: 'text-5xl lg:text-6xl font-bold tracking-tight', // Hero pages (home, landing)
    auth: 'text-4xl lg:text-5xl font-bold tracking-tight', // Auth pages (login, register)
    content: 'text-3xl font-bold tracking-tight', // Content pages (account)
    section: 'text-2xl font-semibold tracking-tight', // Section headings
  },
} as const;

export const site = {
  name: 'Nexusedia',
  tagline: 'All Your Files. All Your Tools. One Place.',
  description:
    'Nexusedia is a free online tools website. Convert, compress, edit, and manage your files with real, original tools.',
  // Set SITE_URL in the environment when the real domain is final.
  url: import.meta.env.SITE_URL ?? 'https://nexusedia.1mshakir111.workers.dev',
  locale: 'en_US',
  themeColor: '#0B1220',
} as const;

export const mainNav = [
  { label: 'Home', href: '/' },
  { label: 'All Tools', href: '/tools/' },
  { label: 'Categories', href: '/categories/' },
  { label: 'About', href: '/about/' },
  { label: 'FAQ', href: '/faq/' },
] as const;

export const companyLinks = [
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
  { label: 'Privacy Policy', href: '/privacy/' },
  { label: 'Terms', href: '/terms/' },
  { label: 'FAQ', href: '/faq/' },
  { label: 'System Status', href: '/status/' },
] as const;

export const categoryLinks = [
  { label: 'Text Tools', slug: 'text' },
  { label: 'PDF Tools', slug: 'pdf' },
  { label: 'OCR Tools', slug: 'ocr' },
  { label: 'Document Tools', slug: 'document' },
  { label: 'Spreadsheet Tools', slug: 'spreadsheet' },
  { label: 'Image Tools', slug: 'image' },
  { label: 'PowerPoint Tools', slug: 'powerpoint' },
  { label: 'Archive Tools', slug: 'archive' },
  { label: 'Media Tools', slug: 'media' },
  { label: 'Developer Tools', slug: 'developer' },
  { label: 'Utilities', slug: 'utilities' },
] as const;

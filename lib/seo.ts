/**
 * Social preview defaults. A page that sets its own `openGraph` replaces the
 * root one entirely, so it must spread this to keep the site name and image.
 */
export const BASE_OPEN_GRAPH = {
  siteName: 'Bee & Beauty',
  type: 'website' as const,
  locale: 'en_BD',
  images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Bee & Beauty' }],
};

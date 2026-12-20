/**
 * Resolves static asset paths relative to Vite's BASE_URL so assets load
 * reliably in dev preview, GitHub Pages subfolders (e.g. /The-Celts/),
 * and single-file offline bundles (preserving inline data: URIs).
 */
export const assetUrl = (p: string): string => {
  if (p.startsWith('data:')) return p;
  return `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;
};

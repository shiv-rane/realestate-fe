import { Developer } from '../types';

const DEVELOPER_LOGO_MAP: Array<{ keywords: string[]; path: string }> = [
  {
    keywords: ['aishwaryam'],
    path: '/logos/aishwaryam-logo1.avif'
  },
  {
    keywords: ['diamond'],
    path: '/logos/diamond-logo.svg'
  },
  {
    keywords: ['nexus'],
    path: '/logos/nexus-icon.png'
  },
  {
    keywords: ['platinum'],
    path: '/logos/Platinum-fav.webp'
  },
  {
    keywords: ['pyramid'],
    path: '/logos/pyramid-logo.png'
  }
];

/**
 * Resolves the developer's logo URL from explicit logoUrl or the /logos asset folder.
 */
export function getDeveloperLogoUrl(dev?: Partial<Developer> | null): string | null {
  if (!dev) return null;

  if (dev.logoUrl && dev.logoUrl.trim() && dev.logoUrl.trim() !== 'https://.') {
    return dev.logoUrl.trim();
  }

  const normalizedName = `${dev.name || ''} ${dev.companyName || ''}`.toLowerCase();
  for (const entry of DEVELOPER_LOGO_MAP) {
    if (entry.keywords.some(kw => normalizedName.includes(kw))) {
      return entry.path;
    }
  }

  return null;
}

/**
 * Returns 1-2 uppercase initials for fallback monogram avatars.
 */
export function getDeveloperInitials(name?: string): string {
  if (!name) return 'DV';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

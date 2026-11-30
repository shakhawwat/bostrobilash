/**
 * Resolves local and remote image paths safely.
 * Handles filenames with spaces, unicode/Bengali characters, backend uploads, and relative paths.
 * 
 * @param {string} path 
 * @returns {string} Encoded, clean image URL
 */
export function getImageUrl(path) {
  if (!path || typeof path !== 'string') {
    return '/images/product-placeholder.svg';
  }

  const trimmed = path.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // Ensure absolute path from root
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  // If path is a backend upload (/uploads/...), resolve with backend host if configured
  if (cleanPath.startsWith('/uploads/')) {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    if (apiBase.startsWith('http')) {
      try {
        const url = new URL(apiBase);
        return encodeURI(`${url.origin}${cleanPath}`);
      } catch {}
    }
  }
  
  // Encode URI to safely handle spaces and special characters
  return encodeURI(cleanPath);
}

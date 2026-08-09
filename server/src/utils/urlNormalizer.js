const { URL } = require('url');

/**
 * Normalize a URL for duplicate detection
 * @param {string} urlString 
 * @returns {string} Normalized URL
 */
const normalizeUrl = (urlString) => {
  if (!urlString || typeof urlString !== 'string') return '';
  
  let trimmed = urlString.trim();
  
  // Ensure protocol exists, default to https if missing
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  try {
    const parsed = new URL(trimmed);
    
    // Lowercase hostname and protocol
    let hostname = parsed.hostname.toLowerCase();
    
    // Strip 'www.' if present to match 'example.com' with 'www.example.com'
    if (hostname.startsWith('www.')) {
      hostname = hostname.substring(4);
    }
    
    // Filter out common tracking query params (utm_*, ref, fbclid, etc.)
    const trackingParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'fbclid', 'gclid'];
    const searchParams = new URLSearchParams(parsed.search);
    
    for (const param of trackingParams) {
      searchParams.delete(param);
    }
    
    let search = searchParams.toString();
    if (search) {
      search = `?${search}`;
    }
    
    // Strip trailing slashes from path
    let pathname = parsed.pathname;
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.substring(0, pathname.length - 1);
    }
    
    return `${parsed.protocol}//${hostname}${pathname}${search}${parsed.hash}`;
  } catch (error) {
    // If URL parsing fails, return the trimmed original lowercase URL as fallback
    return trimmed.toLowerCase();
  }
};

module.exports = {
  normalizeUrl
};

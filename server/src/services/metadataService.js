const axios = require('axios');
const cheerio = require('cheerio');
const dns = require('dns');
const { URL } = require('url');

// Custom IP checker for private networks (SSRF protection)
const isPrivateIp = (ipStr) => {
  if (!ipStr) return true;

  // IPv4 Checks
  if (ipStr.includes('.')) {
    const parts = ipStr.split('.').map(Number);
    if (parts.length !== 4 || parts.some(isNaN)) return true;
    
    const [p0, p1] = parts;
    // 127.0.0.0/8 (loopback)
    if (p0 === 127) return true;
    // 10.0.0.0/8 (private)
    if (p0 === 10) return true;
    // 172.16.0.0/12 (private)
    if (p0 === 172 && p1 >= 16 && p1 <= 31) return true;
    // 192.168.0.0/16 (private)
    if (p0 === 192 && p1 === 168) return true;
    // 169.254.0.0/16 (link-local, cloud metadata)
    if (p0 === 169 && p1 === 254) return true;
    // 0.0.0.0/8 (local)
    if (p0 === 0) return true;

    return false;
  }

  // IPv6 Checks
  if (ipStr.includes(':')) {
    const cleanIp = ipStr.toLowerCase().trim();
    if (cleanIp === '::1' || cleanIp === '0:0:0:0:0:0:0:1') return true;
    if (cleanIp.startsWith('fc') || cleanIp.startsWith('fd')) return true; // Unique local
    if (cleanIp.startsWith('fe80')) return true; // Link-local
    return false;
  }

  return true; // Block anything else
};

// Safe DNS resolver to intercept socket creation
const safeLookup = (hostname, options, callback) => {
  dns.lookup(hostname, options, (err, address, family) => {
    if (err) return callback(err);
    if (isPrivateIp(address)) {
      return callback(new Error('Access to private IP space is forbidden (SSRF protection)'));
    }
    callback(null, address, family);
  });
};

/**
 * Fetch metadata for a given URL safely
 * @param {string} urlString 
 * @returns {Promise<object>} Title, description, favicon, thumbnail, domain
 */
const fetchUrlMetadata = async (urlString) => {
  try {
    // 1. Validate URL syntax and protocol
    const parsedUrl = new URL(urlString);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new Error('Only http and https protocols are allowed');
    }

    // 2. Perform safe fetch with DNS validation and strict constraints
    const response = await axios.get(urlString, {
      timeout: 5000, // 5s timeout
      maxContentLength: 2 * 1024 * 1024, // 2MB limit
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
      },
      lookup: safeLookup // SSRF Protection DNS Lookup
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // 3. Extract metadata
    const title = 
      $('meta[property="og:title"]').attr('content') ||
      $('meta[name="twitter:title"]').attr('content') ||
      $('title').text() ||
      '';

    const description = 
      $('meta[name="description"]').attr('content') ||
      $('meta[property="og:description"]').attr('content') ||
      $('meta[name="twitter:description"]').attr('content') ||
      '';

    // Favicon resolution
    let favicon = 
      $('link[rel="icon"]').attr('href') ||
      $('link[rel="shortcut icon"]').attr('href') ||
      $('link[rel="apple-touch-icon"]').attr('href') ||
      '';

    // Normalize relative favicon URLs
    if (favicon && !favicon.startsWith('http://') && !favicon.startsWith('https://')) {
      if (favicon.startsWith('//')) {
        favicon = `https:${favicon}`;
      } else if (favicon.startsWith('/')) {
        favicon = `${parsedUrl.origin}${favicon}`;
      } else {
        favicon = `${parsedUrl.origin}/${favicon}`;
      }
    } else if (!favicon) {
      favicon = `${parsedUrl.origin}/favicon.ico`;
    }

    // OpenGraph image (thumbnail)
    let thumbnail = 
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      '';

    if (thumbnail && !thumbnail.startsWith('http://') && !thumbnail.startsWith('https://')) {
      if (thumbnail.startsWith('//')) {
        thumbnail = `https:${thumbnail}`;
      } else if (thumbnail.startsWith('/')) {
        thumbnail = `${parsedUrl.origin}${thumbnail}`;
      } else {
        thumbnail = `${parsedUrl.origin}/${thumbnail}`;
      }
    }

    return {
      title: title.trim().substring(0, 150),
      description: description.trim().substring(0, 500),
      favicon,
      thumbnail,
      domain: parsedUrl.hostname
    };
  } catch (error) {
    console.warn(`[MetadataScraper] Failed to fetch metadata for ${urlString}: ${error.message}`);
    // If it fails, return null or fallback so the user can enter information manually.
    return null;
  }
};

module.exports = {
  fetchUrlMetadata
};

import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'public', 'images', 'instagram');
fs.mkdirSync(outDir, { recursive: true });

function fetch(url) {
  return new Promise((resolve, reject) => {
    const opts = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      }
    };
    https.get(url, opts, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return fetch(res.headers.location).then(resolve).catch(reject);
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const opts = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      }
    };
    https.get(opts, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return downloadFile(res.headers.location, destPath).then(resolve).catch(reject);
      }
      const file = fs.createWriteStream(destPath);
      res.pipe(file);
      file.on('finish', () => { file.close(); resolve(); });
    }).on('error', reject);
  });
}

async function main() {
  console.log('Fetching Instagram embed page...');

  const html = await fetch('https://www.instagram.com/gabrielsbarbersgallery/embed/');

  // Extract all shortcodes from the embed page
  const shortcodeRegex = /"shortcode"\s*:\s*"([A-Za-z0-9_-]+)"/g;
  const shortcodes = new Set();
  let match;
  while ((match = shortcodeRegex.exec(html)) !== null) {
    shortcodes.add(match[1]);
  }

  // Extract all image URLs from the embed
  const imgRegex = /https:\/\/scontent[^"'\\]+\.jpg[^"'\\]*/g;
  const allImgUrls = new Set();
  while ((match = imgRegex.exec(html)) !== null) {
    let url = match[0].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    allImgUrls.add(url);
  }

  // Extract caption data
  const captionRegex = /"text"\s*:\s*"([^"]+)"/g;
  const captions = [];
  while ((match = captionRegex.exec(html)) !== null) {
    if (match[1].length > 2 && !match[1].startsWith('http') && !match[1].includes('edge_') && !match[1].includes('Graph')) {
      captions.push(match[1]);
    }
  }

  console.log(`Found ${shortcodes.size} post shortcodes`);
  console.log(`Found ${allImgUrls.size} image URLs`);
  console.log(`Shortcodes: ${[...shortcodes].join(', ')}`);
  if (captions.length > 0) {
    console.log('\nCaptions found:');
    captions.forEach(c => console.log(`  - ${c}`));
  }

  // Download unique large images (filter for highest resolution)
  const largeImages = [...allImgUrls].filter(u => u.includes('1080') || (!u.includes('150x150') && !u.includes('240x240') && !u.includes('320x320')));

  // Deduplicate by base filename
  const seen = new Set();
  const uniqueImages = largeImages.filter(url => {
    const base = url.split('?')[0].split('/').pop();
    if (seen.has(base)) return false;
    seen.add(base);
    return true;
  });

  console.log(`\nDownloading ${uniqueImages.length} unique images...`);

  for (let i = 0; i < uniqueImages.length; i++) {
    const url = uniqueImages[i];
    const dest = path.join(outDir, `ig-${i + 1}.jpg`);
    try {
      await downloadFile(url, dest);
      const stats = fs.statSync(dest);
      if (stats.size > 1000) {
        console.log(`  ✓ ig-${i + 1}.jpg (${Math.round(stats.size / 1024)}KB)`);
      } else {
        fs.unlinkSync(dest);
        console.log(`  ✗ ig-${i + 1}.jpg (too small, skipped)`);
      }
    } catch (err) {
      console.log(`  ✗ ig-${i + 1}.jpg (${err.message})`);
    }
  }

  // Now try to fetch individual posts for more images
  console.log('\nFetching individual posts...');
  for (const code of shortcodes) {
    try {
      const postHtml = await fetch(`https://www.instagram.com/p/${code}/embed/`);
      const postImgs = new Set();
      let m;
      const regex = /https:\/\/scontent[^"'\\]+\.jpg[^"'\\]*/g;
      while ((m = regex.exec(postHtml)) !== null) {
        let url = m[0].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
        if (url.includes('1080') || url.includes('750')) {
          const base = url.split('?')[0].split('/').pop();
          if (!seen.has(base)) {
            seen.add(base);
            postImgs.add(url);
          }
        }
      }

      // Extract caption
      const capMatch = postHtml.match(/"caption"[^}]*"text"\s*:\s*"([^"]+)"/);
      if (capMatch) {
        console.log(`  Post ${code} caption: ${capMatch[1].substring(0, 80)}...`);
      }

      let idx = fs.readdirSync(outDir).length;
      for (const imgUrl of postImgs) {
        idx++;
        const dest = path.join(outDir, `ig-${idx}.jpg`);
        try {
          await downloadFile(imgUrl, dest);
          const stats = fs.statSync(dest);
          if (stats.size > 1000) {
            console.log(`  ✓ ig-${idx}.jpg from post ${code} (${Math.round(stats.size / 1024)}KB)`);
          } else {
            fs.unlinkSync(dest);
          }
        } catch (err) { /* skip */ }
      }
    } catch (err) {
      console.log(`  ✗ Could not fetch post ${code}`);
    }
  }

  const files = fs.readdirSync(outDir).filter(f => f.endsWith('.jpg'));
  console.log(`\n✅ Total: ${files.length} images downloaded to public/images/instagram/`);
}

main().catch(console.error);

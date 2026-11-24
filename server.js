/**
 * ==============================================================================
 * PRINTING SHOP CUSTOMER MANAGEMENT SYSTEM
 * File: server.js
 * Purpose: Zero-dependency, lightweight local development static server
 * Features: Correct MIME types, ES Module support, clean shutdown, no EMFILE errors
 * ==============================================================================
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const server = http.createServer((req, res) => {
  // Parse clean pathname ignoring query strings
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // Normalize path
  if (pathname === '/') {
    pathname = '/index.html';
  }

  // Prevent directory traversal attacks
  let safePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  // If path doesn't exist, try appending .html (clean URLs support)
  if (!fs.existsSync(safePath)) {
    if (fs.existsSync(safePath + '.html')) {
      safePath = safePath + '.html';
    } else {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`
        <!DOCTYPE html>
        <html>
        <head><title>404 Not Found</title><link rel="stylesheet" href="/css/main.css"></head>
        <body style="display:flex;align-items:center;justify-content:center;height:100vh;text-align:center;">
          <div>
            <h1>404 - Page Not Found</h1>
            <p>The requested file does not exist.</p>
            <a href="/" style="color:#0284c7;font-weight:600;">&larr; Return to Dashboard</a>
          </div>
        </body>
        </html>
      `);
      return;
    }
  }

  // If path is a directory, check for index.html inside it
  const stat = fs.statSync(safePath);
  if (stat.isDirectory()) {
    const indexPath = path.join(safePath, 'index.html');
    if (fs.existsSync(indexPath)) {
      safePath = indexPath;
    } else {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('403 Directory Listing Forbidden');
      return;
    }
  }

  // Determine MIME type
  const ext = path.extname(safePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'X-Content-Type-Options': 'nosniff'
  });

  const stream = fs.createReadStream(safePath);
  stream.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
    }
    res.end('Server Error: ' + err.message);
  });
  stream.pipe(res);
});

server.listen(PORT, () => {
  console.log(`\n==================================================`);
  console.log(`  PRINTING SHOP SYSTEM LOCAL SERVER STARTED       `);
  console.log(`==================================================`);
  console.log(`  Local URL:   http://localhost:${PORT}`);
  console.log(`  Serving:     ${PUBLIC_DIR}`);
  console.log(`  Press Ctrl+C to stop`);
  console.log(`==================================================\n`);
});

// Graceful, error-free shutdown handler
process.on('SIGINT', () => {
  console.log('\nClosing server cleanly...');
  server.close(() => {
    console.log('Server stopped.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});

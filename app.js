// cPanel / Phusion Passenger Startup Wrapper
// This file allows cPanel's Node.js selector to launch seamlessly
// whether the Application Startup File is set to "app.js", "server.js", or "dist/server.cjs".

// Enforce single-process production mode
process.env.NODE_ENV = process.env.NODE_ENV || 'production';

// Load the compiled standalone server bundle
require('./dist/server.cjs');

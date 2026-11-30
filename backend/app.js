/**
 * Bostrobilash Production Application Entry Point
 * Designed for cPanel / CloudLinux Node.js Selector & Phusion Passenger / LiteSpeed.
 *
 * When Phusion Passenger / LiteSpeed or a hosting loader loads this file via
 * require('./app.js') or invokes `node app.js`, it ensures the HTTP listener
 * starts exactly once and binds to the hosting-assigned PORT.
 */

const { server, startServer } = require('./server');

// Invoke the singleton startup function
startServer().catch((err) => {
  console.error('Fatal production startup error:', err);
});

module.exports = server;

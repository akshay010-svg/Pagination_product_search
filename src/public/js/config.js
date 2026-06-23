/**
 * config.js — Application Configuration
 *
 * Centralised constants: API base path and pagination settings.
 * Loaded first so every other module can reference App.Config.
 */

window.App = window.App || {};

window.App.Config = Object.freeze({
  API_BASE:       '/api',
  ITEMS_PER_PAGE: 24
});

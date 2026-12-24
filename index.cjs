'use strict';

// Versioned, dependency-free Node API. Modules operate on explicitly supplied
// strings or in-memory state; no DOM, automatic file access or networking.
module.exports = Object.freeze({
  version: '1.0.1',
  audit: require('./dist/core.js'),
  match: require('./dist/match-core.js'),
  journal: require('./dist/journal-core.js'),
  researchTime: require('./dist/research-time.js'),
  search: require('./dist/search-core.js'),
  privacy: require('./dist/privacy-core.js')
});

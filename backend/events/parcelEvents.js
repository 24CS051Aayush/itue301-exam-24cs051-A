const EventEmitter = require('events');

/**
 * Custom EventEmitter for SwiftParcel domain events.
 */
class ParcelEventEmitter extends EventEmitter {}

// Export a single shared instance across the backend
const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;

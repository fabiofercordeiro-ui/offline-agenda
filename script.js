// removed: Large monolithic script refactored into modules:
// - initServiceManager()
// - populateDateSelector()
// - setupEventListeners()
// - setupOwnerEventListeners()
// - populateTimeSlots()
// - initBookingsCalendar()
// - renderCalendar()
// - plus many helper functions and globals
//
// Kept minimal compatibility loader (no-op). Use new ES module entry main.js.
export const LEGACY_LOADER = true;
const PARCEL_STATUSES = Object.freeze([
  "Pending",
  "In Transit",
  "Out for Delivery",
  "Delivered",
  "Failed"
]);

const ADMIN_TRANSITIONS = Object.freeze({
  Pending: ["In Transit"],
  "In Transit": ["Out for Delivery"],
  "Out for Delivery": ["Delivered"],
  Delivered: [],
  Failed: []
});

const DRIVER_TRANSITIONS = Object.freeze({
  Pending: ["In Transit"],
  "In Transit": ["Out for Delivery"],
  "Out for Delivery": ["Delivered"]
});

function canTransition(currentStatus, nextStatus) {
  return Boolean(ADMIN_TRANSITIONS[currentStatus]?.includes(nextStatus));
}

function canDriverTransition(currentStatus, nextStatus) {
  return Boolean(DRIVER_TRANSITIONS[currentStatus]?.includes(nextStatus));
}

function nextAdminStatuses(currentStatus) {
  return [...(ADMIN_TRANSITIONS[currentStatus] || [])];
}

function getMissingStatuses(databaseStatuses) {
  const available = new Set(Array.isArray(databaseStatuses) ? databaseStatuses : []);
  return PARCEL_STATUSES.filter((status) => !available.has(status));
}

module.exports = { PARCEL_STATUSES, canTransition, canDriverTransition, nextAdminStatuses, getMissingStatuses };

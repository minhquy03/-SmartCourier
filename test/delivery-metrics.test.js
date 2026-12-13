const test = require("node:test");
const assert = require("node:assert/strict");
const metrics = require("../delivery-metrics");

test("delayed metric uses overdue ETA for not-yet-delivered parcels and actual completion for delivered parcels", () => {
  const now = Date.parse("2026-12-13T12:00:00Z");
  const result = metrics.getDelayedDeliveryCount([
    { status: "Pending", estimatedDeliveryAt: "2026-12-13T10:00:00Z" },
    { status: "Out for Delivery", estimatedDeliveryAt: "2026-12-13T13:00:00Z" },
    { status: "Failed", estimatedDeliveryAt: "2026-12-13T09:00:00Z" },
    { status: "Delivered", estimatedDeliveryAt: "2026-12-13T09:00:00Z", deliveredAt: "2026-12-13T10:00:00Z" },
    { status: "Delivered", estimatedDeliveryAt: "2026-12-13T09:00:00Z", deliveredAt: "2026-12-13T08:00:00Z" },
    { status: "Delivered", estimatedDeliveryAt: "2026-12-13T09:00:00Z", deliveredAt: null },
    { status: "Pending", estimatedDeliveryAt: null }
  ], now);
  assert.deepEqual(result, { count: 2, eligible: 4 });
});

test("delayed metric is unavailable rather than zero when no eligible records have reliable ETA and completion data", () => {
  assert.deepEqual(metrics.getDelayedDeliveryCount([
    { status: "Delivered", estimatedDeliveryAt: "2026-12-10T10:00:00Z", deliveredAt: null },
    { status: "Pending", estimatedDeliveryAt: null }
  ], Date.parse("2026-12-13T12:00:00Z")), { count: null, eligible: 0 });
});

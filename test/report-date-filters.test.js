const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const deliveryMetrics = require("../delivery-metrics");

const source = fs.readFileSync(path.join(__dirname, "..", "dashboard.js"), "utf8");
const start = source.indexOf("function getLastRecordedEventTimestamp(");
const end = source.indexOf("function getReportMetrics(", start);
assert.notEqual(start, -1, "Report date helper functions should exist");
assert.notEqual(end, -1, "Report metrics marker should exist");

const context = {};
vm.runInNewContext(`${source.slice(start, end)}\nthis.helpers = { getLastRecordedEventTimestamp, getTrustedDeliveryTimestamp, isReportDateRangeValid, parcelMatchesReportDateRange };`, context);
const helpers = context.helpers;

test("only explicitly recorded valid timestamps are trusted; legacy and inferred entries are untrusted", () => {
    const parcel = { status: "Delivered", history: [
        { status: "Pending", time: "2026-04-01T08:00:00Z", isInferred: false },
        { status: "Delivered", time: "not a date", isInferred: false },
        { status: "Delivered", time: "2026-04-04T18:00:00Z", isInferred: true },
        { status: "Delivered", time: "2026-04-03T18:00:00Z" }
    ] };

    assert.equal(helpers.getLastRecordedEventTimestamp(parcel), Date.parse("2026-04-01T08:00:00Z"));
    assert.equal(helpers.getTrustedDeliveryTimestamp(parcel), null);
    assert.equal(helpers.getLastRecordedEventTimestamp({ history: [] }), null);
    assert.equal(helpers.getLastRecordedEventTimestamp({}), null);
});

test("date range includes the complete selected end day and excludes undated parcels only when filtering", () => {
    const parcelAtEndOfDay = { history: [{ time: "2026-04-03T23:59:59.999", isInferred: false }] };
    const parcelBeforeRange = { history: [{ time: "2026-03-31T23:59:59.999", isInferred: false }] };
    const undatedParcel = { history: [] };
    const unverifiedParcel = { history: [{ time: "2026-04-03T12:00:00Z" }] };

    assert.equal(helpers.parcelMatchesReportDateRange(parcelAtEndOfDay, "2026-04-01", "2026-04-03"), true);
    assert.equal(helpers.parcelMatchesReportDateRange(parcelBeforeRange, "2026-04-01", "2026-04-03"), false);
    assert.equal(helpers.parcelMatchesReportDateRange(undatedParcel, "2026-04-01", ""), false);
    assert.equal(helpers.parcelMatchesReportDateRange(unverifiedParcel, "2026-04-01", "2026-04-03"), false);
    assert.equal(helpers.parcelMatchesReportDateRange(undatedParcel, "", ""), true);
});

test("invalid ranges are detected and never treated as matching parcels", () => {
    const datedParcel = { history: [{ time: "2026-04-02T12:00:00Z", isInferred: false }] };

    assert.equal(helpers.isReportDateRangeValid("2026-04-03", "2026-04-01"), false);
    assert.equal(helpers.isReportDateRangeValid("2026-04-01", "2026-04-03"), true);
    assert.equal(helpers.isReportDateRangeValid("2026-04-01", ""), true);
    assert.equal(helpers.parcelMatchesReportDateRange(datedParcel, "invalid", ""), false);
});

test("report search, status, driver, and date filters compose over the same parcel list", () => {
    const start = source.indexOf("function getFilteredReportParcels(");
    const end = source.indexOf("function getReportMetrics(", start);
    const values = {
        reportSearch: { value: "busan" },
        reportStatusFilter: { value: "Delivered" },
        reportDriverFilter: { value: "driver-a" },
        reportDateFrom: { value: "2026-04-01" },
        reportDateTo: { value: "2026-04-03" }
    };
    const reportContext = {
        document: { getElementById: id => values[id] },
        drivers: [{ id: "driver-a", name: "Rahim" }, { id: "driver-b", name: "Karim" }],
        parcels: [
            { id: "SC1001", customer: "Nusrat", destination: "Busan", driver: "Rahim", status: "Delivered", history: [{ time: "2026-04-03T10:00:00Z", isInferred: false }] },
            { id: "SC1002", customer: "Nusrat", destination: "Busan", driver: "Rahim", status: "Pending", history: [{ time: "2026-04-03T10:00:00Z", isInferred: false }] },
            { id: "SC1003", customer: "Nusrat", destination: "Busan", driver: "Karim", status: "Delivered", history: [{ time: "2026-04-03T10:00:00Z", isInferred: false }] },
            { id: "SC1004", customer: "Nusrat", destination: "Busan", driver: "Rahim", status: "Delivered", history: [{ time: "2026-04-03T10:00:00Z", isInferred: true }] }
        ]
    };
    vm.runInNewContext(`${source.slice(start, end)}\nthis.filter = getFilteredReportParcels;`, reportContext);

    assert.deepEqual(Array.from(reportContext.filter(), parcel => parcel.id), ["SC1001"]);
});

test("report outcomes count only Delivered and Failed in the success-rate denominator", () => {
    const start = source.indexOf("function getReportMetrics(");
    const end = source.indexOf("function renderReportChart(", start);
    const metricsContext = { SmartCourierMetrics: deliveryMetrics };
    vm.runInNewContext(`${source.slice(start, end)}\nthis.calculate = getReportMetrics;`, metricsContext);
    const metrics = metricsContext.calculate([
        { status: "Delivered" },
        { status: "Delivered" },
        { status: "Failed" },
        { status: "Pending" },
        { status: "Out for Delivery" }
    ]);
    const unresolvedOnly = metricsContext.calculate([{ status: "Pending" }, { status: "Out for Delivery" }]);

    assert.equal(metrics.total, 5);
    assert.equal(metrics.delivered, 2);
    assert.equal(metrics.failed, 1);
    assert.equal(metrics.resolved, 3);
    assert.equal(metrics.successRate, 2 / 3 * 100);
    assert.equal(unresolvedOnly.successRate, null);
});

test("report CSV cells quote delimiters and neutralize spreadsheet formulas", () => {
    const start = source.indexOf("function toCsvCell(");
    const end = source.indexOf("function exportFilteredReportCsv(", start);
    const csvContext = {};
    vm.runInNewContext(`${source.slice(start, end)}\nthis.cell = toCsvCell;`, csvContext);

    assert.equal(csvContext.cell('Recipient, "Example"'), '"Recipient, ""Example"""');
    assert.equal(csvContext.cell("=HYPERLINK(\"https://example.invalid\")"), '"\'=HYPERLINK(""https://example.invalid"")"');
    assert.equal(csvContext.cell(null), '""');
});

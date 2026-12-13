const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dashboardSource = fs.readFileSync(path.join(__dirname, "..", "dashboard.js"), "utf8");

function evaluateDashboard(startMarker, endMarker, globals, exportsExpression) {
    const start = dashboardSource.indexOf(startMarker);
    const end = dashboardSource.indexOf(endMarker, start);
    assert.notEqual(start, -1, `Missing source marker: ${startMarker}`);
    assert.notEqual(end, -1, `Missing source marker: ${endMarker}`);
    const context = globals;
    vm.runInNewContext(`${dashboardSource.slice(start, end)}\nthis.exports = ${exportsExpression};`, context);
    return context.exports;
}

function getHistoryFunctions() {
    return evaluateDashboard(
        "function getCustomerHistoryEntries(",
        "function renderCustomerRatingSection(",
        {},
        "{ getCustomerHistoryEntries }"
    );
}

test("missing history is initialized once with inferred entries and no fabricated timestamps", () => {
    const parcels = [{ id: "SC1001", driver: "Rahim", status: "Delivered" }];
    let saves = 0;
    const functions = evaluateDashboard(
        "function initializeParcelHistory(",
        "function updateParcelStatus(",
        { parcels, saveParcels: () => { saves += 1; } },
        "{ initializeParcelHistory }"
    );

    functions.initializeParcelHistory();
    const firstHistory = JSON.stringify(parcels[0].history);
    assert.deepEqual(Array.from(parcels[0].history, event => event.status), [
        "Parcel Registered", "Driver Assigned", "Out for Delivery", "Delivered"
    ]);
    assert.ok(parcels[0].history.every(event => event.isInferred === true));
    assert.ok(parcels[0].history.every(event => !Object.hasOwn(event, "time")));
    assert.equal(saves, 1);

    functions.initializeParcelHistory();
    assert.equal(JSON.stringify(parcels[0].history), firstHistory);
    assert.equal(saves, 1);
});

test("existing unmarked history remains byte-for-byte equivalent and is treated as unverified", () => {
    const history = [{ status: "Delivered", time: "2026-01-01T10:00:00Z" }];
    const parcel = { id: "SC1002", driver: "Not Assigned", status: "Delivered", history };
    let saves = 0;
    const functions = evaluateDashboard(
        "function initializeParcelHistory(",
        "function updateParcelStatus(",
        { parcels: [parcel], saveParcels: () => { saves += 1; } },
        "{ initializeParcelHistory }"
    );

    functions.initializeParcelHistory();

    assert.equal(parcel.history, history);
    assert.equal(JSON.stringify(parcel.history), '[{"status":"Delivered","time":"2026-01-01T10:00:00Z"}]');
    assert.equal(saves, 0);
});

test("real status updates create explicitly recorded timestamps even when old history is absent", () => {
    const parcel = { status: "Pending" };
    const functions = evaluateDashboard(
        "function updateParcelStatus(",
        "function renderDispatcher(",
        { refreshDashboard() {} },
        "{ updateParcelStatus }"
    );

    functions.updateParcelStatus(parcel, "Delivered");

    assert.equal(parcel.history.length, 1);
    assert.equal(parcel.history[0].status, "Delivered");
    assert.equal(parcel.history[0].isInferred, false);
    assert.ok(Number.isFinite(Date.parse(parcel.history[0].time)));
});

test("customer timeline hides inferred events and never presents legacy timestamps as verified", () => {
    const { getCustomerHistoryEntries } = getHistoryFunctions();
    const events = getCustomerHistoryEntries({ history: [
        { status: "Delivered", time: "2026-04-04T12:00:00Z", isInferred: true },
        { status: "Pending", time: "2026-04-01T08:00:00Z" },
        { status: "Delivered", time: "2026-04-03T18:00:00Z", isInferred: false }
    ] });

    assert.deepEqual(Array.from(events, event => event.label), ["Delivered", "Pending"]);
    assert.equal(events[0].formattedDate, new Date("2026-04-03T18:00:00Z").toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }));
    assert.equal(events[1].formattedDate, "Date not verified");
    assert.equal(events[1].time, "");
});

test("report and actual-delivery timestamps use genuine events only, including mixed histories", () => {
    const start = dashboardSource.indexOf("function getLastRecordedEventTimestamp(");
    const end = dashboardSource.indexOf("function isReportDateRangeValid(", start);
    const context = {};
    vm.runInNewContext(`${dashboardSource.slice(start, end)}\nthis.exports = { getLastRecordedEventTimestamp, getTrustedDeliveryTimestamp };`, context);
    const parcel = { status: "Delivered", history: [
        { status: "Pending", time: "2026-04-01T08:00:00Z", isInferred: false },
        { status: "Delivered", time: "2026-04-02T08:00:00Z", isInferred: false },
        { status: "Delivered", time: "2026-04-03T08:00:00Z", isInferred: true },
        { status: "Failed", time: "2026-04-04T08:00:00Z" }
    ] };

    assert.equal(context.exports.getLastRecordedEventTimestamp(parcel), Date.parse("2026-04-02T08:00:00Z"));
    assert.equal(context.exports.getTrustedDeliveryTimestamp(parcel), Date.parse("2026-04-02T08:00:00Z"));
    assert.equal(context.exports.getTrustedDeliveryTimestamp({ ...parcel, status: "Failed" }), null);
});

test("untrusted and inferred timestamps cannot match an active report date range", () => {
    const start = dashboardSource.indexOf("function getLastRecordedEventTimestamp(");
    const end = dashboardSource.indexOf("function getReportMetrics(", start);
    const context = {};
    vm.runInNewContext(`${dashboardSource.slice(start, end)}\nthis.filter = parcelMatchesReportDateRange;`, context);

    assert.equal(context.filter({ history: [{ time: "2026-04-02T12:00:00Z" }] }, "2026-04-01", "2026-04-03"), false);
    assert.equal(context.filter({ history: [{ time: "2026-04-02T12:00:00Z", isInferred: true }] }, "2026-04-01", "2026-04-03"), false);
    assert.equal(context.filter({ history: [{ time: "2026-04-02T12:00:00Z", isInferred: false }] }, "2026-04-01", "2026-04-03"), true);
});

test("backend import flags unverified history in preview and does not treat it as a trusted event", () => {
    process.env.DATABASE_URL ||= "postgres://smartcourier:test@127.0.0.1:5432/smartcourier";
    const api = require("../server/routes/api");
    const source = {
        drivers: [],
        parcels: [{ id: "SC1003", customer: "Customer", phone: "010-0000-0000", destination: "Seoul", driver: "Not Assigned", status: "Delivered", history: [
            { status: "Delivered", time: "2026-04-03T10:00:00Z" },
            { status: "Delivered", time: "2026-04-04T10:00:00Z", isInferred: true },
            { status: "Delivered", time: "2026-04-02T10:00:00Z", isInferred: false }
        ] }]
    };
    const preview = api.inspectLocalStoragePayload(source);

    assert.equal(preview.canImport, true);
    assert.equal(preview.unverifiedHistoryCount, 2);
    assert.equal(preview.warnings.length, 2);
    assert.equal(api.isTrustedHistoryEvent(source.parcels[0].history[0]), false);
    assert.equal(api.isTrustedHistoryEvent(source.parcels[0].history[1]), false);
    assert.equal(api.isTrustedHistoryEvent(source.parcels[0].history[2]), true);
    assert.match(api.getUnverifiedHistoryDescription(source.parcels[0].history[0]), /original event time is not trusted/);
});

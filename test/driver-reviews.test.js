const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const dashboardSource = fs.readFileSync(path.join(__dirname, "..", "dashboard.js"), "utf8");

function loadSourceFunctions(startMarker, endMarker, context, exportExpression) {
    const start = dashboardSource.indexOf(startMarker);
    const end = dashboardSource.indexOf(endMarker, start);
    assert.notEqual(start, -1, `Missing dashboard source marker: ${startMarker}`);
    assert.notEqual(end, -1, `Missing dashboard source marker: ${endMarker}`);
    vm.runInNewContext(
        `${dashboardSource.slice(start, end)}\nthis.testExports = ${exportExpression};`,
        context
    );
    return context.testExports;
}

function createRating({ id, parcelId, driverId, value, feedback = "", submittedAt }) {
    return {
        id,
        parcelId,
        driverId,
        driverName: driverId === "driver-a" ? "Driver A" : "Driver B",
        value,
        feedback,
        submittedAt
    };
}

function getReviewFunctions(ratings, ratingStorageAvailable = true) {
    const context = {
        ratings,
        ratingStorageAvailable,
        escapeHTML(value) {
            return String(value).replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]);
        }
    };
    return loadSourceFunctions(
        "function getDriverReviews(",
        "function syncDriverSelects(",
        context,
        "{ getDriverReviews, getDriverRatingSummary, hasParcelRating, renderDriverReviews }"
    );
}

test("reviews are filtered by stable driver ID, newest first, and keep their parcel and feedback", () => {
    const ratings = [
        createRating({ id: "r-old", parcelId: "SC1001", driverId: "driver-a", value: 5, feedback: "Packed safely", submittedAt: "2026-06-01T10:00:00.000Z" }),
        createRating({ id: "r-other", parcelId: "SC2001", driverId: "driver-b", value: 2, feedback: "Other driver review", submittedAt: "2026-06-03T10:00:00.000Z" }),
        createRating({ id: "r-new", parcelId: "SC1002", driverId: "driver-a", value: 3, submittedAt: "2026-06-04T10:00:00.000Z" })
    ];
    const helpers = getReviewFunctions(ratings);
    const reviews = [...helpers.getDriverReviews({ id: "driver-a" })];

    assert.deepEqual(reviews.map(review => review.id), ["r-new", "r-old"]);
    assert.ok(reviews.every(review => review.driverId === "driver-a"));
    assert.equal(reviews[1].parcelId, "SC1001");
    assert.equal(reviews[1].feedback, "Packed safely");
});

test("average and count use the selected driver's unchanged rating values", () => {
    const ratings = [
        createRating({ id: "r1", parcelId: "SC1001", driverId: "driver-a", value: 5, submittedAt: "2026-06-01T10:00:00.000Z" }),
        createRating({ id: "r2", parcelId: "SC1002", driverId: "driver-a", value: 3, submittedAt: "2026-06-02T10:00:00.000Z" }),
        createRating({ id: "r3", parcelId: "SC2001", driverId: "driver-b", value: 1, submittedAt: "2026-06-03T10:00:00.000Z" })
    ];
    const helpers = getReviewFunctions(ratings);
    const summary = helpers.getDriverRatingSummary({ id: "driver-a" });
    const noReviews = helpers.getDriverRatingSummary({ id: "driver-c" });

    assert.equal(summary.average, 4);
    assert.equal(summary.count, 2);
    assert.equal(summary.unavailable, false);
    assert.equal(noReviews.average, null);
    assert.equal(noReviews.count, 0);
});

test("review rendering shows stars, tracking ID, timestamp and escaped written feedback", () => {
    const ratings = [createRating({
        id: "r1",
        parcelId: "SC1001",
        driverId: "driver-a",
        value: 5,
        feedback: "<script>not markup</script>",
        submittedAt: "2026-06-02T10:00:00.000Z"
    })];
    const html = getReviewFunctions(ratings).renderDriverReviews({ id: "driver-a" });

    assert.match(html, /aria-label="5 out of 5 stars"/);
    assert.match(html, /Tracking ID <span>SC1001<\/span>/);
    assert.match(html, /datetime="2026-06-02T10:00:00\.000Z"/);
    assert.match(html, /&lt;script&gt;not markup&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>/);
});

test("empty feedback renders no invented comment and drivers without reviews get the requested empty state", () => {
    const ratings = [createRating({
        id: "r1",
        parcelId: "SC1001",
        driverId: "driver-a",
        value: 4,
        feedback: "   ",
        submittedAt: "2026-06-02T10:00:00.000Z"
    })];
    const helpers = getReviewFunctions(ratings);
    const reviewHTML = helpers.renderDriverReviews({ id: "driver-a" });
    const emptyHTML = helpers.renderDriverReviews({ id: "driver-c" });

    assert.match(reviewHTML, /4 out of 5 stars/);
    assert.match(reviewHTML, /SC1001/);
    assert.doesNotMatch(reviewHTML, /driver-review-feedback|No written feedback/);
    assert.match(emptyHTML, /No reviews yet\./);
});

test("unreadable saved ratings are not misreported as an empty review list", () => {
    const html = getReviewFunctions([], false).renderDriverReviews({ id: "driver-a" });
    assert.match(html, /reviews are unavailable because saved ratings could not be read/i);
    assert.doesNotMatch(html, /No reviews yet\./);
});

test("parcel rating duplicate guard remains case-insensitive", () => {
    const ratings = [createRating({
        id: "r1",
        parcelId: "SC1001",
        driverId: "driver-a",
        value: 5,
        submittedAt: "2026-06-02T10:00:00.000Z"
    })];
    const helpers = getReviewFunctions(ratings);

    assert.equal(helpers.hasParcelRating("sc1001"), true);
    assert.equal(helpers.hasParcelRating("SC9999"), false);
});

test("existing saveRatings writes the complete rating record to the same storage key", () => {
    const ratings = [createRating({
        id: "r1",
        parcelId: "SC1001",
        driverId: "driver-a",
        value: 5,
        feedback: "Good handoff",
        submittedAt: "2026-06-02T10:00:00.000Z"
    })];
    const writes = [];
    const context = {
        ratings,
        ratingStorageAvailable: true,
        ratingPersistenceWarningShown: false,
        RATING_STORAGE_KEY: "smartCourierRatings",
        localStorage: { setItem: (key, value) => writes.push([key, value]) },
        showToast() {}
    };
    const { saveRatings } = loadSourceFunctions(
        "function saveRatings()",
        "function saveDrivers()",
        context,
        "{ saveRatings }"
    );

    assert.equal(saveRatings(), true);
    assert.equal(writes.length, 1);
    assert.equal(writes[0][0], "smartCourierRatings");
    assert.deepEqual(JSON.parse(writes[0][1]), ratings);
});

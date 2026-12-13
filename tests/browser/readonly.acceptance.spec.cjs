const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const screenshots = path.resolve(__dirname, "../../qa-artifacts/playwright-acceptance-20261213/screenshots");
const diagnosticsDirectory = path.resolve(__dirname, "../../qa-artifacts/playwright-acceptance-20261213/diagnostics");
const diagnosticsByTest = new WeakMap();
const pagesByTest = new WeakMap();
const navigation = [
    ["dashboard", "Dashboard", "#dashboardPage"],
    ["parcels", "Parcel Management", "#parcelsPage"],
    ["dispatcher", "Dispatcher", "#dispatcherPage"],
    ["drivers", "Driver Management", "#driversPage"],
    ["tracking", "Customer Tracking", "#trackingPage"],
    ["reports", "Delivery Reports", "#reportsPage"]
];

function sanitize(value) {
    return String(value || "").replace(/[A-Za-z0-9_-]{43}/g, "[redacted-token]");
}

function safeRequestLocation(url) {
    try {
        const parsed = new URL(url);
        return { origin: parsed.origin, path: sanitize(parsed.pathname) };
    } catch {
        return { origin: "[unknown-origin]", path: "[invalid-url]" };
    }
}

function watchPage(page, records) {
    page.on("console", message => {
        if (message.type() === "error") records.consoleErrors.push({
            message: sanitize(message.text()),
            source: safeRequestLocation(message.location().url)
        });
    });
    page.on("pageerror", error => records.pageErrors.push(sanitize(error.message)));
    page.on("requestfailed", request => {
        const errorText = request.failure()?.errorText || "request failed";
        if (!/ERR_ABORTED|cancelled/i.test(errorText)) {
            records.failedRequests.push({ method: request.method(), ...safeRequestLocation(request.url()), error: sanitize(errorText) });
        }
    });
    page.on("response", response => {
        if (response.status() >= 400) {
            records.httpErrors.push({ status: response.status(), ...safeRequestLocation(response.url()) });
        }
    });
}

test.beforeEach(async ({ page }, testInfo) => {
    const records = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [] };
    diagnosticsByTest.set(testInfo, records);
    pagesByTest.set(testInfo, [page]);
    watchPage(page, records);
});

test.afterEach(async ({}, testInfo) => {
    const records = diagnosticsByTest.get(testInfo) || {};
    fs.mkdirSync(diagnosticsDirectory, { recursive: true });
    const diagnosticName = testInfo.title.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 90);
    fs.writeFileSync(path.join(diagnosticsDirectory, `${diagnosticName}.json`), JSON.stringify(records, null, 2));
    await testInfo.attach("browser-diagnostics-redacted", {
        body: Buffer.from(JSON.stringify(records, null, 2)),
        contentType: "application/json"
    });
});

async function loginAsAdmin(page) {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;
    test.skip(!email || !password, "Configured local Admin credentials are unavailable to this execution environment.");

    await page.goto("/admin/login");
    await page.locator("#adminEmail").fill(email);
    await page.locator("#adminPassword").fill(password);
    await page.locator("#loginSubmit").click();
    await expect(page.locator("#dashboardPage")).toBeVisible();
    await expect(page.locator("#pageTitle")).toHaveText("Dashboard");
}

async function saveScreenshot(page, name) {
    fs.mkdirSync(screenshots, { recursive: true });
    await page.screenshot({
        path: path.join(screenshots, name),
        mask: [page.locator("table")],
        maskColor: "#52627A",
        animations: "disabled"
    });
}

function assertNoBrowserFailures(testInfo) {
    const records = diagnosticsByTest.get(testInfo);
    expect(records.consoleErrors, "browser console errors").toEqual([]);
    expect(records.pageErrors, "uncaught page errors").toEqual([]);
    expect(records.failedRequests, "failed network requests").toEqual([]);
    expect(records.httpErrors, "HTTP error responses").toEqual([]);
}

test("Admin route protection, login, logout, and protected-route redirect", async ({ page }, testInfo) => {
    await page.goto("/admin/reports");
    await expect(page.locator("#loginTitle")).toBeVisible();
    await loginAsAdmin(page);

    await page.locator("#logoutButton").click();
    await expect(page.locator("#loginTitle")).toBeVisible();
    await page.goto("/admin/dispatcher");
    await expect(page.locator("#loginTitle")).toBeVisible();
    assertNoBrowserFailures(testInfo);
});

for (const [width, height, label] of [
    [1440, 900, "desktop"],
    [1024, 768, "tablet"],
    [390, 844, "mobile"]
]) {
    test(`Admin navigation and page overflow at ${label} (${width}x${height})`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height });
        await loginAsAdmin(page);

        await saveScreenshot(page, `admin-dashboard-${label}.png`);
        for (const [key, title, section] of navigation) {
            const button = page.locator(`[data-page="${key}"]`);
            if (width < 1200) {
                await page.locator("#menuToggle").click();
                await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "true");
            }
            await button.click();
            await expect(page.locator("#pageTitle")).toHaveText(title);
            await expect(page.locator(section)).toBeVisible();
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
            expect(overflow, `page-level horizontal overflow on ${title}`).toBe(false);
            if (key === "reports") await saveScreenshot(page, `admin-reports-${label}.png`);
        }

        if (width < 1200) {
            await page.locator("#menuToggle").click();
            await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "true");
            await page.keyboard.press("Escape");
            await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "false");
            await expect(page.locator("#menuToggle")).toBeFocused();
        }
        assertNoBrowserFailures(testInfo);
    });
}

test("public tracking link for an existing parcel opens without an Admin cookie", async ({ page, browser }, testInfo) => {
    await loginAsAdmin(page);
    const parcel = await page.evaluate(async () => {
        const response = await fetch("/api/parcels", { credentials: "same-origin", headers: { Accept: "application/json" } });
        if (!response.ok) return null;
        const payload = await response.json();
        return (payload.data || []).find(item => item.publicTrackingPath)?.publicTrackingPath || null;
    });
    expect(typeof parcel).toBe("string");
    expect(/^\/track\/[A-Za-z0-9_-]{43}$/.test(parcel)).toBe(true);

    const customerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const customerPage = await customerContext.newPage();
    const records = diagnosticsByTest.get(testInfo);
    pagesByTest.get(testInfo).push(customerPage);
    watchPage(customerPage, records);
    await customerPage.goto(parcel);
    await expect(customerPage.locator(".customer-status-pill")).toBeVisible();
    await expect(customerPage.locator("#customerResult")).toContainText("Tracking reference");
    await expect(customerPage.locator("#customerResult")).not.toContainText("010-");
    await expect(customerPage.locator("#customerResult")).not.toContainText("Internal");

    await customerPage.goto("/track");
    await expect(customerPage.locator("#customerTitle")).toBeVisible();
    await saveScreenshot(customerPage, "customer-tracking-public-empty-state.png");
    await customerContext.close();
    assertNoBrowserFailures(testInfo);
});

test.describe("Write scenarios (require a separate disposable QA database)", () => {
    test.skip(true, "BLOCKED: the configured role lacks CREATEDB and writes to the existing development database are prohibited.");
    test("Scenario 1: parcel creation, status progression, assignment, and notification deduplication", async () => {});
    test("Scenario 2: failed delivery, proof, customer-safe projection, and report", async () => {});
    test("Scenario 3: manifest import, invalid rows, existing-history preservation, and tracking links", async () => {});
});

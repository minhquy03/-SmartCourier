# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: readonly.acceptance.spec.cjs >> public tracking link for an existing parcel opens without an Admin cookie
- Location: tests\browser\readonly.acceptance.spec.cjs:148:1

# Error details

```
Error: browser console errors

expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 93

- Array []
+ Array [
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://fonts.googleapis.com",
+       "path": "/css2",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/chart.js",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://fonts.googleapis.com",
+       "path": "/css2",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://fonts.googleapis.com",
+       "path": "/css2",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://cdn.jsdelivr.net",
+       "path": "/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
+     },
+   },
+   Object {
+     "message": "Failed to load resource: net::ERR_NETWORK_ACCESS_DENIED",
+     "source": Object {
+       "origin": "https://fonts.googleapis.com",
+       "path": "/css2",
+     },
+   },
+ ]
```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - link "Skip to main content" [ref=f1e2] [cursor=pointer]:
    - /url: "#mainContent"
  - generic [ref=f1e3]:
    - complementary "Primary navigation" [ref=f1e4]:
      - generic [ref=f1e7]:
        - heading "SmartCourier" [level=4] [ref=f1e8]
        - text: CLOUD SYSTEM
      - generic [ref=f1e9]: MAIN MENU
      - navigation "Main navigation" [ref=f1e10]:
        - button "Dashboard" [ref=f1e11] [cursor=pointer]
        - button "Parcel Management" [ref=f1e13] [cursor=pointer]
        - button "Dispatcher" [ref=f1e15] [cursor=pointer]
        - button "Driver Management" [ref=f1e17] [cursor=pointer]
        - button "Customer Tracking" [ref=f1e19] [cursor=pointer]
        - button "Delivery Reports" [ref=f1e21] [cursor=pointer]
      - generic [ref=f1e24]:
        - generic [ref=f1e25]: A
        - generic [ref=f1e26]:
          - strong [ref=f1e27]: Admin User
          - text: Administrator
    - main [ref=f1e28]:
      - generic [ref=f1e29]:
        - generic [ref=f1e31]:
          - heading "Dashboard" [level=1] [ref=f1e32]
          - text: Welcome back, Admin!
        - generic [ref=f1e33]:
          - generic [ref=f1e34]: Dec 13, 2026
          - generic [ref=f1e36]: Demo data
          - generic [ref=f1e38]: A
          - button "Sign out of Admin Portal" [ref=f1e39] [cursor=pointer]:
            - generic [ref=f1e40]: Sign out
      - region "Dashboard Overview" [ref=f1e41]:
        - generic [ref=f1e42]:
          - generic [ref=f1e43]:
            - heading "Dashboard Overview" [level=2] [ref=f1e44]
            - paragraph [ref=f1e45]: Monitor your delivery operations and current parcel status.
          - group "Dashboard quick actions" [ref=f1e46]:
            - button "Assign Driver" [ref=f1e47] [cursor=pointer]
            - button "Create Parcel" [ref=f1e48] [cursor=pointer]
        - group "Delivery metrics" [ref=f1e49]:
          - article [ref=f1e51]:
            - generic [ref=f1e52]: Total Deliveries
            - paragraph [ref=f1e55]: "2"
            - paragraph [ref=f1e56]: All parcel records
          - article [ref=f1e58]:
            - generic [ref=f1e59]: Delivered Orders
            - paragraph [ref=f1e62]: "0"
            - paragraph [ref=f1e63]: Successfully completed
          - article [ref=f1e65]:
            - generic [ref=f1e66]: Failed Deliveries
            - paragraph [ref=f1e69]: "0"
            - paragraph [ref=f1e70]: Marked as failed
          - article [ref=f1e72]:
            - generic [ref=f1e73]: Delayed Deliveries
            - paragraph [ref=f1e76]: —
            - paragraph [ref=f1e77]: ETA data is not available
        - generic [ref=f1e78]:
          - article [ref=f1e80]:
            - generic [ref=f1e81]:
              - generic [ref=f1e82]:
                - heading "Delivery Status Distribution" [level=3] [ref=f1e83]
                - paragraph [ref=f1e84]: Current parcel records by status
              - generic [ref=f1e85]: Current data
            - img "Delivery status distribution chart" [ref=f1e87]
            - paragraph [ref=f1e88]: "Delivered: 0. Pending: 2. Out for Delivery: 0. Failed: 0."
          - article [ref=f1e90]:
            - generic [ref=f1e92]:
              - heading "Delivery Success Rate" [level=3] [ref=f1e93]
              - paragraph [ref=f1e94]: Based on completed delivery outcomes
            - paragraph [ref=f1e96]: —
            - paragraph [ref=f1e97]: No completed delivery outcomes yet.
            - group "Success rate calculation" [ref=f1e98]:
              - generic [ref=f1e99]:
                - generic [ref=f1e100]: Delivered
                - strong [ref=f1e101]: "0"
              - generic [ref=f1e102]:
                - generic [ref=f1e103]: Failed
                - strong [ref=f1e104]: "0"
              - generic [ref=f1e105]:
                - generic [ref=f1e106]: Resolved total
                - strong [ref=f1e107]: "0"
            - paragraph [ref=f1e108]: Delivered ÷ (Delivered + Failed). Pending and Out for Delivery parcels are excluded.
        - article [ref=f1e109]:
          - generic [ref=f1e110]:
            - generic [ref=f1e111]:
              - heading "Recent Deliveries" [level=3] [ref=f1e112]
              - paragraph [ref=f1e113]: Latest parcel records, across all statuses
            - button "View All Parcels" [ref=f1e114] [cursor=pointer]
          - region "Recent deliveries" [ref=f1e115]:
            - table [ref=f1e116]:
              - rowgroup [ref=f1e117]:
                - row [ref=f1e118]:
                  - columnheader "Tracking ID" [ref=f1e119]
                  - columnheader "Recipient" [ref=f1e120]
                  - columnheader "Destination" [ref=f1e121]
                  - columnheader "Assigned Driver" [ref=f1e122]
                  - columnheader "Delivery Status" [ref=f1e123]
                  - columnheader "Actions" [ref=f1e124]
              - rowgroup [ref=f1e125]:
                - row [ref=f1e126]:
                  - cell "QA-TRACK-UNIQUE-001" [ref=f1e127]
                  - cell "Test Recipient" [ref=f1e128]
                  - cell "Incheon" [ref=f1e129]
                  - cell "Not Assigned" [ref=f1e130]
                  - cell "Pending" [ref=f1e131]
                  - cell [ref=f1e133]:
                    - button "Track parcel QA-TRACK-UNIQUE-001" [ref=f1e134] [cursor=pointer]: Track
                - row [ref=f1e135]:
                  - cell "QA-TRACK-UNIQUE-002" [ref=f1e136]
                  - cell "Test Recipient" [ref=f1e137]
                  - cell "Incheon" [ref=f1e138]
                  - cell "Not Assigned" [ref=f1e139]
                  - cell "Pending" [ref=f1e140]
                  - cell [ref=f1e142]:
                    - button "Track parcel QA-TRACK-UNIQUE-002" [ref=f1e143] [cursor=pointer]: Track
      - text: "* * * * *"
      - generic [ref=f1e144]: SmartCourier Cloud | Academic Project Prototype
  - text: "*"
  - generic "Notifications"
```

# Test source

```ts
  1   | const { test, expect } = require("@playwright/test");
  2   | const fs = require("node:fs");
  3   | const path = require("node:path");
  4   | 
  5   | const screenshots = path.resolve(__dirname, "../../qa-artifacts/playwright-acceptance-20261213/screenshots");
  6   | const diagnosticsDirectory = path.resolve(__dirname, "../../qa-artifacts/playwright-acceptance-20261213/diagnostics");
  7   | const diagnosticsByTest = new WeakMap();
  8   | const pagesByTest = new WeakMap();
  9   | const navigation = [
  10  |     ["dashboard", "Dashboard", "#dashboardPage"],
  11  |     ["parcels", "Parcel Management", "#parcelsPage"],
  12  |     ["dispatcher", "Dispatcher", "#dispatcherPage"],
  13  |     ["drivers", "Driver Management", "#driversPage"],
  14  |     ["tracking", "Customer Tracking", "#trackingPage"],
  15  |     ["reports", "Delivery Reports", "#reportsPage"]
  16  | ];
  17  | 
  18  | function sanitize(value) {
  19  |     return String(value || "").replace(/[A-Za-z0-9_-]{43}/g, "[redacted-token]");
  20  | }
  21  | 
  22  | function safeRequestLocation(url) {
  23  |     try {
  24  |         const parsed = new URL(url);
  25  |         return { origin: parsed.origin, path: sanitize(parsed.pathname) };
  26  |     } catch {
  27  |         return { origin: "[unknown-origin]", path: "[invalid-url]" };
  28  |     }
  29  | }
  30  | 
  31  | function watchPage(page, records) {
  32  |     page.on("console", message => {
  33  |         if (message.type() === "error") records.consoleErrors.push({
  34  |             message: sanitize(message.text()),
  35  |             source: safeRequestLocation(message.location().url)
  36  |         });
  37  |     });
  38  |     page.on("pageerror", error => records.pageErrors.push(sanitize(error.message)));
  39  |     page.on("requestfailed", request => {
  40  |         const errorText = request.failure()?.errorText || "request failed";
  41  |         if (!/ERR_ABORTED|cancelled/i.test(errorText)) {
  42  |             records.failedRequests.push({ method: request.method(), ...safeRequestLocation(request.url()), error: sanitize(errorText) });
  43  |         }
  44  |     });
  45  |     page.on("response", response => {
  46  |         if (response.status() >= 400) {
  47  |             records.httpErrors.push({ status: response.status(), ...safeRequestLocation(response.url()) });
  48  |         }
  49  |     });
  50  | }
  51  | 
  52  | test.beforeEach(async ({ page }, testInfo) => {
  53  |     const records = { consoleErrors: [], pageErrors: [], failedRequests: [], httpErrors: [] };
  54  |     diagnosticsByTest.set(testInfo, records);
  55  |     pagesByTest.set(testInfo, [page]);
  56  |     watchPage(page, records);
  57  | });
  58  | 
  59  | test.afterEach(async ({}, testInfo) => {
  60  |     const records = diagnosticsByTest.get(testInfo) || {};
  61  |     fs.mkdirSync(diagnosticsDirectory, { recursive: true });
  62  |     const diagnosticName = testInfo.title.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 90);
  63  |     fs.writeFileSync(path.join(diagnosticsDirectory, `${diagnosticName}.json`), JSON.stringify(records, null, 2));
  64  |     await testInfo.attach("browser-diagnostics-redacted", {
  65  |         body: Buffer.from(JSON.stringify(records, null, 2)),
  66  |         contentType: "application/json"
  67  |     });
  68  | });
  69  | 
  70  | async function loginAsAdmin(page) {
  71  |     const email = process.env.ADMIN_EMAIL;
  72  |     const password = process.env.ADMIN_PASSWORD;
  73  |     test.skip(!email || !password, "Configured local Admin credentials are unavailable to this execution environment.");
  74  | 
  75  |     await page.goto("/admin/login");
  76  |     await page.locator("#adminEmail").fill(email);
  77  |     await page.locator("#adminPassword").fill(password);
  78  |     await page.locator("#loginSubmit").click();
  79  |     await expect(page.locator("#dashboardPage")).toBeVisible();
  80  |     await expect(page.locator("#pageTitle")).toHaveText("Dashboard");
  81  | }
  82  | 
  83  | async function saveScreenshot(page, name) {
  84  |     fs.mkdirSync(screenshots, { recursive: true });
  85  |     await page.screenshot({
  86  |         path: path.join(screenshots, name),
  87  |         mask: [page.locator("table")],
  88  |         maskColor: "#52627A",
  89  |         animations: "disabled"
  90  |     });
  91  | }
  92  | 
  93  | function assertNoBrowserFailures(testInfo) {
  94  |     const records = diagnosticsByTest.get(testInfo);
> 95  |     expect(records.consoleErrors, "browser console errors").toEqual([]);
      |                                                             ^ Error: browser console errors
  96  |     expect(records.pageErrors, "uncaught page errors").toEqual([]);
  97  |     expect(records.failedRequests, "failed network requests").toEqual([]);
  98  |     expect(records.httpErrors, "HTTP error responses").toEqual([]);
  99  | }
  100 | 
  101 | test("Admin route protection, login, logout, and protected-route redirect", async ({ page }, testInfo) => {
  102 |     await page.goto("/admin/reports");
  103 |     await expect(page.locator("#loginTitle")).toBeVisible();
  104 |     await loginAsAdmin(page);
  105 | 
  106 |     await page.locator("#logoutButton").click();
  107 |     await expect(page.locator("#loginTitle")).toBeVisible();
  108 |     await page.goto("/admin/dispatcher");
  109 |     await expect(page.locator("#loginTitle")).toBeVisible();
  110 |     assertNoBrowserFailures(testInfo);
  111 | });
  112 | 
  113 | for (const [width, height, label] of [
  114 |     [1440, 900, "desktop"],
  115 |     [1024, 768, "tablet"],
  116 |     [390, 844, "mobile"]
  117 | ]) {
  118 |     test(`Admin navigation and page overflow at ${label} (${width}x${height})`, async ({ page }, testInfo) => {
  119 |         await page.setViewportSize({ width, height });
  120 |         await loginAsAdmin(page);
  121 | 
  122 |         await saveScreenshot(page, `admin-dashboard-${label}.png`);
  123 |         for (const [key, title, section] of navigation) {
  124 |             const button = page.locator(`[data-page="${key}"]`);
  125 |             if (width < 1200) {
  126 |                 await page.locator("#menuToggle").click();
  127 |                 await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "true");
  128 |             }
  129 |             await button.click();
  130 |             await expect(page.locator("#pageTitle")).toHaveText(title);
  131 |             await expect(page.locator(section)).toBeVisible();
  132 |             const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  133 |             expect(overflow, `page-level horizontal overflow on ${title}`).toBe(false);
  134 |             if (key === "reports") await saveScreenshot(page, `admin-reports-${label}.png`);
  135 |         }
  136 | 
  137 |         if (width < 1200) {
  138 |             await page.locator("#menuToggle").click();
  139 |             await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "true");
  140 |             await page.keyboard.press("Escape");
  141 |             await expect(page.locator("#menuToggle")).toHaveAttribute("aria-expanded", "false");
  142 |             await expect(page.locator("#menuToggle")).toBeFocused();
  143 |         }
  144 |         assertNoBrowserFailures(testInfo);
  145 |     });
  146 | }
  147 | 
  148 | test("public tracking link for an existing parcel opens without an Admin cookie", async ({ page, browser }, testInfo) => {
  149 |     await loginAsAdmin(page);
  150 |     const parcel = await page.evaluate(async () => {
  151 |         const response = await fetch("/api/parcels", { credentials: "same-origin", headers: { Accept: "application/json" } });
  152 |         if (!response.ok) return null;
  153 |         const payload = await response.json();
  154 |         return (payload.data || []).find(item => item.publicTrackingPath)?.publicTrackingPath || null;
  155 |     });
  156 |     expect(typeof parcel).toBe("string");
  157 |     expect(/^\/track\/[A-Za-z0-9_-]{43}$/.test(parcel)).toBe(true);
  158 | 
  159 |     const customerContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  160 |     const customerPage = await customerContext.newPage();
  161 |     const records = diagnosticsByTest.get(testInfo);
  162 |     pagesByTest.get(testInfo).push(customerPage);
  163 |     watchPage(customerPage, records);
  164 |     await customerPage.goto(parcel);
  165 |     await expect(customerPage.locator(".customer-status-pill")).toBeVisible();
  166 |     await expect(customerPage.locator("#customerResult")).toContainText("Tracking reference");
  167 |     await expect(customerPage.locator("#customerResult")).not.toContainText("010-");
  168 |     await expect(customerPage.locator("#customerResult")).not.toContainText("Internal");
  169 | 
  170 |     await customerPage.goto("/track");
  171 |     await expect(customerPage.locator("#customerTitle")).toBeVisible();
  172 |     await saveScreenshot(customerPage, "customer-tracking-public-empty-state.png");
  173 |     await customerContext.close();
  174 |     assertNoBrowserFailures(testInfo);
  175 | });
  176 | 
  177 | test.describe("Write scenarios (require a separate disposable QA database)", () => {
  178 |     test.skip(true, "BLOCKED: the configured role lacks CREATEDB and writes to the existing development database are prohibited.");
  179 |     test("Scenario 1: parcel creation, status progression, assignment, and notification deduplication", async () => {});
  180 |     test("Scenario 2: failed delivery, proof, customer-safe projection, and report", async () => {});
  181 |     test("Scenario 3: manifest import, invalid rows, existing-history preservation, and tracking links", async () => {});
  182 | });
  183 | 
```
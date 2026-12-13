# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: readonly.acceptance.spec.cjs >> Admin navigation and page overflow at tablet (1024x768)
- Location: tests\browser\readonly.acceptance.spec.cjs:118:5

# Error details

```
Error: browser console errors

expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 51

- Array []
+ Array [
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
+ ]
```

# Page snapshot

```yaml
- generic [ref=f1e1]:
  - link "Skip to main content" [ref=f1e2] [cursor=pointer]:
    - /url: "#mainContent"
  - generic [ref=f1e3]:
    - complementary [aria-hidden] [ref=f1e4]:
      - generic [ref=f1e5]:
        - generic [ref=f1e7]:
          - heading [level=4] [ref=f1e8]: SmartCourier
          - text: CLOUD SYSTEM
        - button [ref=f1e9] [cursor=pointer]
      - generic [ref=f1e10]: MAIN MENU
      - navigation [ref=f1e11]:
        - button [ref=f1e12] [cursor=pointer]:
          - generic [ref=f1e13]: Dashboard
        - button [ref=f1e14] [cursor=pointer]:
          - generic [ref=f1e15]: Parcel Management
        - button [ref=f1e16] [cursor=pointer]:
          - generic [ref=f1e17]: Dispatcher
        - button [ref=f1e18] [cursor=pointer]:
          - generic [ref=f1e19]: Driver Management
        - button [ref=f1e20] [cursor=pointer]:
          - generic [ref=f1e21]: Customer Tracking
        - button [ref=f1e22] [cursor=pointer]:
          - generic [ref=f1e23]: Delivery Reports
      - generic [ref=f1e25]:
        - generic [ref=f1e26]: A
        - generic [ref=f1e27]:
          - strong [ref=f1e28]: Admin User
          - text: Administrator
    - main [ref=f1e29]:
      - generic [ref=f1e30]:
        - generic [ref=f1e31]:
          - button "Open navigation menu" [active] [ref=f1e32] [cursor=pointer]
          - generic [ref=f1e33]:
            - heading "Delivery Reports" [level=1] [ref=f1e34]
            - text: Welcome back, Admin!
        - generic [ref=f1e35]:
          - generic [ref=f1e36]: Dec 13, 2026
          - generic [ref=f1e38]: Demo data
          - generic [ref=f1e40]: A
          - button "Sign out of Admin Portal" [ref=f1e41] [cursor=pointer]:
            - generic [ref=f1e42]: Sign out
      - text: "* * * * *"
      - region "Delivery Reports" [ref=f1e43]:
        - generic [ref=f1e44]:
          - generic [ref=f1e45]:
            - heading "Delivery Reports" [level=2] [ref=f1e46]
            - paragraph [ref=f1e47]: Monitor delivery results and driver performance.
          - generic [ref=f1e48]:
            - button "Export CSV" [ref=f1e49] [cursor=pointer]
            - button "Print Report" [ref=f1e50] [cursor=pointer]
        - generic "Filtered delivery metrics" [ref=f1e51]:
          - article [ref=f1e53]:
            - generic [ref=f1e54]: Total parcels
            - heading "2" [level=2] [ref=f1e56]
            - text: Matching current records
          - article [ref=f1e58]:
            - generic [ref=f1e59]: Delivered
            - heading "0" [level=2] [ref=f1e61]
            - text: Current status is Delivered
          - article [ref=f1e63]:
            - generic [ref=f1e64]: Failed
            - heading "0" [level=2] [ref=f1e66]
            - text: Current status is Failed
          - article [ref=f1e68]:
            - generic [ref=f1e69]: Delayed
            - heading "—" [level=2] [ref=f1e71]
            - text: No reliable ETA and completion data
          - article [ref=f1e73]:
            - generic [ref=f1e74]: Success rate
            - heading "—" [level=2] [ref=f1e76]
            - text: No completed delivery outcomes
        - region "Filter delivery reports" [ref=f1e77]:
          - generic [ref=f1e78]:
            - generic [ref=f1e79]:
              - generic [ref=f1e80]: Search reports
              - searchbox "Search reports" [ref=f1e81]
            - generic [ref=f1e82]:
              - generic [ref=f1e83]: Delivery status
              - combobox "Delivery status" [ref=f1e84]:
                - option "All statuses" [selected]
                - option "Pending"
                - option "Out for Delivery"
                - option "Delivered"
                - option "Failed"
            - generic [ref=f1e85]:
              - generic [ref=f1e86]: Driver
              - combobox "Driver" [ref=f1e87]:
                - option "All drivers" [selected]
                - option "Not assigned"
            - generic [ref=f1e88]:
              - generic [ref=f1e89]: Last event from
              - textbox "Last event from" [ref=f1e90]
            - generic [ref=f1e91]:
              - generic [ref=f1e92]: Last event to
              - textbox "Last event to" [ref=f1e93]
          - paragraph [ref=f1e94]: Date filters use the latest explicitly recorded event. Inferred and legacy-unverified history is excluded; parcels without a verified event date are excluded while either date is set.
          - generic [ref=f1e95]:
            - status [ref=f1e96]: 2 matching parcels
            - button "Clear filters" [ref=f1e97] [cursor=pointer]
        - generic [ref=f1e98]:
          - region "Parcel status distribution" [ref=f1e100]:
            - generic [ref=f1e102]:
              - heading "Parcel status distribution" [level=3] [ref=f1e103]
              - paragraph [ref=f1e104]: Current status among matching parcels
            - generic [ref=f1e105]: The status chart is unavailable because Chart.js did not load.
            - paragraph [ref=f1e106]: Delivery trends over time are unavailable because reliable parcel creation dates are not stored.
            - paragraph [ref=f1e107]: No parcel data matches the selected report filters.
          - region "Driver workload and outcomes" [ref=f1e109]:
            - generic [ref=f1e111]:
              - heading "Driver workload and outcomes" [level=3] [ref=f1e112]
              - paragraph [ref=f1e113]: Counts reflect the filtered parcel records
            - region "Driver workload and ratings" [ref=f1e114]:
              - table [ref=f1e115]:
                - rowgroup [ref=f1e116]:
                  - row [ref=f1e117]:
                    - columnheader "Driver" [ref=f1e118]
                    - columnheader "Assigned" [ref=f1e119]
                    - columnheader "Out for delivery" [ref=f1e120]
                    - columnheader "Delivered" [ref=f1e121]
                    - columnheader "Failed" [ref=f1e122]
                    - columnheader "Average rating" [ref=f1e123]
                    - columnheader "Reviews" [ref=f1e124]
                - rowgroup [ref=f1e125]:
                  - row [ref=f1e126]:
                    - cell "No driver profiles are available." [ref=f1e127]
        - region "Delivery report details" [ref=f1e129]:
          - generic [ref=f1e131]:
            - heading "Delivery report details" [level=3] [ref=f1e132]
            - paragraph [ref=f1e133]: Date filters use activity date. Scheduled and actual delivery timestamps are shown separately.
          - region "Delivery report details" [ref=f1e134]:
            - table [ref=f1e135]:
              - rowgroup [ref=f1e136]:
                - row [ref=f1e137]:
                  - columnheader "Tracking ID" [ref=f1e138]
                  - columnheader "Recipient" [ref=f1e139]
                  - columnheader "Destination" [ref=f1e140]
                  - columnheader "Driver" [ref=f1e141]
                  - columnheader "Status" [ref=f1e142]
                  - columnheader "Last activity" [ref=f1e143]
                  - columnheader "Estimated delivery" [ref=f1e144]
                  - columnheader "Delivered at" [ref=f1e145]
              - rowgroup [ref=f1e146]:
                - row [ref=f1e147]:
                  - cell "QA-TRACK-UNIQUE-002" [ref=f1e148]
                  - cell "Test Recipient" [ref=f1e149]
                  - cell "Incheon" [ref=f1e150]
                  - cell "Not Assigned" [ref=f1e151]
                  - cell "Pending" [ref=f1e152]
                  - cell "Dec 13, 2026, 12:26 AM" [ref=f1e154]
                  - cell "Not provided" [ref=f1e155]
                  - cell "Unverified / not delivered" [ref=f1e156]
                - row [ref=f1e157]:
                  - cell "QA-TRACK-UNIQUE-001" [ref=f1e158]
                  - cell "Test Recipient" [ref=f1e159]
                  - cell "Incheon" [ref=f1e160]
                  - cell "Not Assigned" [ref=f1e161]
                  - cell "Pending" [ref=f1e162]
                  - cell "Dec 13, 2026, 12:24 AM" [ref=f1e164]
                  - cell "Not provided" [ref=f1e165]
                  - cell "Unverified / not delivered" [ref=f1e166]
        - region "Notification history" [ref=f1e167]:
          - generic [ref=f1e168]:
            - generic [ref=f1e169]:
              - heading "Notification history" [level=3] [ref=f1e170]
              - paragraph [ref=f1e171]: These records are simulated for this project. No SMS or email is sent.
            - button "Refresh" [ref=f1e172] [cursor=pointer]
          - region "Simulated notification history" [ref=f1e173]:
            - table [ref=f1e174]:
              - rowgroup [ref=f1e175]:
                - row [ref=f1e176]:
                  - columnheader "Event" [ref=f1e177]
                  - columnheader "Tracking ID" [ref=f1e178]
                  - columnheader "Recipient" [ref=f1e179]
                  - columnheader "Message" [ref=f1e180]
                  - columnheader "Status" [ref=f1e181]
                  - columnheader "Created" [ref=f1e182]
              - rowgroup [ref=f1e183]:
                - row [ref=f1e184]:
                  - cell [ref=f1e185]:
                    - generic [ref=f1e186]:
                      - heading "No simulated notifications yet" [level=4] [ref=f1e187]
                      - paragraph [ref=f1e188]: Parcel event notices will appear here.
      - generic [ref=f1e189]: SmartCourier Cloud | Academic Project Prototype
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
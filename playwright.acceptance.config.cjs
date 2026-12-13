const path = require("node:path");

process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve(__dirname, ".playwright-browsers");
require("dotenv").config();

const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
    testDir: "./tests/browser",
    testMatch: "**/*.spec.cjs",
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: "list",
    outputDir: "qa-artifacts/playwright-acceptance-20261213/test-results",
    use: {
        baseURL: process.env.SMARTCOURIER_BASE_URL || "http://127.0.0.1:3000",
        browserName: "chromium",
        headless: true,
        trace: "off",
        video: "off",
        screenshot: "off",
        actionTimeout: 10_000,
        navigationTimeout: 15_000
    },
    timeout: 45_000
});

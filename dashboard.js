// ==========================================
// SMARTCOURIER CLOUD - DASHBOARD JAVASCRIPT
// ==========================================


// 1. INITIAL SAMPLE DATA

const backendApiEnabled = /^\/admin(?:\/|$)/.test(window.location.pathname);

const defaultParcels = [
    {
        id: "SC1001",
        customer: "Rahim Ahmed",
        phone: "010-0000-0001",
        destination: "Busan",
        driver: "Rahim",
        status: "Delivered"
    },
    {
        id: "SC1002",
        customer: "Karim Hasan",
        phone: "010-0000-0002",
        destination: "Seoul",
        driver: "Karim",
        status: "Pending"
    },
    {
        id: "SC1003",
        customer: "Sakib Islam",
        phone: "010-0000-0003",
        destination: "Daegu",
        driver: "Hasan",
        status: "Out for Delivery"
    },
    {
        id: "SC1004",
        customer: "Nusrat Jahan",
        phone: "010-0000-0004",
        destination: "Incheon",
        driver: "Rahim",
        status: "Failed"
    },
    {
        id: "SC1005",
        customer: "Tanvir Hossain",
        phone: "010-0000-0005",
        destination: "Daejeon",
        driver: "Karim",
        status: "Delivered"
    }
];


// 2. SAFE LOCAL DATA ACCESS
const PARCEL_STORAGE_KEY = "smartCourierParcels";
let storageAvailable = true;
let storageIssue = "";
let persistenceWarningShown = false;
let parcels = backendApiEnabled ? [] : defaultParcels;

function isValidParcelList(value) {
    return Array.isArray(value) && value.every(parcel =>
        parcel &&
        typeof parcel === "object" &&
        typeof parcel.id === "string" &&
        typeof parcel.customer === "string" &&
        typeof parcel.destination === "string" &&
        typeof parcel.driver === "string" &&
        typeof parcel.status === "string" &&
        (parcel.phone === undefined || typeof parcel.phone === "string") &&
        (parcel.history === undefined || Array.isArray(parcel.history))
    );
}

if (!backendApiEnabled) try {
    const savedParcels = localStorage.getItem(PARCEL_STORAGE_KEY);

    if (savedParcels !== null) {
        const parsedParcels = JSON.parse(savedParcels);

        if (!isValidParcelList(parsedParcels)) {
            throw new Error("Saved parcel data does not match the expected format.");
        }

        parcels = parsedParcels;
    }
} catch (error) {
    storageAvailable = false;
    storageIssue = error instanceof SyntaxError || error.message.includes("expected format")
        ? "Saved parcel data could not be read. It was left untouched; sample data is shown for this visit."
        : "Browser storage is unavailable. Parcel changes will stay in memory for this visit.";
}


// 2A. DRIVER PROFILES (kept separate from the existing parcel schema)
const DRIVER_STORAGE_KEY = "smartCourierDrivers";
const legacyDriverOptions = Array.from(document.getElementById("driverName").options)
    .filter(option => option.value && option.value !== "Not Assigned");
const legacyDrivers = legacyDriverOptions.map((option, index) => ({
    id: `legacy-driver-${index + 1}`,
    name: option.value.trim(),
    phone: ""
}));
let driverStorageAvailable = true;
let driverStorageIssue = "";
let driverPersistenceWarningShown = false;
let drivers = backendApiEnabled ? [] : legacyDrivers;

function isValidDriverList(value) {
    if (!Array.isArray(value)) return false;
    const names = new Set();
    const ids = new Set();
    return value.every(driver => {
        if (!driver || typeof driver !== "object" ||
            typeof driver.id !== "string" || !driver.id.trim() ||
            typeof driver.name !== "string" || !driver.name.trim() ||
            (driver.phone !== undefined && typeof driver.phone !== "string")) return false;
        const normalizedName = driver.name.trim().toLocaleLowerCase();
        if (names.has(normalizedName) || ids.has(driver.id)) return false;
        names.add(normalizedName);
        ids.add(driver.id);
        return true;
    });
}

if (!backendApiEnabled) try {
    const savedDrivers = localStorage.getItem(DRIVER_STORAGE_KEY);
    if (savedDrivers !== null) {
        const parsedDrivers = JSON.parse(savedDrivers);
        if (!isValidDriverList(parsedDrivers)) {
            throw new Error("Saved driver profiles do not match the expected format.");
        }
        drivers = parsedDrivers.map(driver => ({
            id: driver.id,
            name: driver.name.trim(),
            phone: driver.phone || ""
        }));
    } else {
        // Migrate only the three names already present in the existing driver selector.
        localStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(drivers));
    }
} catch (error) {
    driverStorageAvailable = false;
    driverStorageIssue = error instanceof SyntaxError || error.message.includes("expected format")
        ? "Saved driver profiles could not be read. They were left untouched; the existing driver list is shown for this visit."
        : "Browser storage is unavailable. Driver profile changes will stay in memory for this visit.";
}

const RATING_STORAGE_KEY = "smartCourierRatings";
let ratingStorageAvailable = true;
let ratingStorageIssue = "";
let ratingPersistenceWarningShown = false;
let ratings = [];
let backendUser = null;

async function apiRequest(url, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    headers.set("Accept", "application/json");
    const response = await fetch(url, { ...options, headers, credentials: "same-origin" });
    if (response.status === 204) return null;
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error?.message || `Request failed (${response.status}).`);
    return payload.data;
}

function mapApiParcel(parcel) {
    return {
        id: parcel.trackingId || parcel.id,
        customer: parcel.recipient || parcel.customer,
        phone: parcel.phone || "",
        destination: parcel.destination,
        driver: parcel.driver || "Not Assigned",
        driverId: parcel.driverId || null,
        status: parcel.status,
        updatedAt: parcel.updatedAt,
        createdAt: parcel.createdAt,
        estimatedDeliveryAt: parcel.estimatedDeliveryAt || null,
        deliveredAt: parcel.deliveredAt || null,
        history: Array.isArray(parcel.history) ? parcel.history : [],
        publicTrackingPath: parcel.publicTrackingPath || "",
        failureReason: parcel.failureReason || "",
        failureCustomerNote: parcel.failureCustomerNote || "",
        failedAttemptAt: parcel.failedAttemptAt || null
    };
}

function toDateTimeLocalValue(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.valueOf())) return "";
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
}

async function loadBackendData() {
    try {
        const [user, savedParcels, savedDrivers, savedRatings, notifications] = await Promise.all([
            apiRequest("/api/auth/me"),
            apiRequest("/api/parcels"),
            apiRequest("/api/drivers"),
            apiRequest("/api/ratings"),
            apiRequest("/api/notifications")
        ]);
        backendUser = user.user;
        parcels = savedParcels.map(mapApiParcel);
        drivers = savedDrivers.map(driver => ({ id: driver.id, name: driver.name, phone: driver.phone || "", assignedCount: driver.assigned_count, outForDelivery: driver.out_for_delivery, delivered: driver.delivered, failed: driver.failed, accountLinked: driver.account_linked }));
        ratings = savedRatings;
        syncDriverSelects();
        initializeParcelHistory();
        refreshDashboard();
        renderNotifications(notifications);
        if (backendUser.role !== "admin") {
            document.querySelectorAll("[data-delete], #addDriverButton").forEach(button => button.hidden = true);
            document.getElementById("manifestImportCard").hidden = true;
        }
    } catch (error) {
        showToast(`Could not load server data: ${error.message}`, "error");
    }
}

function renderNotifications(items) {
    const body = document.getElementById("notificationTable");
    if (!body) return;
    if (!Array.isArray(items) || items.length === 0) {
        body.innerHTML = '<tr><td colspan="6"><div class="empty-state"><h4>No simulated notifications yet</h4><p>Parcel event notices will appear here.</p></div></td></tr>';
        return;
    }
    body.innerHTML = items.map(item => `<tr><td>${escapeHTML(String(item.event_type || "").replaceAll("_", " "))}</td><td>${escapeHTML(item.parcel_id)}</td><td>${escapeHTML(item.recipient)}</td><td>${escapeHTML(item.message)}</td><td><span class="status-badge">${escapeHTML(item.status)}</span><small class="d-block text-muted">SIMULATED</small></td><td>${escapeHTML(item.created_at ? new Date(item.created_at).toLocaleString() : "Date unavailable")}</td></tr>`).join("");
}

document.getElementById("refreshNotifications")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try { renderNotifications(await apiRequest("/api/notifications")); }
    catch (error) { showToast(error.message || "Notification history could not be loaded.", "error"); }
    finally { button.disabled = false; }
});

let manifestPreviewCsv = "";
const manifestPreviewRegion = document.getElementById("manifestPreview");
const manifestErrorRegion = document.getElementById("manifestError");
function renderManifestPreview(result) {
    const rows = Array.isArray(result.rows) ? result.rows : [];
    manifestPreviewRegion.innerHTML = `<p><strong>${Number(result.validCount) || 0}</strong> valid · <strong>${Number(result.invalidCount) || 0}</strong> rejected</p><div class="table-responsive"><table class="table custom-table"><thead><tr><th>Line</th><th>Tracking ID</th><th>Recipient</th><th>Phone</th><th>Destination</th><th>Validation</th></tr></thead><tbody>${rows.map(row => `<tr><td>${Number(row.line) || ""}</td><td>${escapeHTML(row.record?.tracking_id || "")}</td><td>${escapeHTML(row.record?.recipient || "")}</td><td>${escapeHTML(row.record?.phone || "")}</td><td>${escapeHTML(row.record?.destination || "")}</td><td>${row.issues?.length ? `<ul>${row.issues.map(issue => `<li>${escapeHTML(issue)}</li>`).join("")}</ul>` : "Ready to import"}</td></tr>`).join("") || '<tr><td colspan="6">No data rows found.</td></tr>'}</tbody></table></div>`;
    manifestPreviewRegion.hidden = false;
    document.getElementById("importManifestButton").hidden = !rows.some(row => !row.issues?.length);
}

document.getElementById("previewManifestButton")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    const file = document.getElementById("manifestFile").files[0];
    manifestErrorRegion.hidden = true;
    document.getElementById("importManifestButton").hidden = true;
    if (!file) { manifestErrorRegion.textContent = "Choose a CSV file to preview."; manifestErrorRegion.hidden = false; return; }
    button.disabled = true;
    try {
        manifestPreviewCsv = await file.text();
        const preview = await apiRequest("/api/manifests/preview", { method: "POST", body: JSON.stringify({ csv: manifestPreviewCsv }) });
        renderManifestPreview(preview);
    } catch (error) {
        manifestPreviewRegion.hidden = true;
        manifestErrorRegion.textContent = error.message || "The manifest could not be previewed.";
        manifestErrorRegion.hidden = false;
    } finally { button.disabled = false; }
});

document.getElementById("importManifestButton")?.addEventListener("click", async event => {
    if (!manifestPreviewCsv || !window.confirm("Import only the valid new parcels shown in this preview? Existing parcels will not be changed.")) return;
    const button = event.currentTarget;
    button.disabled = true;
    manifestErrorRegion.hidden = true;
    try {
        const result = await apiRequest("/api/manifests/import", { method: "POST", body: JSON.stringify({ csv: manifestPreviewCsv, confirmImport: true }) });
        const rejected = (result.rejected || []).reduce((sum, row) => sum + (row.issues?.length || 1), 0);
        showToast(`Manifest import: ${result.imported} imported, ${result.skipped} skipped, ${rejected} validation issue(s).`, result.imported ? "success" : "info");
        manifestPreviewCsv = "";
        document.getElementById("manifestFile").value = "";
        document.getElementById("importManifestButton").hidden = true;
        manifestPreviewRegion.hidden = true;
        await loadBackendData();
    } catch (error) {
        manifestErrorRegion.textContent = error.message || "The manifest import failed.";
        manifestErrorRegion.hidden = false;
    } finally { button.disabled = false; }
});

function isValidRatingList(value) {
    if (!Array.isArray(value)) return false;
    const ids = new Set();
    const parcelIds = new Set();
    return value.every(rating => {
        if (!rating || typeof rating !== "object" ||
            typeof rating.id !== "string" || !rating.id.trim() ||
            typeof rating.parcelId !== "string" || !rating.parcelId.trim() ||
            typeof rating.driverId !== "string" || !rating.driverId.trim() ||
            typeof rating.driverName !== "string" || !rating.driverName.trim() ||
            !Number.isInteger(rating.value) || rating.value < 1 || rating.value > 5 ||
            typeof rating.feedback !== "string" ||
            typeof rating.submittedAt !== "string" || Number.isNaN(Date.parse(rating.submittedAt))) return false;

        const normalizedParcelId = rating.parcelId.trim().toLocaleLowerCase();
        if (ids.has(rating.id) || parcelIds.has(normalizedParcelId)) return false;
        ids.add(rating.id);
        parcelIds.add(normalizedParcelId);
        return true;
    });
}

if (!backendApiEnabled) try {
    const savedRatings = localStorage.getItem(RATING_STORAGE_KEY);
    if (savedRatings !== null) {
        const parsedRatings = JSON.parse(savedRatings);
        if (!isValidRatingList(parsedRatings)) {
            throw new Error("Saved ratings do not match the expected format.");
        }
        ratings = parsedRatings;
    }
} catch (error) {
    ratingStorageAvailable = false;
    ratingStorageIssue = error instanceof SyntaxError || error.message.includes("expected format")
        ? "Saved customer ratings could not be read. They were left untouched; rating summaries are unavailable for this visit."
        : "Browser storage is unavailable. Customer ratings cannot be saved in this visit.";
}

function saveRatings() {
    if (typeof backendApiEnabled !== "undefined" && backendApiEnabled) return true;
    if (!ratingStorageAvailable) return false;
    try {
        localStorage.setItem(RATING_STORAGE_KEY, JSON.stringify(ratings));
        return true;
    } catch (error) {
        ratingStorageAvailable = false;
        if (!ratingPersistenceWarningShown) {
            showToast("Could not save this rating in browser storage. No rating was recorded.", "error");
            ratingPersistenceWarningShown = true;
        }
        return false;
    }
}

function saveDrivers() {
    if (typeof backendApiEnabled !== "undefined" && backendApiEnabled) return true;
    if (!driverStorageAvailable) return false;
    try {
        localStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(drivers));
        return true;
    } catch (error) {
        driverStorageAvailable = false;
        if (!driverPersistenceWarningShown) {
            showToast("Could not save driver profiles to this browser. Changes remain in memory for this visit.", "error");
            driverPersistenceWarningShown = true;
        }
        return false;
    }
}


// 3. SAVE PARCEL DATA

function saveParcels() {
    if (typeof backendApiEnabled !== "undefined" && backendApiEnabled) return true;
    if (!storageAvailable) return false;

    try {
        localStorage.setItem(PARCEL_STORAGE_KEY, JSON.stringify(parcels));
        return true;
    } catch (error) {
        storageAvailable = false;

        if (!persistenceWarningShown) {
            showToast("Could not save parcel changes to this browser. Changes remain in memory for this visit.", "error");
            persistenceWarningShown = true;
        }

        return false;
    }
}


// 4. SAFE TEXT DISPLAY

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}


// 5. STATUS BADGE

function getStatusBadge(status) {

    let className = "status-pending";

    if (status === "Delivered") {
        className = "status-delivered";
    }

    if (status === "Failed") {
        className = "status-failed";
    }

    if (status === "Out for Delivery") {
        className = "status-out-for-delivery";
    }

    return `
        <span class="status-badge ${className}">
            ${escapeHTML(status)}
        </span>
    `;
}

function getDesignColor(tokenName) {
    return getComputedStyle(document.documentElement)
        .getPropertyValue(tokenName)
        .trim();
}


// 6. DASHBOARD METRICS

function getDashboardMetrics() {
    const metrics = {
        total: parcels.length,
        delivered: 0,
        pending: 0,
        outForDelivery: 0,
        failed: 0,
        other: 0
    };

    parcels.forEach(parcel => {
        switch (parcel.status) {
            case "Delivered":
                metrics.delivered += 1;
                break;
            case "Pending":
                metrics.pending += 1;
                break;
            case "Out for Delivery":
                metrics.outForDelivery += 1;
                break;
            case "Failed":
                metrics.failed += 1;
                break;
            default:
                metrics.other += 1;
        }
    });

    metrics.resolved = metrics.delivered + metrics.failed;
    metrics.successRate = metrics.resolved === 0
        ? null
        : (metrics.delivered / metrics.resolved) * 100;
    metrics.delayed = globalThis.SmartCourierMetrics.getDelayedDeliveryCount(parcels);

    return metrics;
}


// 7. UPDATE DASHBOARD STATISTICS

function updateDashboard() {
    const metrics = getDashboardMetrics();
    const byId = id => document.getElementById(id);

    byId("totalParcels").textContent = metrics.total.toLocaleString();
    byId("deliveredParcels").textContent = metrics.delivered.toLocaleString();
    byId("failedParcels").textContent = metrics.failed.toLocaleString();
    byId("delayedParcels").textContent = metrics.delayed.count === null ? "—" : metrics.delayed.count.toLocaleString();
    byId("delayedParcelsHelp").textContent = metrics.delayed.eligible ? `${metrics.delayed.eligible} with reliable ETA data` : "ETA data is not available";

    byId("successDeliveredCount").textContent = metrics.delivered.toLocaleString();
    byId("successFailedCount").textContent = metrics.failed.toLocaleString();
    byId("successResolvedCount").textContent = metrics.resolved.toLocaleString();

    const successRate = byId("deliverySuccessRate");
    const successCaption = byId("deliverySuccessCaption");
    const progress = byId("successRateProgress");
    const progressBar = byId("successRateProgressBar");

    if (metrics.successRate === null) {
        successRate.textContent = "—";
        successCaption.textContent = "No completed delivery outcomes yet.";
        progress.hidden = true;
        progress.setAttribute("aria-valuetext", "Unavailable: no completed delivery outcomes");
    } else {
        successRate.textContent = `${metrics.successRate.toFixed(1)}%`;
        successCaption.textContent = `${metrics.delivered.toLocaleString()} of ${metrics.resolved.toLocaleString()} completed deliveries succeeded.`;
        progress.hidden = false;
        progress.setAttribute("aria-valuenow", metrics.successRate.toFixed(1));
        progress.setAttribute("aria-valuetext", `${metrics.successRate.toFixed(1)} percent`);
        progressBar.style.width = `${metrics.successRate}%`;
    }

    byId("deliveryChartDescription").textContent = [
        `Delivered: ${metrics.delivered}.`,
        `Pending: ${metrics.pending}.`,
        `Out for Delivery: ${metrics.outForDelivery}.`,
        `Failed: ${metrics.failed}.`,
        metrics.other ? `Other or unrecognized status: ${metrics.other}.` : ""
    ].filter(Boolean).join(" ");

    updateChart(metrics);
}


// 8. DELIVERY STATUS DISTRIBUTION CHART

let deliveryChart = null;

function updateChart(metrics) {
    const canvas = document.getElementById("deliveryChart");
    const chartRegion = document.getElementById("deliveryChartRegion");
    const emptyState = document.getElementById("deliveryChartEmpty");

    if (!canvas || typeof Chart === "undefined") return;

    if (deliveryChart) {
        deliveryChart.destroy();
        deliveryChart = null;
    }

    if (metrics.total === 0) {
        chartRegion.hidden = true;
        emptyState.hidden = false;
        return;
    }

    chartRegion.hidden = false;
    emptyState.hidden = true;

    const labels = ["Delivered", "Pending", "Out for Delivery", "Failed"];
    const values = [metrics.delivered, metrics.pending, metrics.outForDelivery, metrics.failed];
    const colors = [
        getDesignColor("--status-delivered-text"),
        getDesignColor("--status-pending-text"),
        getDesignColor("--status-transit-text"),
        getDesignColor("--status-failed-text")
    ];

    if (metrics.other > 0) {
        labels.push("Other status");
        values.push(metrics.other);
        colors.push(getDesignColor("--color-primary"));
    }

    deliveryChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels,
            datasets: [{
                label: "Parcels",
                data: values,
                backgroundColor: colors,
                borderColor: getDesignColor("--color-surface"),
                borderWidth: 3,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "64%",
            plugins: {
                legend: {
                    display: true,
                    position: "bottom",
                    labels: {
                        color: getDesignColor("--color-text-secondary"),
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 18,
                        boxWidth: 8,
                        boxHeight: 8,
                        font: { family: getDesignColor("--font-family-sans"), size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label(context) {
                            const value = Number(context.raw) || 0;
                            const percentage = metrics.total ? (value / metrics.total) * 100 : 0;
                            return ` ${context.label}: ${value} (${percentage.toFixed(1)}%)`;
                        }
                    }
                }
            }
        }
    });
}


// 8. RENDER PARCEL TABLE

const parcelStatuses = ["Pending", "Out for Delivery", "Delivered", "Failed"];
let editingParcelId = null;

function renderParcelTable() {

    const table = document.getElementById("parcelTable");

    if (!table) return;

    const searchValue = document
        .getElementById("parcelSearch")
        .value.trim().toLocaleLowerCase();

    const selectedStatus = document
        .getElementById("statusFilter")
        .value;


    const filteredParcels = parcels.filter(parcel => {

        const matchesSearch =
            String(parcel.id).toLocaleLowerCase().includes(searchValue) ||
            String(parcel.customer).toLocaleLowerCase().includes(searchValue);

        const matchesStatus =
            selectedStatus === "All" ||
            parcel.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });


    if (filteredParcels.length === 0) {
        const noRecords = parcels.length === 0;
        table.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="table-empty-state parcel-empty-state">
                        <i class="bi ${noRecords ? "bi-box-seam" : "bi-search"}" aria-hidden="true"></i>
                        <h3>${noRecords ? "No parcels registered" : "No parcels match your search"}</h3>
                        <p>${noRecords ? "Create a parcel to begin managing deliveries." : "Try another tracking ID or recipient name, or clear the filters."}</p>
                        ${noRecords
                            ? '<button type="button" class="primary-btn" data-open-parcel-form>Create Parcel</button>'
                            : '<button type="button" class="secondary-btn" data-clear-parcel-filters>Clear Search and Filters</button>'}
                    </div>
                </td>
            </tr>
        `;

    } else {

        table.innerHTML = filteredParcels.map(parcel => `

            <tr>

                <td>
                    <span class="tracking-text">
                        ${escapeHTML(parcel.id)}
                    </span>
                </td>

                <td>
                    <span class="parcel-recipient-name">${escapeHTML(parcel.customer)}</span>
                    <span class="parcel-recipient-phone">${escapeHTML(parcel.phone || "Phone not provided")}</span>
                </td>

                <td>${escapeHTML(parcel.destination)}</td>

                <td>${escapeHTML(parcel.driver)}</td>

                <td>
                    <div class="parcel-status-cell">
                        ${getStatusBadge(parcel.status)}
                        <label class="visually-hidden" for="parcelStatus-${escapeHTML(parcel.id)}">Update status for ${escapeHTML(parcel.id)}</label>
                        <select
                            class="form-select form-select-sm status-update"
                            id="parcelStatus-${escapeHTML(parcel.id)}"
                            data-id="${escapeHTML(parcel.id)}"
                        >
                        ${parcelStatuses.map(status => `
                            ${backendApiEnabled && status === "Failed" && parcel.status !== "Failed" ? "" : `
                            <option
                                value="${status}"
                                ${parcel.status === status ? "selected" : ""}
                                ${backendApiEnabled && status === "Failed" ? "disabled" : ""}
                            >
                                ${status}
                            </option>`}
                        `).join("")}
                        </select>
                    </div>
                </td>

                <td class="text-end">
                    <div class="parcel-row-actions">
                        ${parcel.publicTrackingPath ? `<button type="button" class="action-btn" data-copy-tracking-path="${escapeHTML(parcel.publicTrackingPath)}" aria-label="Copy customer tracking link for ${escapeHTML(parcel.id)}" title="Copy customer tracking link"><i class="bi bi-link-45deg" aria-hidden="true"></i></button>` : ""}
                        ${backendApiEnabled && parcel.status !== "Delivered" && (!backendUser || ["admin", "dispatcher"].includes(backendUser.role)) ? `<button type="button" class="action-btn" data-record-failure="${escapeHTML(parcel.id)}" aria-label="Record failed delivery attempt for ${escapeHTML(parcel.id)}" title="Record failed attempt"><i class="bi bi-exclamation-circle" aria-hidden="true"></i></button>` : ""}
                        ${backendApiEnabled && parcel.status === "Failed" ? `<button type="button" class="action-btn" data-view-failure="${escapeHTML(parcel.id)}" aria-label="View failure details for ${escapeHTML(parcel.id)}" title="View failure details"><i class="bi bi-info-circle" aria-hidden="true"></i></button>` : ""}
                        <button
                            type="button"
                            class="action-btn"
                            data-edit="${escapeHTML(parcel.id)}"
                            aria-label="Edit parcel ${escapeHTML(parcel.id)}"
                            title="Edit parcel"
                        >
                            <i class="bi bi-pencil" aria-hidden="true"></i>
                        </button>
                    ${backendApiEnabled && backendUser?.role !== "admin" ? "" : `<button
                            type="button"
                        class="action-btn delete-btn"
                        data-delete="${escapeHTML(parcel.id)}"
                            aria-label="Delete parcel ${escapeHTML(parcel.id)}"
                            title="Delete parcel"
                    >
                            <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>`}
                    </div>
                </td>

            </tr>

        `).join("");
    }


    document.getElementById("parcelCount").textContent =
        `Showing ${filteredParcels.length} of ${parcels.length} parcels`;
}


// 9. RENDER RECENT PARCELS

function renderRecentParcels() {

    const table = document.getElementById("recentParcelTable");

    if (!table) return;

    const recent = parcels.slice(-5).reverse();

    if (recent.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6">
                    <div class="table-empty-state">
                        <i class="bi bi-inbox" aria-hidden="true"></i>
                        <h3>No parcels to show</h3>
                        <p>Create a parcel to see it in your recent deliveries.</p>
                    </div>
                </td>
            </tr>
        `;

        return;
    }

    table.innerHTML = recent.map(parcel => `

        <tr>

            <td>
                <span class="tracking-text">
                    ${escapeHTML(parcel.id)}
                </span>
            </td>

            <td>${escapeHTML(parcel.customer)}</td>

            <td>${escapeHTML(parcel.destination)}</td>

            <td>${escapeHTML(parcel.driver)}</td>

            <td>${getStatusBadge(parcel.status)}</td>

            <td class="text-end">
                <button class="text-btn dashboard-track-action" type="button" data-track-parcel="${escapeHTML(parcel.id)}" aria-label="Track parcel ${escapeHTML(parcel.id)}">
                    <i class="bi bi-geo-alt" aria-hidden="true"></i>
                    Track
                </button>
            </td>

        </tr>

    `).join("");
}


// 10. REFRESH ALL DATA

function refreshDashboard() {

    saveParcels();

    updateDashboard();

    renderParcelTable();

    renderRecentParcels();
}


// 11. CREATE AND EDIT PARCELS

function setParcelEditorMode(parcel = null) {
    const form = document.getElementById("parcelForm");
    const heading = document.getElementById("parcelFormHeading");
    const description = document.getElementById("parcelFormDescription");
    const submitButton = document.getElementById("parcelSubmitButton");
    const clearButton = document.getElementById("clearParcelForm");
    const cancelButton = document.getElementById("cancelParcelEdit");

    editingParcelId = parcel ? parcel.id : null;
    form.dataset.mode = parcel ? "edit" : "create";
    heading.textContent = parcel ? `Edit Parcel ${parcel.id}` : "Register New Parcel";
    description.textContent = parcel
        ? "Update the recipient and delivery details."
        : "Add the recipient and delivery details.";
    submitButton.innerHTML = parcel
        ? '<i class="bi bi-check2" aria-hidden="true"></i> Save Changes'
        : '<i class="bi bi-plus-circle" aria-hidden="true"></i> Create Parcel';
    clearButton.hidden = Boolean(parcel);
    cancelButton.hidden = !parcel;

    if (parcel) {
        document.getElementById("trackingId").value = parcel.id;
        document.getElementById("customerName").value = parcel.customer;
        document.getElementById("customerPhone").value = parcel.phone || "";
        document.getElementById("destination").value = parcel.destination;
        document.getElementById("driverName").value = parcel.driver;
        document.getElementById("parcelStatus").value = parcel.status;
        document.getElementById("estimatedDeliveryAt").value = toDateTimeLocalValue(parcel.estimatedDeliveryAt);
        document.getElementById("trackingId").readOnly = backendApiEnabled;
        if (backendApiEnabled) showParcelTrackingLink(parcel.publicTrackingPath);
    } else {
        form.reset();
        document.getElementById("estimatedDeliveryAt").value = "";
        document.getElementById("trackingId").readOnly = false;
        document.getElementById("parcelTrackingLinkPanel").hidden = true;
    }

    document.querySelectorAll("#parcelForm .form-control").forEach(input => {
        input.setCustomValidity("");
    });
}

function openParcelEditor(parcel) {
    setParcelEditorMode(parcel);
    document.getElementById("parcelEditorCard").scrollIntoView({ block: "start" });
    document.getElementById("trackingId").focus({ preventScroll: true });
}

function validateParcelForm({ id, customer, phone, destination, driver, status }, currentId = null) {
    const trackingInput = document.getElementById("trackingId");
    const customerInput = document.getElementById("customerName");
    const phoneInput = document.getElementById("customerPhone");
    const destinationInput = document.getElementById("destination");
    const alreadyExists = parcels.some(parcel =>
        parcel.id.toLocaleLowerCase() === id.toLocaleLowerCase() && parcel.id !== currentId
    );

    trackingInput.setCustomValidity(alreadyExists ? "This tracking ID is already in use." : id ? "" : "Enter a tracking ID.");
    customerInput.setCustomValidity(customer ? "" : "Enter the recipient name.");
    phoneInput.setCustomValidity(phone ? "" : "Enter a phone number.");
    destinationInput.setCustomValidity(destination ? "" : "Enter a destination.");

    if (!document.getElementById("parcelForm").reportValidity()) {
        return false;
    }

    const allowedDrivers = Array.from(document.getElementById("driverName").options, option => option.value);
    if (!allowedDrivers.includes(driver) || !parcelStatuses.includes(status)) {
        showToast("Choose a valid driver and delivery status.", "error");
        return false;
    }

    if (backendApiEnabled && !currentId && status !== "Pending") {
        showToast("New parcels start as Pending. Record later delivery statuses after creation.", "warning");
        return false;
    }

    return true;
}

document.getElementById("parcelForm").addEventListener(
    "submit",
    async function(event) {

        event.preventDefault();

        const id = document
            .getElementById("trackingId")
            .value.trim();

        const customer = document
            .getElementById("customerName")
            .value.trim();

        const phone = document
            .getElementById("customerPhone")
            .value.trim();

        const destination = document
            .getElementById("destination")
            .value.trim();

        const driver = document
            .getElementById("driverName")
            .value;

        const status = document
            .getElementById("parcelStatus")
            .value;
        const estimatedDeliveryInput = document.getElementById("estimatedDeliveryAt").value;
        const estimatedDeliveryAt = estimatedDeliveryInput ? new Date(estimatedDeliveryInput).toISOString() : null;

        const currentId = editingParcelId;
        if (!validateParcelForm({ id, customer, phone, destination, driver, status }, currentId)) return;

        const submitButton = document.getElementById("parcelSubmitButton");
        submitButton.disabled = true;
        try {
        if (currentId) {
            const parcel = parcels.find(item => item.id === currentId);
            if (!parcel) {
                showToast("This parcel is no longer available. Refresh the parcel list and try again.", "error");
                setParcelEditorMode();
                return;
            }

            if (backendApiEnabled) {
                const selectedDriver = drivers.find(item => item.name === driver);
                const updated = await apiRequest(`/api/parcels/${encodeURIComponent(currentId)}`, {
                    method: "PATCH",
                    body: JSON.stringify({ recipient: customer, phone, destination, status, estimatedDeliveryAt, driverId: selectedDriver?.id || null })
                });
                Object.assign(parcel, mapApiParcel(updated));
                await loadBackendData();
            } else {
                Object.assign(parcel, { id, customer, phone, destination, driver });
                if (parcel.status !== status) await updateParcelStatus(parcel, status);
                else refreshDashboard();
            }

            setParcelEditorMode();
            showToast(`Parcel ${id} updated successfully.`, "success");
            return;
        }

        if (backendApiEnabled) {
            const selectedDriver = drivers.find(item => item.name === driver);
            const created = await apiRequest("/api/parcels", {
                method: "POST",
                body: JSON.stringify({ trackingId: id, recipient: customer, phone, destination, status, estimatedDeliveryAt, driverId: selectedDriver?.id || null })
            });
            await loadBackendData();
            showParcelTrackingLink(created.publicTrackingPath);
            showToast(`Parcel ${id} created successfully.`, "success");
            setParcelEditorMode();
            return;
        }

        parcels.push({
            id,
            customer,
            phone,
            destination,
            driver,
            status,
            history: [{ status: "Parcel Registered", time: new Date().toISOString(), isInferred: false }]
        });

        refreshDashboard();
        setParcelEditorMode();
        showToast(`Parcel ${id} created successfully.`, "success");
        } catch (error) {
            showToast(error.message || "Could not save the parcel.", "error");
        } finally {
            submitButton.disabled = false;
        }
    }
);

function showParcelTrackingLink(path) {
    if (!path) return;
    const link = new URL(path, window.location.origin);
    const anchor = document.getElementById("parcelTrackingLink");
    anchor.href = link.href;
    anchor.textContent = link.href;
    document.getElementById("parcelTrackingLinkPanel").hidden = false;
}

document.getElementById("copyParcelTrackingLink").addEventListener("click", async () => {
    const anchor = document.getElementById("parcelTrackingLink");
    if (!anchor.href || anchor.href.endsWith("#")) return;
    try {
        await navigator.clipboard.writeText(anchor.href);
        showToast("Customer tracking link copied.", "success");
    } catch {
        showToast("Copy was blocked by the browser. Select and copy the tracking link manually.", "warning");
    }
});

document.getElementById("parcelTable").addEventListener("click", async event => {
    const button = event.target.closest("[data-copy-tracking-path]");
    if (!button) return;
    const link = new URL(button.dataset.copyTrackingPath, window.location.origin).href;
    try {
        await navigator.clipboard.writeText(link);
        showToast("Customer tracking link copied.", "success");
    } catch {
        showToast(link, "info");
    }
});

document.getElementById("trackingId").addEventListener("input", event => {
    event.target.setCustomValidity("");
});

document.getElementById("clearParcelForm").addEventListener("click", () => {
    setParcelEditorMode();
});

document.getElementById("cancelParcelEdit").addEventListener("click", () => {
    setParcelEditorMode();
    document.getElementById("trackingId").focus();
});


// 12. SEARCH PARCEL

document.getElementById("parcelSearch").addEventListener(
    "input",
    renderParcelTable
);


// 13. FILTER PARCEL BY STATUS

document.getElementById("statusFilter").addEventListener(
    "change",
    renderParcelTable
);


// 14. UPDATE PARCEL STATUS

document.getElementById("parcelTable").addEventListener(
    "change",
    async function(event) {

        if (!event.target.classList.contains("status-update")) {
            return;
        }

        const id = event.target.dataset.id;

        const newStatus = event.target.value;

        const parcel = parcels.find(p => p.id === id);

        if (parcel) {

            if (!parcelStatuses.includes(newStatus)) {
                showToast("Choose a valid delivery status.", "error");
                renderParcelTable();
                return;
            }

            const saved = await updateParcelStatus(parcel, newStatus);
            if (saved) showToast(`Parcel ${id} status updated to ${newStatus}.`, "success");
        }
    }
);


// 15. DELETE PARCEL

document.getElementById("parcelTable").addEventListener(
    "click",
    async function(event) {

        const failureButton = event.target.closest("[data-record-failure]");
        if (failureButton) {
            openFailureAttemptDialog(failureButton.dataset.recordFailure);
            return;
        }

        const viewFailureButton = event.target.closest("[data-view-failure]");
        if (viewFailureButton) {
            const parcel = parcels.find(item => item.id === viewFailureButton.dataset.viewFailure);
            if (!parcel) return;
            try {
                const details = await apiRequest(`/api/parcels/${encodeURIComponent(parcel.id)}/failure`);
                const existing = document.getElementById(`failure-details-${CSS.escape(parcel.id)}`);
                existing?.remove();
                const row = document.createElement("tr");
                row.id = `failure-details-${parcel.id.replace(/[^A-Za-z0-9_-]/g, "-")}`;
                row.innerHTML = `<td colspan="6"><div class="failure-details-inline"><strong>${escapeHTML(details.failure_reason || "Failure reason unavailable")}</strong><span>Attempt: ${escapeHTML(details.failed_attempt_at ? new Date(details.failed_attempt_at).toLocaleString() : "Date unavailable")}</span>${details.failure_customer_note ? `<p>Customer note: ${escapeHTML(details.failure_customer_note)}</p>` : ""}${details.failure_internal_note ? `<p>Internal note: ${escapeHTML(details.failure_internal_note)}</p>` : ""}${details.proofs.map(proof => `<a href="${escapeHTML(proof.url)}" target="_blank" rel="noopener noreferrer">View proof (${escapeHTML(proof.filename)})</a>`).join("")}</div></td>`;
                viewFailureButton.closest("tr").after(row);
            } catch (error) { showToast(error.message || "Failure details could not be loaded.", "error"); }
            return;
        }

        const editButton = event.target.closest("[data-edit]");
        if (editButton) {
            const parcel = parcels.find(item => item.id === editButton.dataset.edit);
            if (parcel) openParcelEditor(parcel);
            return;
        }

        if (event.target.closest("[data-clear-parcel-filters]")) {
            document.getElementById("parcelSearch").value = "";
            document.getElementById("statusFilter").value = "All";
            renderParcelTable();
            document.getElementById("parcelSearch").focus();
            return;
        }

        if (event.target.closest("[data-open-parcel-form]")) {
            document.getElementById("trackingId").focus();
            document.getElementById("parcelEditorCard").scrollIntoView({ block: "start" });
            return;
        }

        const button = event.target.closest("[data-delete]");
        if (!button) return;

        const id = button.dataset.delete;

        const confirmDelete = confirm(
            "Are you sure you want to delete parcel " + id + "?"
        );

        if (!confirmDelete) return;

        if (backendApiEnabled) {
            button.disabled = true;
            try {
                await apiRequest(`/api/parcels/${encodeURIComponent(id)}`, { method: "DELETE" });
                parcels = parcels.filter(parcel => parcel.id !== id);
                refreshDashboard();
                showToast(`Parcel ${id} deleted.`, "success");
            } catch (error) {
                showToast(error.message || "Could not delete this parcel.", "error");
            }
            return;
        }

        if (editingParcelId === id) setParcelEditorMode();

        parcels = parcels.filter(
            parcel => parcel.id !== id
        );

        refreshDashboard();

        showToast("Parcel deleted successfully.", "success");
    }
);

let failureDialogParcelId = null;
function openFailureAttemptDialog(trackingId) {
    failureDialogParcelId = trackingId;
    document.getElementById("failureTrackingId").value = trackingId;
    document.getElementById("failureAttemptForm").reset();
    document.getElementById("failureAttemptError").hidden = true;
    document.getElementById("failureDialogTitle").textContent = `Record failed attempt for ${trackingId}`;
    document.getElementById("failureAttemptDialog").hidden = false;
    document.body.classList.add("driver-confirm-open");
    document.getElementById("failureReason").focus();
}

function closeFailureAttemptDialog() {
    const id = failureDialogParcelId;
    document.getElementById("failureAttemptDialog").hidden = true;
    document.body.classList.remove("driver-confirm-open");
    failureDialogParcelId = null;
    const button = Array.from(document.querySelectorAll("[data-record-failure]"))
        .find(item => item.dataset.recordFailure === id);
    button?.focus();
}

document.getElementById("closeFailureDialog").addEventListener("click", closeFailureAttemptDialog);
document.getElementById("cancelFailureDialog").addEventListener("click", closeFailureAttemptDialog);
document.querySelector("[data-dismiss-failure-dialog]").addEventListener("click", closeFailureAttemptDialog);
document.getElementById("failureAttemptDialog").addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); closeFailureAttemptDialog(); }
});

async function fileAsBase64(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    return btoa(binary);
}

document.getElementById("failureAttemptForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const submit = document.getElementById("submitFailureAttempt");
    const errorRegion = document.getElementById("failureAttemptError");
    submit.disabled = true;
    try {
        const file = document.getElementById("failureProof").files[0];
        const proof = file ? { filename: file.name, contentType: file.type, base64: await fileAsBase64(file) } : null;
        await apiRequest(`/api/parcels/${encodeURIComponent(failureDialogParcelId)}/failure`, {
            method: "POST",
            body: JSON.stringify({
                reason: document.getElementById("failureReason").value,
                customerNote: document.getElementById("failureCustomerNote").value,
                internalNote: document.getElementById("failureInternalNote").value,
                proof
            })
        });
        const trackingId = failureDialogParcelId;
        closeFailureAttemptDialog();
        await loadBackendData();
        showToast(`Failed delivery attempt recorded for ${trackingId}.`, "success");
    } catch (error) {
        errorRegion.textContent = error.message || "The failed attempt could not be saved.";
        errorRegion.hidden = false;
    } finally { submit.disabled = false; }
});


// 16. SIDEBAR NAVIGATION

const pageNames = {
    dashboard: "Dashboard",
    parcels: "Parcel Management",
    dispatcher: "Dispatcher",
    drivers: "Driver Management",
    tracking: "Customer Tracking",
    reports: "Delivery Reports"
};

const pageRoutes = {
    dashboard: "/admin/dashboard",
    parcels: "/admin/parcels",
    dispatcher: "/admin/dispatcher",
    drivers: "/admin/drivers",
    tracking: "/admin/tracking",
    reports: "/admin/reports"
};
let isRestoringPageFromHistory = false;


const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const sidebarClose = document.getElementById("sidebarClose");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const mobileNavigation = window.matchMedia("(max-width: 1199.98px)");

function syncSidebarState() {
    const isMobileNavigation = mobileNavigation.matches;

    if (!isMobileNavigation) {
        sidebar.classList.remove("show");
    }

    const isOpen = isMobileNavigation && sidebar.classList.contains("show");
    const isHidden = isMobileNavigation && !isOpen;

    sidebar.setAttribute("aria-hidden", String(isHidden));
    sidebar.inert = isHidden;
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
    sidebarBackdrop.hidden = !isOpen;
    document.body.classList.toggle("nav-open", isOpen);

    if (isHidden && sidebar.contains(document.activeElement)) {
        menuToggle.focus();
    }
}

function closeSidebar(restoreFocus = false) {
    sidebar.classList.remove("show");
    syncSidebarState();

    if (restoreFocus && mobileNavigation.matches) {
        menuToggle.focus();
    }
}

function openSidebar() {
    if (!mobileNavigation.matches) return;

    sidebar.classList.add("show");
    syncSidebarState();
    sidebarClose.focus();
}

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", function() {
        const selectedPage = this.dataset.page;
        const targetPage = document.getElementById(selectedPage + "Page");
        const selectedRoute = pageRoutes[selectedPage];
        if (!isRestoringPageFromHistory && selectedRoute && window.location.pathname !== selectedRoute) {
            window.history.pushState({ page: selectedPage }, "", selectedRoute);
        }
        document.body.classList.toggle("dashboard-active", selectedPage === "dashboard");
        document.getElementById("mainContent").classList.toggle("dashboard-active", selectedPage === "dashboard");
        document.body.classList.toggle("dispatcher-active", selectedPage === "dispatcher");
        document.getElementById("mainContent").classList.toggle("dispatcher-active", selectedPage === "dispatcher");
        document.body.classList.toggle("driver-management-active", selectedPage === "drivers");
        document.getElementById("mainContent").classList.toggle("driver-management-active", selectedPage === "drivers");

        document.querySelectorAll(".nav-link").forEach(link => {
            link.classList.remove("active");
            link.removeAttribute("aria-current");
        });

        this.classList.add("active");
        this.setAttribute("aria-current", "page");

        document.querySelectorAll(".page-section").forEach(section => {
            section.classList.remove("active");
        });

        if (targetPage) targetPage.classList.add("active");

        const pageTitle = document.getElementById("pageTitle");
        pageTitle.textContent = pageNames[selectedPage] || "Dashboard";
        closeSidebar();
        pageTitle.focus({ preventScroll: true });
    });
});

function pageForCurrentRoute() {
    const route = window.location.pathname.replace(/\/$/, "") || "/admin";
    return Object.keys(pageRoutes).find((page) => pageRoutes[page] === route) || "dashboard";
}

function restorePageFromRoute() {
    const page = pageForCurrentRoute();
    const link = document.querySelector(`[data-page="${page}"]`);
    if (!link) return;
    isRestoringPageFromHistory = true;
    link.click();
    isRestoringPageFromHistory = false;
}

if (pageForCurrentRoute() !== "dashboard") restorePageFromRoute();
window.addEventListener("popstate", restorePageFromRoute);

const logoutButton = document.getElementById("logoutButton");
logoutButton?.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.setAttribute("aria-busy", "true");
    try {
        const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
        if (!response.ok) throw new Error("Sign out failed. Please try again.");
        window.location.replace("/admin/login");
    } catch (error) {
        showToast(error.message || "Sign out failed. Please try again.", "error");
        logoutButton.disabled = false;
        logoutButton.removeAttribute("aria-busy");
    }
});


// 17. ADD PARCEL BUTTON ON DASHBOARD

document.getElementById("goToParcels").addEventListener(
    "click",
    function() {

        document.querySelector('[data-page="parcels"]').click();

        document.getElementById("trackingId").focus();
    }
);

document.getElementById("goToDispatcher").addEventListener("click", function() {
    document.querySelector('[data-page="dispatcher"]').click();
});


// 18. VIEW ALL PARCELS BUTTON

document.getElementById("viewAllParcels").addEventListener(
    "click",
    function() {

        document.querySelector('[data-page="parcels"]').click();
    }
);

document.getElementById("recentParcelTable").addEventListener("click", function(event) {
    const trackButton = event.target.closest("[data-track-parcel]");

    if (!trackButton) return;

    const trackingId = trackButton.dataset.trackParcel;
    document.querySelector('[data-page="tracking"]').click();

    const trackingSearch = document.getElementById("trackingSearch");
    trackingSearch.value = trackingId;
    document.getElementById("trackingForm").requestSubmit();
});


// 19. MOBILE SIDEBAR

menuToggle.addEventListener("click", function() {
    if (sidebar.classList.contains("show")) {
        closeSidebar(true);
    } else {
        openSidebar();
    }
});

sidebarClose.addEventListener("click", () => closeSidebar(true));
sidebarBackdrop.addEventListener("click", () => closeSidebar(true));
window.addEventListener("resize", syncSidebarState);

document.addEventListener("keydown", event => {
    if (!mobileNavigation.matches || !sidebar.classList.contains("show")) return;

    if (event.key === "Escape") {
        event.preventDefault();
        closeSidebar(true);
        return;
    }

    if (event.key !== "Tab") return;

    const focusable = Array.from(sidebar.querySelectorAll(
        "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    )).filter(element => element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!first || !last) return;

    if (event.shiftKey && (document.activeElement === first || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !sidebar.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
    }
});

syncSidebarState();


// 20. TODAY'S DATE

document.getElementById("todayDate").textContent =
    new Date().toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });


// 21. START THE DASHBOARD

if (backendApiEnabled) {
    loadBackendData();
} else {
    refreshDashboard();
}
// ==========================================
// SMARTCOURIER CLOUD - ADVANCED MODULES
// Dispatcher, Driver, Tracking and Reports
// ==========================================


// 1. INITIAL DELIVERY HISTORY

function initializeParcelHistory() {
    let changed = false;
    parcels.forEach(parcel => {
        if (!Array.isArray(parcel.history)) {
            parcel.history = [
                { status: "Parcel Registered", isInferred: true }
            ];

            if (parcel.driver !== "Not Assigned") {
                parcel.history.push({ status: "Driver Assigned", isInferred: true });
            }

            if (
                parcel.status === "Out for Delivery" ||
                parcel.status === "Delivered" ||
                parcel.status === "Failed"
            ) {
                parcel.history.push({ status: "Out for Delivery", isInferred: true });
            }

            if (
                parcel.status === "Delivered" ||
                parcel.status === "Failed"
            ) {
                parcel.history.push({ status: parcel.status, isInferred: true });
            }
            changed = true;
        }
    });

    if (changed) saveParcels();
}


// 2. UPDATE STATUS AND RECORD HISTORY

function updateParcelStatus(parcel, newStatus) {

    if (parcel.status === newStatus) return false;

    if (typeof backendApiEnabled !== "undefined" && backendApiEnabled) {
        return (async () => {
            try {
                const updated = await apiRequest(`/api/parcels/${encodeURIComponent(parcel.id)}`, {
                    method: "PATCH", body: JSON.stringify({ status: newStatus })
                });
                Object.assign(parcel, mapApiParcel(updated));
                await loadBackendData();
                return true;
            } catch (error) {
                showToast(error.message || "Could not update parcel status.", "error");
                await loadBackendData();
                return false;
            }
        })();
    }

    parcel.status = newStatus;
    if (!Array.isArray(parcel.history)) parcel.history = [];

    parcel.history.push({
        status: newStatus,
        time: new Date().toISOString(),
        isInferred: false
    });

    refreshDashboard();
    return true;
}


// 3. DISPATCHER DASHBOARD

function renderDispatcher() {
    const table = document.getElementById("dispatcherTable");
    if (!table) return;

    const driverSelect = document.getElementById("driverName");
    const drivers = driverSelect
        ? Array.from(driverSelect.options)
            .map(option => option.value)
            .filter(value => value && value !== "Not Assigned")
        : [];
    const isUnassigned = parcel => !parcel.driver || parcel.driver === "Not Assigned";
    const total = parcels.length;
    const unassigned = parcels.filter(isUnassigned).length;
    const assigned = total - unassigned;
    const active = parcels.filter(parcel => parcel.status === "Out for Delivery").length;

    document.getElementById("dispatchTotal").textContent = total.toLocaleString();
    document.getElementById("unassignedTotal").textContent = unassigned.toLocaleString();
    document.getElementById("dispatchAssigned").textContent = assigned.toLocaleString();
    document.getElementById("dispatchActive").textContent = active.toLocaleString();

    const query = (document.getElementById("dispatcherSearch")?.value || "").trim().toLocaleLowerCase();
    const statusFilter = document.getElementById("dispatcherStatusFilter")?.value || "";
    const assignmentFilter = document.getElementById("dispatcherAssignmentFilter")?.value || "all";
    const filteredParcels = parcels.filter(parcel => {
        const unassignedParcel = isUnassigned(parcel);
        const haystack = [parcel.id, parcel.customer, parcel.destination]
            .filter(Boolean).join(" ").toLocaleLowerCase();
        return (!query || haystack.includes(query)) &&
            (!statusFilter || parcel.status === statusFilter) &&
            (assignmentFilter === "all" ||
                (assignmentFilter === "unassigned" && unassignedParcel) ||
                (assignmentFilter === "assigned" && !unassignedParcel));
    });

    const resultLabel = document.getElementById("dispatcherResults");
    resultLabel.textContent = `${filteredParcels.length} of ${total} ${total === 1 ? "parcel" : "parcels"}`;

    if (filteredParcels.length === 0) {
        const noParcels = total === 0;
        table.innerHTML = `<tr><td colspan="6"><div class="dispatcher-empty-state">
            <i class="bi ${noParcels ? "bi-inbox" : "bi-search"}" aria-hidden="true"></i>
            <strong>${noParcels ? "No parcels to dispatch" : "No matching parcels"}</strong>
            <span>${noParcels ? "New parcels will appear here when they are created." : "Try a different search or adjust the filters."}</span>
        </div></td></tr>`;
        return;
    }

    table.innerHTML = filteredParcels.map(parcel => {
        const driverValue = isUnassigned(parcel) ? "Not Assigned" : parcel.driver;
        const unknownDriverOption = !isUnassigned(parcel) && !drivers.includes(driverValue)
            ? `<option value="${escapeHTML(driverValue)}" selected disabled>${escapeHTML(driverValue)} (not in driver list)</option>`
            : "";
        const options = [
            `<option value="Not Assigned" ${driverValue === "Not Assigned" ? "selected" : ""}>Not assigned</option>`,
            ...drivers.map(driver => `<option value="${escapeHTML(driver)}" ${driverValue === driver ? "selected" : ""}>${escapeHTML(driver)}</option>`)
        ].join("");
        return `<tr>
            <td><span class="tracking-text">${escapeHTML(parcel.id)}</span></td>
            <td><span class="dispatcher-recipient">${escapeHTML(parcel.customer)}</span>${parcel.phone ? `<span class="dispatcher-phone">${escapeHTML(parcel.phone)}</span>` : ""}</td>
            <td>${escapeHTML(parcel.destination)}</td>
            <td><span class="dispatcher-current-driver ${isUnassigned(parcel) ? "is-unassigned" : ""}"><i class="bi ${isUnassigned(parcel) ? "bi-person-dash" : "bi-person-check"}" aria-hidden="true"></i>${escapeHTML(isUnassigned(parcel) ? "Unassigned" : parcel.driver)}</span></td>
            <td><label class="visually-hidden" for="dispatch-driver-${escapeHTML(parcel.id)}">Assign driver to ${escapeHTML(parcel.id)}</label><select id="dispatch-driver-${escapeHTML(parcel.id)}" class="form-select driver-assignment" data-id="${escapeHTML(parcel.id)}">${unknownDriverOption}${options}</select></td>
            <td>${getStatusBadge(parcel.status)}</td>
        </tr>`;
    }).join("");
}


// 4. ASSIGN DRIVER
[
    "dispatcherSearch",
    "dispatcherStatusFilter",
    "dispatcherAssignmentFilter"
].forEach(id => {
    const control = document.getElementById(id);
    control?.addEventListener(id === "dispatcherSearch" ? "input" : "change", renderDispatcher);
});

let pendingDispatcherAssignment = null;
let dispatcherConfirmationParcelId = null;

function closeDispatcherAssignmentConfirmation() {
    const modal = document.getElementById("dispatcherAssignmentConfirm");
    modal.hidden = true;
    document.body.classList.remove("dispatcher-confirm-open");
    pendingDispatcherAssignment = null;

    if (dispatcherConfirmationParcelId) {
        const select = Array.from(document.querySelectorAll(".driver-assignment"))
            .find(item => item.dataset.id === dispatcherConfirmationParcelId);
        select?.focus();
    }
    dispatcherConfirmationParcelId = null;
}

function saveDispatcherAssignment(assignment) {
    const parcel = parcels.find(item => item.id === assignment.id);
    if (!parcel) {
        showToast("This parcel could not be found. Refresh the assignment list and try again.", "error");
        refreshDashboard();
        return;
    }

    if (backendApiEnabled) {
        const selected = drivers.find(driver => driver.name === assignment.driver);
        const driverId = assignment.driver === "Not Assigned" ? null : selected?.id;
        if (assignment.driver !== "Not Assigned" && !driverId) {
            showToast("Select an existing driver.", "error");
            renderDispatcher();
            return;
        }
        apiRequest(`/api/parcels/${encodeURIComponent(assignment.id)}/assignment`, {
            method: "PATCH", body: JSON.stringify({ driverId })
        }).then(() => loadBackendData()).then(() => showToast("Driver assignment saved.", "success"))
            .catch(error => { showToast(error.message || "Could not save assignment.", "error"); loadBackendData(); });
        return;
    }

    const oldDriver = parcel.driver;
    if (oldDriver === assignment.driver) return;

    parcel.driver = assignment.driver;
    if (!Array.isArray(parcel.history)) parcel.history = [];
    parcel.history.push({
        status: assignment.driver === "Not Assigned"
            ? "Driver Assignment Removed"
            : (oldDriver === "Not Assigned" || !oldDriver
                ? "Driver Assigned: " + assignment.driver
                : "Driver Reassigned: " + oldDriver + " to " + assignment.driver),
        time: new Date().toISOString(),
        isInferred: false
    });

    refreshDashboard();
    showToast(
        assignment.driver === "Not Assigned"
            ? "Driver assignment removed."
            : (oldDriver === "Not Assigned" || !oldDriver
                ? "Parcel assigned to " + assignment.driver + "."
                : "Parcel reassigned to " + assignment.driver + "."),
        "success"
    );
}

document.getElementById("dispatcherTable").addEventListener(
    "change",
    function(event) {

        if (!event.target.classList.contains("driver-assignment")) {
            return;
        }

        const select = event.target;
        const id = select.dataset.id;
        const selectedDriver = select.value;
        const parcel = parcels.find(p => p.id === id);
        const driverSelect = document.getElementById("driverName");
        const allowedDrivers = driverSelect
            ? Array.from(driverSelect.options).map(option => option.value).filter(value => value && value !== "Not Assigned")
            : [];

        if (!parcel) {
            showToast("This parcel could not be found. Refresh the assignment list and try again.", "error");
            renderDispatcher();
            return;
        }
        if (selectedDriver !== "Not Assigned" && !allowedDrivers.includes(selectedDriver)) {
            showToast("Choose a driver from the existing driver list.", "error");
            renderDispatcher();
            return;
        }
        const oldDriver = parcel.driver;
        if (oldDriver === selectedDriver) return;

        if (selectedDriver === "Not Assigned" || (oldDriver && oldDriver !== "Not Assigned")) {
            pendingDispatcherAssignment = { id, driver: selectedDriver };
            const confirmationMessage = document.getElementById("dispatcherConfirmMessage");
            confirmationMessage.textContent = selectedDriver === "Not Assigned"
                ? `Remove ${oldDriver}'s assignment from parcel ${id}? Its delivery status will not change.`
                : `Reassign parcel ${id} from ${oldDriver} to ${selectedDriver}? Its delivery status will not change.`;
            dispatcherConfirmationParcelId = id;
            renderDispatcher();
            const confirmation = document.getElementById("dispatcherAssignmentConfirm");
            confirmation.hidden = false;
            document.body.classList.add("dispatcher-confirm-open");
            document.getElementById("cancelDispatcherAssignment").focus();
            return;
        }

        saveDispatcherAssignment({ id, driver: selectedDriver });
    }
);

document.getElementById("confirmDispatcherAssignment").addEventListener("click", function() {
    if (!pendingDispatcherAssignment) return;
    const assignment = pendingDispatcherAssignment;
    closeDispatcherAssignmentConfirmation();
    saveDispatcherAssignment(assignment);
});

document.getElementById("cancelDispatcherAssignment").addEventListener("click", closeDispatcherAssignmentConfirmation);
document.getElementById("closeDispatcherConfirmation").addEventListener("click", closeDispatcherAssignmentConfirmation);
document.querySelector("[data-dismiss-dispatcher-confirm]").addEventListener("click", closeDispatcherAssignmentConfirmation);
document.getElementById("dispatcherAssignmentConfirm").addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        event.preventDefault();
        closeDispatcherAssignmentConfirmation();
        return;
    }

    if (event.key !== "Tab") return;
    const focusable = Array.from(this.querySelectorAll("button:not([disabled])"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
});


// 5. DRIVER MANAGEMENT AND DELIVERY WORKLOAD

function getDriverWorkload(driverName) {
    const assigned = parcels.filter(parcel => parcel.driver === driverName);
    return {
        assigned: assigned.length,
        outForDelivery: assigned.filter(parcel => parcel.status === "Out for Delivery").length,
        delivered: assigned.filter(parcel => parcel.status === "Delivered").length,
        failed: assigned.filter(parcel => parcel.status === "Failed").length
    };
}

function getDriverReviews(driver) {
    if (!driver || !ratingStorageAvailable) return [];
    return ratings
        .filter(rating => rating.driverId === driver.id)
        .slice()
        .sort((first, second) => Date.parse(second.submittedAt) - Date.parse(first.submittedAt));
}

function getDriverRatingSummary(driver) {
    if (!ratingStorageAvailable) return { average: null, count: null, unavailable: true };
    const driverRatings = getDriverReviews(driver);
    const total = driverRatings.reduce((sum, rating) => sum + rating.value, 0);
    return {
        average: driverRatings.length ? total / driverRatings.length : null,
        count: driverRatings.length,
        unavailable: false
    };
}

function hasParcelRating(parcelId) {
    return ratings.some(rating =>
        rating.parcelId.toLocaleLowerCase() === String(parcelId).toLocaleLowerCase()
    );
}

function renderDriverReviews(driver) {
    if (!ratingStorageAvailable) {
        return '<p class="driver-reviews-unavailable" role="status">Customer reviews are unavailable because saved ratings could not be read.</p>';
    }
    if (!driver) {
        return '<p class="driver-reviews-empty">Select a driver to view reviews.</p>';
    }

    const driverReviews = getDriverReviews(driver);
    if (driverReviews.length === 0) {
        return '<p class="driver-reviews-empty">No reviews yet.</p>';
    }

    return `<ol class="driver-review-list">${driverReviews.map(review => {
        const ratingValue = Number(review.value);
        const stars = Array.from({ length: 5 }, (_, index) =>
            `<i class="bi bi-star${index < ratingValue ? '-fill' : ''}" aria-hidden="true"></i>`
        ).join("");
        const submittedAt = new Date(review.submittedAt);
        const validDate = !Number.isNaN(submittedAt.getTime());
        const dateTime = validDate ? submittedAt.toISOString() : "";
        const dateLabel = validDate
            ? submittedAt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
            : "Date unavailable";
        const feedback = typeof review.feedback === "string" ? review.feedback.trim() : "";

        return `<li class="driver-review-item">
            <article>
                <div class="driver-review-header">
                    <span class="driver-review-stars" role="img" aria-label="${ratingValue} out of 5 stars">${stars}</span>
                    <time datetime="${escapeHTML(dateTime)}">${escapeHTML(dateLabel)}</time>
                </div>
                <p class="driver-review-tracking">Tracking ID <span>${escapeHTML(review.parcelId)}</span></p>
                ${feedback ? `<p class="driver-review-feedback">${escapeHTML(feedback)}</p>` : ""}
            </article>
        </li>`;
    }).join("")}</ol>`;
}

function syncDriverSelects(renamedFrom = "", renamedTo = "") {
    const parcelSelect = document.getElementById("driverName");
    const filterSelect = document.getElementById("driverFilter");
    const parcelSelection = renamedFrom && parcelSelect.value === renamedFrom
        ? renamedTo
        : parcelSelect.value;
    const filterSelection = renamedFrom && filterSelect.value === renamedFrom
        ? renamedTo
        : filterSelect.value;

    parcelSelect.innerHTML = [
        '<option value="Not Assigned">Not Assigned</option>',
        ...drivers.map(driver => `<option value="${escapeHTML(driver.name)}">${escapeHTML(driver.name)}</option>`)
    ].join("");
    parcelSelect.value = drivers.some(driver => driver.name === parcelSelection) || parcelSelection === "Not Assigned"
        ? parcelSelection
        : "Not Assigned";

    if (drivers.length === 0) {
        filterSelect.innerHTML = '<option value="">No drivers available</option>';
        filterSelect.value = "";
        return;
    }

    filterSelect.innerHTML = drivers.map(driver =>
        `<option value="${escapeHTML(driver.name)}">${escapeHTML(driver.name)}</option>`
    ).join("");
    filterSelect.value = drivers.some(driver => driver.name === filterSelection)
        ? filterSelection
        : drivers[0].name;
}

function renderDriverDirectory() {
    const table = document.getElementById("driverDirectoryTable");
    if (!table) return;

    const query = (document.getElementById("driverSearch").value || "").trim().toLocaleLowerCase();
    const matchingDrivers = drivers.filter(driver =>
        `${driver.name} ${driver.phone || ""}`.toLocaleLowerCase().includes(query)
    );

    document.getElementById("driverTotal").textContent = drivers.length.toLocaleString();
    document.getElementById("driverAssignedTotal").textContent = parcels.filter(parcel =>
        parcel.driver && parcel.driver !== "Not Assigned"
    ).length.toLocaleString();
    document.getElementById("driverActiveTotal").textContent = parcels.filter(parcel =>
        parcel.status === "Out for Delivery"
    ).length.toLocaleString();
    document.getElementById("driverUnassignedTotal").textContent = parcels.filter(parcel =>
        !parcel.driver || parcel.driver === "Not Assigned"
    ).length.toLocaleString();

    const countLabel = document.getElementById("driverListCount");
    countLabel.textContent = `${matchingDrivers.length} of ${drivers.length} ${drivers.length === 1 ? "driver" : "drivers"}`;

    if (matchingDrivers.length === 0) {
        const noDrivers = drivers.length === 0;
        table.innerHTML = `<tr><td colspan="9"><div class="driver-empty-state">
            <i class="bi ${noDrivers ? "bi-people" : "bi-search"}" aria-hidden="true"></i>
            <strong>${noDrivers ? "No driver profiles yet" : "No matching drivers"}</strong>
            <span>${noDrivers ? "Add a driver profile to start organizing delivery work." : "Try another name or phone number."}</span>
            ${noDrivers && (!backendApiEnabled || backendUser?.role === "admin") ? '<button class="sc-btn sc-btn-primary" type="button" data-open-driver-form>Add driver</button>' : ""}
        </div></td></tr>`;
        return;
    }

    table.innerHTML = matchingDrivers.map(driver => {
        const workload = getDriverWorkload(driver.name);
        const rating = getDriverRatingSummary(driver);
        return `<tr>
            <td><span class="driver-name-cell">${escapeHTML(driver.name)}</span></td>
            <td>${driver.phone ? escapeHTML(driver.phone) : '<span class="driver-data-muted">Not provided</span>'}</td>
            <td class="driver-number-cell">${workload.assigned.toLocaleString()}</td>
            <td class="driver-number-cell">${workload.outForDelivery.toLocaleString()}</td>
            <td class="driver-number-cell">${workload.delivered.toLocaleString()}</td>
            <td class="driver-number-cell">${workload.failed.toLocaleString()}</td>
            <td class="driver-number-cell">${rating.unavailable ? "Unavailable" : rating.average === null ? "—" : `${rating.average.toFixed(1)} / 5`}</td>
            <td class="driver-number-cell">${rating.unavailable ? "—" : rating.count.toLocaleString()}</td>
            <td><div class="driver-row-actions">
                <button class="sc-btn sc-btn-secondary" type="button" data-driver-action="view" data-driver-name="${escapeHTML(driver.name)}" aria-label="View details for ${escapeHTML(driver.name)}"><i class="bi bi-eye" aria-hidden="true"></i><span>View</span></button>
                ${backendApiEnabled && backendUser?.role !== "admin" ? "" : `<button class="sc-btn sc-btn-ghost" type="button" data-driver-action="edit" data-driver-name="${escapeHTML(driver.name)}" aria-label="Edit ${escapeHTML(driver.name)}"><i class="bi bi-pencil" aria-hidden="true"></i><span>Edit</span></button>
                <button class="sc-btn sc-btn-ghost driver-delete-action" type="button" data-driver-action="delete" data-driver-name="${escapeHTML(driver.name)}" aria-label="Delete ${escapeHTML(driver.name)}"><i class="bi bi-trash3" aria-hidden="true"></i><span>Delete</span></button>`}
            </div></td>
        </tr>`;
    }).join("");
}

function renderDriver() {
    const table = document.getElementById("driverTable");
    if (!table) return;

    const selectedDriver = document.getElementById("driverFilter").value;
    const profile = drivers.find(driver => driver.name === selectedDriver);
    const assignedParcels = selectedDriver
        ? parcels.filter(parcel => parcel.driver === selectedDriver)
        : [];
    const workload = selectedDriver ? getDriverWorkload(selectedDriver) : { assigned: 0, outForDelivery: 0, delivered: 0, failed: 0 };

    document.getElementById("driverDetailsHeading").textContent = profile ? profile.name : "Driver details";
    document.getElementById("driverDetailsCaption").textContent = profile
        ? (profile.phone || "No phone number provided.")
        : "Add a driver profile to review delivery work.";
    document.getElementById("driverParcelCount").textContent = workload.assigned.toLocaleString();
    document.getElementById("selectedDriverActive").textContent = workload.outForDelivery.toLocaleString();
    document.getElementById("selectedDriverDelivered").textContent = workload.delivered.toLocaleString();
    document.getElementById("selectedDriverFailed").textContent = workload.failed.toLocaleString();
    document.getElementById("driverReviewsContent").innerHTML = renderDriverReviews(profile);

    const ratingSummary = document.getElementById("driverRatingSummary");
    if (!profile) {
        ratingSummary.innerHTML = '<i class="bi bi-star" aria-hidden="true"></i><span>No driver selected</span>';
    } else {
        const rating = getDriverRatingSummary(profile);
        const summaryText = rating.unavailable
            ? "Ratings unavailable"
            : rating.count === 0
                ? "No ratings yet"
                : `Average ${rating.average.toFixed(1)} out of 5 · ${rating.count} ${rating.count === 1 ? "review" : "reviews"}`;
        ratingSummary.innerHTML = `<i class="bi bi-star-fill" aria-hidden="true"></i><span>${escapeHTML(summaryText)}</span>`;
    }

    if (!profile || assignedParcels.length === 0) {
        const message = profile
            ? `No parcels are assigned to ${escapeHTML(profile.name)}.`
            : "No driver is selected.";
        table.innerHTML = `<tr><td colspan="5"><div class="driver-empty-state"><i class="bi bi-inbox" aria-hidden="true"></i><strong>No delivery tasks</strong><span>${message}</span></div></td></tr>`;
        return;
    }

    table.innerHTML = assignedParcels.map(parcel => `
        <tr>
            <td><span class="tracking-text">${escapeHTML(parcel.id)}</span></td>
            <td>${escapeHTML(parcel.customer)}</td>
            <td>${escapeHTML(parcel.destination)}</td>
            <td>${getStatusBadge(parcel.status)}</td>
            <td>
                <label class="visually-hidden" for="driver-task-${escapeHTML(parcel.id)}">Update status for parcel ${escapeHTML(parcel.id)}</label>
                <select id="driver-task-${escapeHTML(parcel.id)}" class="form-select driver-status-update" data-id="${escapeHTML(parcel.id)}">
                    <option value="Pending" ${parcel.status === "Pending" ? "selected" : ""}>Pending</option>
                    <option value="Out for Delivery" ${parcel.status === "Out for Delivery" ? "selected" : ""}>Out for Delivery</option>
                    <option value="Delivered" ${parcel.status === "Delivered" ? "selected" : ""}>Delivered</option>
                    <option value="Failed" ${parcel.status === "Failed" ? "selected" : ""}>Failed</option>
                </select>
            </td>
        </tr>
    `).join("");
}

let editingDriverName = null;

function clearDriverFieldErrors() {
    ["driverProfileName", "driverProfilePhone"].forEach(id => {
        const input = document.getElementById(id);
        const error = document.getElementById(id === "driverProfileName" ? "driverNameError" : "driverPhoneError");
        input.setCustomValidity("");
        input.removeAttribute("aria-invalid");
        error.textContent = "";
        error.hidden = true;
    });
    const formError = document.getElementById("driverFormError");
    formError.textContent = "";
    formError.hidden = true;
}

function openDriverEditor(driver = null) {
    const form = document.getElementById("driverForm");
    editingDriverName = driver ? driver.name : null;
    form.reset();
    clearDriverFieldErrors();
    document.getElementById("driverFormHeading").textContent = driver ? `Edit ${driver.name}` : "Add driver";
    document.getElementById("driverFormDescription").textContent = driver
        ? "Update profile details. Parcel references will follow a name change."
        : "Create a profile for an existing or new driver.";
    document.getElementById("saveDriverButton").textContent = driver ? "Save changes" : "Save driver";
    if (driver) {
        document.getElementById("driverProfileName").value = driver.name;
        document.getElementById("driverProfilePhone").value = driver.phone || "";
    }
    document.getElementById("driverEditorCard").hidden = false;
    document.getElementById("driverEditorCard").scrollIntoView({ block: "nearest" });
    document.getElementById("driverProfileName").focus({ preventScroll: true });
}

function hideDriverEditor() {
    document.getElementById("driverEditorCard").hidden = true;
    document.getElementById("driverForm").reset();
    clearDriverFieldErrors();
    editingDriverName = null;
}

function showDriverFieldError(input, error, message) {
    input.setCustomValidity(message);
    input.setAttribute("aria-invalid", "true");
    error.textContent = message;
    error.hidden = false;
}

document.getElementById("addDriverButton").addEventListener("click", () => openDriverEditor());
document.getElementById("cancelDriverForm").addEventListener("click", () => {
    hideDriverEditor();
    document.getElementById("addDriverButton").focus();
});
document.getElementById("driverSearch").addEventListener("input", renderDriverDirectory);
document.getElementById("driverFilter").addEventListener("change", renderDriver);

document.querySelectorAll("#driverProfileName, #driverProfilePhone").forEach(input => {
    input.addEventListener("input", () => {
        const error = document.getElementById(input.id === "driverProfileName" ? "driverNameError" : "driverPhoneError");
        input.setCustomValidity("");
        input.removeAttribute("aria-invalid");
        error.textContent = "";
        error.hidden = true;
        document.getElementById("driverFormError").hidden = true;
    });
});

document.getElementById("driverForm").addEventListener("submit", async function(event) {
    event.preventDefault();
    clearDriverFieldErrors();

    const nameInput = document.getElementById("driverProfileName");
    const phoneInput = document.getElementById("driverProfilePhone");
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const nameError = document.getElementById("driverNameError");
    const phoneError = document.getElementById("driverPhoneError");
    const duplicate = drivers.find(driver =>
        driver.name.toLocaleLowerCase() === name.toLocaleLowerCase() && driver.name !== editingDriverName
    );

    if (!name) showDriverFieldError(nameInput, nameError, "Enter a driver name.");
    else if (duplicate) showDriverFieldError(nameInput, nameError, "A driver with this name already exists.");
    if (phone && !/^(?=.*\d)[+0-9().\-\s]{7,30}$/.test(phone)) {
        showDriverFieldError(phoneInput, phoneError, "Enter a phone number with 7–30 digits and common phone characters.");
    }
    if (!name || duplicate || (phone && !/^(?=.*\d)[+0-9().\-\s]{7,30}$/.test(phone))) {
        const formError = document.getElementById("driverFormError");
        formError.textContent = "Fix the highlighted fields, then save again.";
        formError.hidden = false;
        this.reportValidity();
        return;
    }

    if (backendApiEnabled) {
        const saveButton = document.getElementById("saveDriverButton");
        saveButton.disabled = true;
        const editingName = editingDriverName;
        try {
            if (editingName) {
                const profile = drivers.find(driver => driver.name === editingName);
                if (!profile) throw new Error("This driver profile is no longer available.");
                await apiRequest(`/api/drivers/${encodeURIComponent(profile.id)}`, { method: "PATCH", body: JSON.stringify({ name, phone }) });
            } else {
                await apiRequest("/api/drivers", { method: "POST", body: JSON.stringify({ name, phone }) });
            }
            await loadBackendData();
            hideDriverEditor();
            showToast(editingName ? `Driver profile for ${name} updated.` : `Driver ${name} added.`, "success");
        } catch (error) {
            const formError = document.getElementById("driverFormError");
            formError.textContent = error.message || "Could not save driver profile.";
            formError.hidden = false;
        } finally {
            saveButton.disabled = false;
        }
        return;
    }

    if (editingDriverName) {
        const profile = drivers.find(driver => driver.name === editingDriverName);
        if (!profile) {
            showToast("This driver profile is no longer available. Refresh the list and try again.", "error");
            hideDriverEditor();
            return;
        }
        const previousName = profile.name;
        profile.name = name;
        profile.phone = phone;
        if (previousName !== name) {
            parcels.filter(parcel => parcel.driver === previousName).forEach(parcel => {
                parcel.driver = name;
                if (!Array.isArray(parcel.history)) parcel.history = [];
                parcel.history.push({ status: `Driver Renamed: ${previousName} to ${name}`, time: new Date().toISOString(), isInferred: false });
            });
        }
        syncDriverSelects(previousName, name);
        saveDrivers();
        refreshDashboard();
        hideDriverEditor();
        showToast(`Driver profile for ${name} updated.`, "success");
        return;
    }

    drivers.push({
        id: `driver-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        phone
    });
    saveDrivers();
    syncDriverSelects();
    refreshDashboard();
    document.getElementById("driverDetailsCard").hidden = false;
    document.getElementById("driverFilter").value = name;
    renderDriver();
    hideDriverEditor();
    showToast(`Driver ${name} added.`, "success");
});

document.getElementById("driverDirectoryTable").addEventListener("click", event => {
    const button = event.target.closest("button[data-driver-action]");
    if (!button) return;
    const driver = drivers.find(item => item.name === button.dataset.driverName);
    if (!driver) return;

    if (button.dataset.driverAction === "view") {
        document.getElementById("driverDetailsCard").hidden = false;
        document.getElementById("driverFilter").value = driver.name;
        renderDriver();
        document.getElementById("driverDetailsCard").scrollIntoView({ block: "start" });
    } else if (button.dataset.driverAction === "edit") {
        openDriverEditor(driver);
    } else if (button.dataset.driverAction === "delete") {
        openDriverDeleteConfirmation(driver);
    }
});

document.getElementById("driverDirectoryTable").addEventListener("click", event => {
    if (event.target.closest("[data-open-driver-form]")) openDriverEditor();
});

// 6. DRIVER SELECTION AND EXISTING DELIVERY STATUS WORKFLOW


// 6. DRIVER SELECTION

// 7. DRIVER STATUS UPDATE

document.getElementById("driverTable").addEventListener(
    "change",
    async function(event) {

        if (!event.target.classList.contains("driver-status-update")) {
            return;
        }

        const id = event.target.dataset.id;

        const newStatus = event.target.value;

        const parcel = parcels.find(p => p.id === id);

        if (!parcel) return;

        if (await updateParcelStatus(parcel, newStatus)) showToast("Delivery status updated successfully.", "success");

    }
);

let pendingDriverDeleteName = null;

function openDriverDeleteConfirmation(driver) {
    pendingDriverDeleteName = driver.name;
    const assignedCount = parcels.filter(parcel => parcel.driver === driver.name).length;
    const field = document.getElementById("driverReassignmentField");
    const replacement = document.getElementById("driverDeleteReplacement");
    const message = document.getElementById("driverDeleteMessage");
    const error = document.getElementById("driverDeleteError");
    error.textContent = "";
    error.hidden = true;

    if (backendApiEnabled && driver.accountLinked) {
        message.textContent = `${driver.name} has a linked sign-in account. Remove that account before deleting this driver profile.`;
        field.hidden = true;
        replacement.innerHTML = "";
        document.getElementById("confirmDriverDelete").disabled = true;
    } else if (assignedCount > 0) {
        document.getElementById("confirmDriverDelete").disabled = false;
        message.textContent = `${driver.name} has ${assignedCount} assigned ${assignedCount === 1 ? "parcel" : "parcels"}. Choose another existing driver or unassign the parcels before deleting this profile.`;
        field.hidden = false;
        replacement.innerHTML = [
            '<option value="" selected disabled>Choose an assignment action</option>',
            '<option value="Not Assigned">Unassign all parcels</option>',
            ...drivers.filter(item => item.name !== driver.name).map(item =>
                `<option value="${escapeHTML(item.name)}">Reassign to ${escapeHTML(item.name)}</option>`
            )
        ].join("");
    } else {
        document.getElementById("confirmDriverDelete").disabled = false;
        message.textContent = `${driver.name} has no assigned parcels. Delete this driver profile?`;
        field.hidden = true;
        replacement.innerHTML = "";
    }

    document.getElementById("driverDeleteConfirm").hidden = false;
    document.body.classList.add("driver-confirm-open");
    document.getElementById("cancelDriverDelete").focus();
}

function closeDriverDeleteConfirmation(restoreFocus = true) {
    const deleteName = pendingDriverDeleteName;
    document.getElementById("driverDeleteConfirm").hidden = true;
    document.getElementById("confirmDriverDelete").disabled = false;
    document.body.classList.remove("driver-confirm-open");
    pendingDriverDeleteName = null;

    if (!restoreFocus) return;
    const deleteButton = Array.from(document.querySelectorAll("button[data-driver-action='delete']"))
        .find(button => button.dataset.driverName === deleteName);
    (deleteButton || document.getElementById("addDriverButton")).focus();
}

document.getElementById("cancelDriverDelete").addEventListener("click", () => closeDriverDeleteConfirmation());
document.getElementById("closeDriverDelete").addEventListener("click", () => closeDriverDeleteConfirmation());
document.querySelector("[data-dismiss-driver-confirm]").addEventListener("click", () => closeDriverDeleteConfirmation());

document.getElementById("confirmDriverDelete").addEventListener("click", function() {
    const driver = drivers.find(item => item.name === pendingDriverDeleteName);
    if (!driver) {
        closeDriverDeleteConfirmation(false);
        showToast("This driver profile is no longer available. Refresh the list and try again.", "error");
        return;
    }

    const assignedParcels = parcels.filter(parcel => parcel.driver === driver.name);
    if (backendApiEnabled) {
        (async () => {
            const button = document.getElementById("confirmDriverDelete");
            button.disabled = true;
            try {
                const reassignment = document.getElementById("driverDeleteReplacement").value;
                const replacementDriver = drivers.find(item => item.name === reassignment);
                const replacementDriverId = reassignment === "Not Assigned" ? null : replacementDriver?.id;
                if (assignedParcels.length && reassignment !== "Not Assigned" && !replacementDriverId) throw new Error("Choose another driver or unassign the parcels.");
                await apiRequest(`/api/drivers/${encodeURIComponent(driver.id)}/retire`, {
                    method: "POST", body: JSON.stringify({ replacementDriverId: assignedParcels.length ? replacementDriverId : null })
                });
                closeDriverDeleteConfirmation(false);
                await loadBackendData();
                showToast(`Driver ${driver.name} deleted safely.`, "success");
            } catch (error) {
                const errorRegion = document.getElementById("driverDeleteError");
                errorRegion.textContent = error.message || "Could not delete this driver.";
                errorRegion.hidden = false;
                await loadBackendData();
            } finally {
                button.disabled = false;
            }
        })();
        return;
    }
    let reassignedTo = "";
    if (assignedParcels.length > 0) {
        reassignedTo = document.getElementById("driverDeleteReplacement").value;
        const validReplacement = reassignedTo === "Not Assigned" || drivers.some(item =>
            item.name === reassignedTo && item.name !== driver.name
        );
        if (!validReplacement) {
            const error = document.getElementById("driverDeleteError");
            error.textContent = "Choose another driver or unassign the parcels before continuing.";
            error.hidden = false;
            document.getElementById("driverDeleteReplacement").focus();
            return;
        }

        assignedParcels.forEach(parcel => {
            parcel.driver = reassignedTo;
            if (!Array.isArray(parcel.history)) parcel.history = [];
            parcel.history.push({
                status: reassignedTo === "Not Assigned"
                    ? `Driver Assignment Removed: ${driver.name}`
                    : `Driver Reassigned: ${driver.name} to ${reassignedTo}`,
                time: new Date().toISOString(),
                isInferred: false
            });
        });
    }

    drivers = drivers.filter(item => item.id !== driver.id);
    saveDrivers();
    closeDriverDeleteConfirmation(false);
    refreshDashboard();
    document.getElementById("addDriverButton").focus();
    showToast(assignedParcels.length > 0
        ? (reassignedTo === "Not Assigned"
            ? `${driver.name} deleted; ${assignedParcels.length} ${assignedParcels.length === 1 ? "parcel was" : "parcels were"} unassigned.`
            : `${driver.name} deleted; ${assignedParcels.length} ${assignedParcels.length === 1 ? "parcel was" : "parcels were"} reassigned to ${reassignedTo}.`)
        : `Driver ${driver.name} deleted.`, "success");
});

document.getElementById("driverDeleteConfirm").addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        event.preventDefault();
        closeDriverDeleteConfirmation();
        return;
    }
    if (event.key !== "Tab") return;
    const focusable = Array.from(this.querySelectorAll("button:not([disabled]), select:not([disabled])"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
});


// 8. CUSTOMER TRACKING FORM

const trackingSearchInput = document.getElementById("trackingSearch");
const trackingSearchError = document.getElementById("trackingSearchError");

trackingSearchInput.addEventListener("input", () => {
    trackingSearchInput.removeAttribute("aria-invalid");
    trackingSearchError.hidden = true;
    trackingSearchError.textContent = "";
});

document.getElementById("trackingForm").addEventListener("submit", function(event) {
    event.preventDefault();
    const trackingId = trackingSearchInput.value.trim().toLocaleLowerCase();
    const result = document.getElementById("trackingResult");
    trackingSearchError.hidden = true;
    trackingSearchError.textContent = "";
    trackingSearchInput.removeAttribute("aria-invalid");

    if (!trackingId) {
        trackingSearchError.textContent = "Enter a tracking ID to search for a parcel.";
        trackingSearchError.hidden = false;
        trackingSearchInput.setAttribute("aria-invalid", "true");
        trackingSearchInput.focus();
        result.innerHTML = "";
        return;
    }

    const parcel = parcels.find(item => String(item.id).trim().toLocaleLowerCase() === trackingId);
    if (!parcel) {
        result.innerHTML = `
            <section class="tracking-error-state" role="alert" aria-labelledby="trackingNotFoundTitle">
                <i class="bi bi-search" aria-hidden="true"></i>
                <h3 id="trackingNotFoundTitle">We couldn't find that parcel</h3>
                <p>Check the Tracking ID and try again.</p>
            </section>`;
        return;
    }

    renderTrackingResult(parcel);
});


// 9. DISPLAY CUSTOMER TRACKING RESULT

function renderTrackingResult(parcel) {
    const result = document.getElementById("trackingResult");
    const customerStatus = getCustomerStatusLabel(parcel.status);
    const historyEntries = getCustomerHistoryEntries(parcel);
    const hasInferredHistory = Array.isArray(parcel.history) && parcel.history.some(entry => entry && entry.isInferred === true);
    const historyHTML = historyEntries.length
        ? historyEntries.map(item => `
            <li class="timeline-item">
                <span class="timeline-dot" aria-hidden="true"><i class="bi bi-check-lg"></i></span>
                <div>
                    <h4>${escapeHTML(item.label)}</h4>
                    <time datetime="${escapeHTML(item.time || "")}">${escapeHTML(item.formattedDate)}</time>
                </div>
            </li>`).join("")
        : `<li class="tracking-history-empty">${hasInferredHistory ? "No verified delivery history is available; the current status is shown above." : "No delivery history is available yet."}</li>`;

    const assignedDriver = parcel.driver && parcel.driver !== "Not Assigned"
        ? escapeHTML(parcel.driver)
        : "Not assigned";
    const driverProfile = drivers.find(driver => driver.name === parcel.driver);
    const existingRating = ratings.find(rating => rating.parcelId.toLocaleLowerCase() === String(parcel.id).toLocaleLowerCase());
    const ratingSection = renderCustomerRatingSection(parcel, driverProfile, existingRating);

    result.innerHTML = `
        <article class="tracking-result-card" aria-labelledby="trackingParcelTitle">
            <header class="tracking-result-header">
                <div>
                    <span class="tracking-result-label">Tracking ID</span>
                    <h3 class="tracking-text" id="trackingParcelTitle">${escapeHTML(parcel.id)}</h3>
                </div>
                <span class="status-badge ${parcel.status === "Delivered" ? "status-delivered" : parcel.status === "Failed" ? "status-failed" : parcel.status === "Out for Delivery" ? "status-out-for-delivery" : "status-pending"}">${escapeHTML(customerStatus)}</span>
            </header>

            <dl class="tracking-meta">
                <div><dt>Recipient</dt><dd>${escapeHTML(parcel.customer)}</dd></div>
                <div><dt>Destination</dt><dd>${escapeHTML(parcel.destination)}</dd></div>
                <div><dt>Assigned driver</dt><dd>${assignedDriver}</dd></div>
                <div><dt>Current status</dt><dd>${escapeHTML(customerStatus)}</dd></div>
            </dl>

            <section class="tracking-history" aria-labelledby="trackingHistoryHeading">
                <div class="tracking-section-heading">
                    <h4 id="trackingHistoryHeading">Delivery history</h4>
                    <span>Oldest first</span>
                </div>
                <ol class="tracking-timeline">${historyHTML}</ol>
            </section>

            ${ratingSection}
        </article>`;
}

function getCustomerStatusLabel(status) {
    return status === "Out for Delivery" ? "In Transit" : status;
}

function getCustomerHistoryEntries(parcel) {
    const customerLabels = {
        "Parcel Registered": "Parcel registered",
        "Pending": "Pending",
        "Out for Delivery": "In Transit",
        "Delivered": "Delivered",
        "Failed": "Delivery attempt failed"
    };

    return (Array.isArray(parcel.history) ? parcel.history : [])
        .map((entry, index) => {
            if (!entry || typeof entry.status !== "string") return null;
            if (entry.isInferred === true) return null;
            const label = customerLabels[entry.status];
            if (!label) return null;
            const date = entry.time ? new Date(entry.time) : new Date(Number.NaN);
            const validTime = !Number.isNaN(date.getTime());
            const verifiedTime = entry.isInferred === false && validTime;
            return {
                label,
                time: verifiedTime ? date.toISOString() : "",
                sortTime: verifiedTime ? date.getTime() : Number.MAX_SAFE_INTEGER,
                index,
                formattedDate: verifiedTime
                    ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
                    : entry.isInferred === false ? "Date unavailable" : "Date not verified"
            };
        })
        .filter(Boolean)
        .sort((first, second) => first.sortTime - second.sortTime || first.index - second.index);
}

function renderCustomerRatingSection(parcel, driverProfile, existingRating) {
    if (backendApiEnabled) {
        if (existingRating) {
            return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading"><h4 id="customerRatingHeading">Customer rating</h4><p>Rating saved: <strong>${Number(existingRating.value)} out of 5 stars</strong>.</p></section>`;
        }
        if (parcel.status !== "Delivered") return "";
        const trackingPath = parcel.publicTrackingPath;
        return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading"><h4 id="customerRatingHeading">Customer rating</h4><p>Customers can submit one rating from the secure customer tracking page.</p>${trackingPath ? `<a href="${escapeHTML(trackingPath)}" target="_blank" rel="noopener noreferrer">Open customer tracking page</a>` : ""}</section>`;
    }
    if (existingRating) {
        return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading">
            <h4 id="customerRatingHeading">Driver rating</h4>
            <p class="customer-rating-confirmation" role="status"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Rating submitted: <strong>${existingRating.value} out of 5 stars</strong>.</p>
        </section>`;
    }

    if (parcel.status !== "Delivered") return "";

    if (!driverProfile) {
        return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading">
            <h4 id="customerRatingHeading">Rate your delivery</h4>
            <p>${!parcel.driver || parcel.driver === "Not Assigned" ? "This parcel has no assigned driver to rate." : "This parcel's assigned driver profile is unavailable."}</p>
        </section>`;
    }

    if (!ratingStorageAvailable) {
        return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading">
            <h4 id="customerRatingHeading">Rate your delivery</h4>
            <p>Ratings cannot be saved in this browser right now. Please try again later.</p>
        </section>`;
    }

    const starOptions = [1, 2, 3, 4, 5].map(value => `
        <label class="customer-rating-option" data-value="${value}" for="customerRating${value}">
            <input class="customer-rating-input" id="customerRating${value}" type="radio" name="customerRating" value="${value}" required>
            <span class="customer-rating-star"><i class="bi bi-star-fill" aria-hidden="true"></i><span class="visually-hidden">${value} ${value === 1 ? "star" : "stars"}</span></span>
        </label>`).join("");

    return `<section class="customer-rating-panel" aria-labelledby="customerRatingHeading">
        <h4 id="customerRatingHeading">Rate your delivery</h4>
        <p>Your parcel was delivered by ${escapeHTML(driverProfile.name)}. Share a rating for this delivery.</p>
        <form id="customerRatingForm" data-parcel-id="${escapeHTML(parcel.id)}" data-driver-id="${escapeHTML(driverProfile.id)}" data-driver-name="${escapeHTML(driverProfile.name)}" novalidate>
            <fieldset class="customer-rating-fieldset" aria-describedby="customerRatingHelp customerRatingError">
                <legend>Choose a rating from 1 to 5 stars</legend>
                <div class="customer-rating-stars">${starOptions}</div>
            </fieldset>
            <label class="form-label" for="customerRatingFeedback">Feedback <span class="text-muted fw-normal">(optional)</span></label>
            <textarea class="form-control customer-rating-feedback" id="customerRatingFeedback" name="feedback" maxlength="500" rows="3" aria-describedby="customerRatingHelp"></textarea>
            <small class="form-text" id="customerRatingHelp">One rating is allowed for each delivered parcel. Do not include private contact details.</small>
            <p class="customer-rating-error" id="customerRatingError" role="alert" hidden></p>
            <button class="sc-btn sc-btn-primary customer-rating-submit" type="submit"><i class="bi bi-star" aria-hidden="true"></i> Submit rating</button>
        </form>
    </section>`;
}

document.getElementById("trackingResult").addEventListener("submit", event => {
    const form = event.target.closest("#customerRatingForm");
    if (!form) return;
    event.preventDefault();

    const parcelId = form.dataset.parcelId;
    const parcel = parcels.find(item => String(item.id).toLocaleLowerCase() === parcelId.toLocaleLowerCase());
    const currentDriver = parcel && drivers.find(driver => driver.name === parcel.driver);
    const selectedRating = form.querySelector('input[name="customerRating"]:checked');
    const error = form.querySelector("#customerRatingError");
    error.hidden = true;
    error.textContent = "";

    if (!parcel || parcel.status !== "Delivered") {
        error.textContent = "A rating is available only after this parcel is delivered.";
        error.hidden = false;
        return;
    }
    if (!currentDriver || currentDriver.id !== form.dataset.driverId) {
        error.textContent = "The parcel's assigned driver changed. Search for this parcel again before rating it.";
        error.hidden = false;
        return;
    }
    if (hasParcelRating(parcel.id)) {
        renderTrackingResult(parcel);
        showToast("A rating has already been submitted for this parcel.", "info");
        return;
    }
    if (!selectedRating) {
        error.textContent = "Choose a star rating before submitting.";
        error.hidden = false;
        form.querySelector(".customer-rating-input").focus();
        return;
    }
    if (!ratingStorageAvailable) {
        error.textContent = "Ratings cannot be saved in browser storage right now.";
        error.hidden = false;
        return;
    }

    const rating = {
        id: `rating-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        parcelId: String(parcel.id),
        driverId: currentDriver.id,
        driverName: currentDriver.name,
        value: Number(selectedRating.value),
        feedback: form.querySelector("#customerRatingFeedback").value.trim(),
        submittedAt: new Date().toISOString()
    };
    ratings.push(rating);
    if (!saveRatings()) {
        ratings.pop();
        return;
    }

    refreshDashboard();
    renderTrackingResult(parcel);
    showToast("Thank you. Your delivery rating was submitted.", "success");
});

document.getElementById("trackingResult").addEventListener("change", event => {
    if (!event.target.matches(".customer-rating-input")) return;
    const selectedValue = Number(event.target.value);
    event.target.form.querySelectorAll(".customer-rating-option").forEach(option => {
        option.classList.toggle("is-selected", Number(option.dataset.value) <= selectedValue);
    });
});


// 10. FILTERED REPORTS AND DELIVERY ANALYTICS

let reportChart = null;

function syncReportDriverFilter() {
    const select = document.getElementById("reportDriverFilter");
    const selectedId = select.value;
    select.innerHTML = [
        '<option value="">All drivers</option>',
        '<option value="__unassigned__">Not assigned</option>',
        ...drivers.map(driver => `<option value="${escapeHTML(driver.id)}">${escapeHTML(driver.name)}</option>`)
    ].join("");
    select.value = drivers.some(driver => driver.id === selectedId) || selectedId === "__unassigned__"
        ? selectedId
        : "";
}

function getFilteredReportParcels() {
    const query = document.getElementById("reportSearch").value.trim().toLocaleLowerCase();
    const selectedStatus = document.getElementById("reportStatusFilter").value;
    const selectedDriverId = document.getElementById("reportDriverFilter").value;
    const dateFrom = document.getElementById("reportDateFrom").value;
    const dateTo = document.getElementById("reportDateTo").value;
    const selectedDriver = drivers.find(driver => driver.id === selectedDriverId);

    if (!isReportDateRangeValid(dateFrom, dateTo)) return [];

    return parcels.filter(parcel => {
        const driverName = parcel.driver || "Not Assigned";
        const matchesQuery = [parcel.id, parcel.customer, parcel.destination, driverName]
            .some(value => String(value || "").toLocaleLowerCase().includes(query));
        const matchesStatus = !selectedStatus || parcel.status === selectedStatus;
        const matchesDriver = !selectedDriverId
            ? true
            : selectedDriverId === "__unassigned__"
                ? !parcel.driver || parcel.driver === "Not Assigned"
                : Boolean(selectedDriver && parcel.driver === selectedDriver.name);
        const matchesDateRange = parcelMatchesReportDateRange(parcel, dateFrom, dateTo);
        return matchesQuery && matchesStatus && matchesDriver && matchesDateRange;
    });
}

function getLastRecordedEventTimestamp(parcel) {
    const timestamps = (Array.isArray(parcel.history) ? parcel.history : [])
        .map(item => item && item.isInferred === false && item.time ? Date.parse(item.time) : Number.NaN)
        .filter(Number.isFinite);
    return timestamps.length ? Math.max(...timestamps) : null;
}

function getTrustedDeliveryTimestamp(parcel) {
    if (!parcel || parcel.status !== "Delivered") return null;
    const timestamps = (Array.isArray(parcel.history) ? parcel.history : [])
        .filter(item => item && item.status === "Delivered" && item.isInferred === false && item.time)
        .map(item => Date.parse(item.time))
        .filter(Number.isFinite);
    return timestamps.length ? Math.max(...timestamps) : null;
}

function isReportDateRangeValid(dateFrom, dateTo) {
    return !dateFrom || !dateTo || dateFrom <= dateTo;
}

function parcelMatchesReportDateRange(parcel, dateFrom, dateTo) {
    if (!dateFrom && !dateTo) return true;
    const timestamp = getLastRecordedEventTimestamp(parcel);
    if (timestamp === null) return false;

    const start = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const end = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
    if ((dateFrom && !Number.isFinite(start)) || (dateTo && !Number.isFinite(end))) return false;
    return timestamp >= start && timestamp <= end;
}

function getReportMetrics(reportParcels) {
    const metrics = { total: reportParcels.length, delivered: 0, pending: 0, outForDelivery: 0, failed: 0, other: 0 };
    reportParcels.forEach(parcel => {
        if (parcel.status === "Delivered") metrics.delivered += 1;
        else if (parcel.status === "Pending") metrics.pending += 1;
        else if (parcel.status === "Out for Delivery") metrics.outForDelivery += 1;
        else if (parcel.status === "Failed") metrics.failed += 1;
        else metrics.other += 1;
    });
    metrics.resolved = metrics.delivered + metrics.failed;
    metrics.successRate = metrics.resolved
        ? metrics.delivered / metrics.resolved * 100
        : null;
    metrics.delayed = globalThis.SmartCourierMetrics.getDelayedDeliveryCount(reportParcels);
    return metrics;
}

function renderReportChart(metrics) {
    const canvas = document.getElementById("reportChart");
    const chartRegion = document.getElementById("reportChartRegion");
    const emptyState = document.getElementById("reportChartEmpty");
    if (!canvas || !chartRegion || !emptyState) return;
    if (reportChart) {
        reportChart.destroy();
        reportChart = null;
    }
    if (metrics.total === 0) {
        chartRegion.hidden = true;
        emptyState.hidden = false;
        document.getElementById("reportChartDescription").textContent = "No parcel data matches the selected report filters.";
        return;
    }

    chartRegion.hidden = false;
    emptyState.hidden = true;
    if (typeof Chart === "undefined") {
        chartRegion.hidden = true;
        emptyState.hidden = false;
        emptyState.textContent = "The status chart is unavailable because Chart.js did not load.";
        return;
    }

    const labels = ["Delivered", "Pending", "Out for Delivery", "Failed"];
    const values = [metrics.delivered, metrics.pending, metrics.outForDelivery, metrics.failed];
    const colors = [
        getDesignColor("--status-delivered-text"),
        getDesignColor("--status-pending-text"),
        getDesignColor("--status-transit-text"),
        getDesignColor("--status-failed-text")
    ];
    if (metrics.other > 0) {
        labels.push("Other status");
        values.push(metrics.other);
        colors.push(getDesignColor("--color-primary"));
    }
    document.getElementById("reportChartDescription").textContent = labels
        .map((label, index) => `${label}: ${values[index]}`)
        .join(". ") + ".";

    reportChart = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels,
            datasets: [{
                label: "Parcels",
                data: values,
                backgroundColor: colors,
                borderColor: getDesignColor("--color-surface"),
                borderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: getDesignColor("--color-text-secondary"),
                        usePointStyle: true,
                        pointStyle: "circle",
                        padding: 16,
                        font: { family: getDesignColor("--font-family-sans"), size: 12 }
                    }
                }
            }
        }
    });
}

function getDriverRatingsInReport(driver, reportParcels) {
    if (!ratingStorageAvailable) return { average: null, count: null, unavailable: true };
    const matchingParcelIds = new Set(reportParcels.map(parcel => String(parcel.id).toLocaleLowerCase()));
    const driverRatings = ratings.filter(rating =>
        rating.driverId === driver.id && matchingParcelIds.has(rating.parcelId.toLocaleLowerCase())
    );
    return {
        average: driverRatings.length
            ? driverRatings.reduce((total, rating) => total + rating.value, 0) / driverRatings.length
            : null,
        count: driverRatings.length,
        unavailable: false
    };
}

function renderDriverPerformance(reportParcels) {
    const table = document.getElementById("driverPerformance");
    if (!table) return;
    if (drivers.length === 0) {
        table.innerHTML = '<tr><td colspan="7"><div class="report-empty-state">No driver profiles are available.</div></td></tr>';
        return;
    }

    const filteredDriverId = document.getElementById("reportDriverFilter").value;
    if (filteredDriverId === "__unassigned__") {
        const unassigned = reportParcels.filter(parcel => !parcel.driver || parcel.driver === "Not Assigned");
        const metrics = getReportMetrics(unassigned);
        table.innerHTML = `<tr>
            <td class="driver-name-cell">Not assigned</td>
            <td class="report-number">${metrics.total}</td>
            <td class="report-number">${metrics.outForDelivery}</td>
            <td class="report-number">${metrics.delivered}</td>
            <td class="report-number">${metrics.failed}</td>
            <td class="report-number">—</td>
            <td class="report-number">0</td>
        </tr>`;
        return;
    }
    const driversToShow = filteredDriverId && filteredDriverId !== "__unassigned__"
        ? drivers.filter(driver => driver.id === filteredDriverId)
        : drivers;
    if (driversToShow.length === 0) {
        table.innerHTML = '<tr><td colspan="7"><div class="report-empty-state">No driver matches this filter.</div></td></tr>';
        return;
    }

    table.innerHTML = driversToShow.map(driver => {
        const assigned = reportParcels.filter(parcel => parcel.driver === driver.name);
        const workload = {
            assigned: assigned.length,
            outForDelivery: assigned.filter(parcel => parcel.status === "Out for Delivery").length,
            delivered: assigned.filter(parcel => parcel.status === "Delivered").length,
            failed: assigned.filter(parcel => parcel.status === "Failed").length
        };
        const rating = getDriverRatingsInReport(driver, reportParcels);
        return `<tr>
            <td class="driver-name-cell">${escapeHTML(driver.name)}</td>
            <td class="report-number">${workload.assigned}</td>
            <td class="report-number">${workload.outForDelivery}</td>
            <td class="report-number">${workload.delivered}</td>
            <td class="report-number">${workload.failed}</td>
            <td class="report-number">${rating.unavailable ? "Unavailable" : rating.average === null ? "—" : `${rating.average.toFixed(1)} / 5`}</td>
            <td class="report-number">${rating.unavailable ? "—" : rating.count}</td>
        </tr>`;
    }).join("");
}

function getLastRecordedEventDate(parcel) {
    const timestamp = getLastRecordedEventTimestamp(parcel);
    if (timestamp === null) return "Unavailable";
    return new Date(timestamp).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function renderReports() {
    syncReportDriverFilter();
    const dateFrom = document.getElementById("reportDateFrom").value;
    const dateTo = document.getElementById("reportDateTo").value;
    const dateError = document.getElementById("reportDateFilterError");
    const validDateRange = isReportDateRangeValid(dateFrom, dateTo);
    dateError.hidden = validDateRange;
    const filteredParcels = getFilteredReportParcels();
    const metrics = getReportMetrics(filteredParcels);

    document.getElementById("reportTotal").textContent = metrics.total.toLocaleString();
    document.getElementById("reportDelivered").textContent = metrics.delivered.toLocaleString();
    document.getElementById("reportFailed").textContent = metrics.failed.toLocaleString();
    document.getElementById("reportDelayed").textContent = metrics.delayed.count === null ? "—" : metrics.delayed.count.toLocaleString();
    document.getElementById("reportDelayedHelp").textContent = metrics.delayed.eligible
        ? `${metrics.delayed.eligible} records with reliable ETA and outcome dates`
        : "No reliable ETA and completion data";
    document.getElementById("reportSuccessRate").textContent = metrics.successRate === null
        ? "—"
        : `${metrics.successRate.toFixed(1)}%`;
    document.getElementById("reportSuccessHelp").textContent = metrics.successRate === null
        ? "No completed delivery outcomes"
        : `${metrics.delivered} delivered ÷ ${metrics.resolved} completed outcomes`;
    document.getElementById("reportResults").textContent = `${metrics.total.toLocaleString()} matching ${metrics.total === 1 ? "parcel" : "parcels"}`;

    renderReportChart(metrics);
    renderDriverPerformance(filteredParcels);

    const reportTable = document.getElementById("reportTable");
    if (!reportTable) return;
    if (filteredParcels.length === 0) {
        const hasParcels = parcels.length > 0;
        reportTable.innerHTML = `<tr><td colspan="8"><div class="report-empty-state">${hasParcels ? "No parcels match these filters. Clear filters or try another search." : "No parcel records are available yet."}</div></td></tr>`;
        return;
    }

    reportTable.innerHTML = filteredParcels.map(parcel => `
        <tr>
            <td><span class="tracking-text">${escapeHTML(parcel.id)}</span></td>
            <td>${escapeHTML(parcel.customer)}</td>
            <td>${escapeHTML(parcel.destination)}</td>
            <td>${escapeHTML(parcel.driver || "Not Assigned")}</td>
            <td>${getStatusBadge(parcel.status)}</td>
            <td>${escapeHTML(getLastRecordedEventDate(parcel))}</td>
            <td>${escapeHTML(parcel.estimatedDeliveryAt ? new Date(parcel.estimatedDeliveryAt).toLocaleString() : "Not provided")}</td>
            <td>${escapeHTML(parcel.deliveredAt ? new Date(parcel.deliveredAt).toLocaleString() : "Unverified / not delivered")}</td>
        </tr>`).join("");
}

function toCsvCell(value) {
    let cell = String(value ?? "");
    if (/^[\s]*[=+\-@]/.test(cell)) cell = `'${cell}`;
    return `"${cell.replace(/"/g, '""')}"`;
}

function exportFilteredReportCsv() {
    const filteredParcels = getFilteredReportParcels();
    if (filteredParcels.length === 0) {
        showToast("There are no matching parcel rows to export.", "info");
        return;
    }
    const headers = ["Tracking ID", "Recipient", "Destination", "Assigned Driver", "Delivery Status", "Last Activity (verified)", "Estimated Delivery (scheduled)", "Delivered At (actual)", "Customer Rating (1-5)"];
    const rows = filteredParcels.map(parcel => {
        const rating = ratings.find(item => item.parcelId.toLocaleLowerCase() === String(parcel.id).toLocaleLowerCase());
        return [parcel.id, parcel.customer, parcel.destination, parcel.driver || "Not Assigned", parcel.status, getLastRecordedEventDate(parcel), parcel.estimatedDeliveryAt || "", parcel.deliveredAt || "", rating ? rating.value : ""];
    });
    const csv = [headers, ...rows].map(row => row.map(toCsvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smartcourier-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${filteredParcels.length} parcel ${filteredParcels.length === 1 ? "row" : "rows"} exported as CSV.`, "success");
}

document.getElementById("reportSearch").addEventListener("input", renderReports);
document.getElementById("reportStatusFilter").addEventListener("change", renderReports);
document.getElementById("reportDriverFilter").addEventListener("change", renderReports);
document.getElementById("reportDateFrom").addEventListener("change", renderReports);
document.getElementById("reportDateTo").addEventListener("change", renderReports);
document.getElementById("clearReportFilters").addEventListener("click", () => {
    document.getElementById("reportSearch").value = "";
    document.getElementById("reportStatusFilter").value = "";
    document.getElementById("reportDriverFilter").value = "";
    document.getElementById("reportDateFrom").value = "";
    document.getElementById("reportDateTo").value = "";
    renderReports();
    document.getElementById("reportSearch").focus();
});
document.getElementById("exportReportCsv").addEventListener("click", exportFilteredReportCsv);


// 13. PRINT REPORT

document.getElementById("printReport").addEventListener(
    "click",
    function() {

        document.querySelector('[data-page="reports"]').click();

        setTimeout(function() {
            window.print();
        }, 300);

    }
);


// 14. EXTEND DASHBOARD REFRESH

const previousRefreshDashboard = refreshDashboard;

refreshDashboard = function() {

    previousRefreshDashboard();

    syncDriverSelects();
    renderDriverDirectory();
    renderDispatcher();

    renderDriver();

    renderReports();

};


// 15. INITIALIZE HISTORY AND REFRESH ALL MODULES

initializeParcelHistory();

refreshDashboard();
if (storageIssue) {
    showToast(storageIssue, "warning");
}
if (driverStorageIssue) {
    showToast(driverStorageIssue, "warning");
}
if (ratingStorageIssue) {
    showToast(ratingStorageIssue, "warning");
}

document.querySelector('[data-page="reports"]').addEventListener(
    "click",
    function() {
        setTimeout(renderReports, 100);
    }
);

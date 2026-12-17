const statusLabels = { Pending: "Pending", "In Transit": "In Transit", "Out for Delivery": "Out for Delivery", Delivered: "Delivered", Failed: "Failed" };
const stopsRegion = document.getElementById("driverStops");
const historyRegion = document.getElementById("driverHistory");
const pageError = document.getElementById("driverPageError");
const failureDialog = document.getElementById("driverFailureDialog");
let currentUser = null;
let assignedParcels = [];
let failureParcel = null;

async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...options, headers, credentials: "same-origin" });
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.error?.message || `Request failed (${response.status}).`);
  return payload?.data;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function statusBadge(status) {
  const className = { Pending: "pending", "In Transit": "in-transit", "Out for Delivery": "out-for-delivery", Delivered: "delivered", Failed: "failed" }[status] || "pending";
  return `<span class="status-badge status-${className}">${escapeHTML(statusLabels[status] || status)}</span>`;
}

function formatDate(value) {
  if (!value || Number.isNaN(new Date(value).valueOf())) return "No ETA recorded";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function renderStops() {
  const active = assignedParcels.filter(parcel => parcel.status !== "Delivered");
  active.sort((a, b) => (a.estimatedDeliveryAt || "9999").localeCompare(b.estimatedDeliveryAt || "9999"));
  document.getElementById("driverStopCount").textContent = `${active.length} active assigned ${active.length === 1 ? "parcel" : "parcels"}`;
  if (!active.length) {
    stopsRegion.innerHTML = '<div class="driver-empty-state"><strong>No active delivery stops</strong><span>You have no assigned parcels awaiting delivery.</span></div>';
    return;
  }
  stopsRegion.innerHTML = active.map(parcel => {
    const actions = [];
    if (parcel.status === "Pending") actions.push(`<button class="sc-btn sc-btn-secondary" type="button" data-driver-status="In Transit" data-tracking-id="${escapeHTML(parcel.trackingId)}">Start delivery</button>`);
    if (parcel.status === "In Transit") actions.push(`<button class="sc-btn sc-btn-secondary" type="button" data-driver-status="Out for Delivery" data-tracking-id="${escapeHTML(parcel.trackingId)}">Mark Out for Delivery</button>`);
    if (parcel.status === "Out for Delivery") actions.push(`<button class="sc-btn sc-btn--primary" type="button" data-driver-status="Delivered" data-tracking-id="${escapeHTML(parcel.trackingId)}">Mark delivered</button>`);
    if (parcel.status === "Out for Delivery") actions.push(`<button class="sc-btn sc-btn-secondary" type="button" data-driver-failure="${escapeHTML(parcel.trackingId)}">Record failed attempt</button>`);
    if (parcel.status === "Failed") actions.push(`<button class="sc-btn sc-btn-secondary" type="button" data-driver-redelivery="${escapeHTML(parcel.trackingId)}">Start redelivery</button>`);
    return `<article class="driver-stop-card"><div class="driver-stop-top"><span class="driver-stop-id">${escapeHTML(parcel.trackingId)}</span>${statusBadge(parcel.status)}</div><h3 class="driver-stop-recipient">${escapeHTML(parcel.recipient)}</h3><p class="driver-stop-destination">${escapeHTML(parcel.destination)}</p><div class="driver-stop-meta"><span><i class="bi bi-clock" aria-hidden="true"></i> ${escapeHTML(formatDate(parcel.estimatedDeliveryAt))}</span></div>${parcel.phone ? `<p class="driver-stop-meta"><a href="tel:${escapeHTML(parcel.phone)}"><i class="bi bi-telephone" aria-hidden="true"></i> ${escapeHTML(parcel.phone)}</a></p>` : ""}<div class="driver-stop-actions">${actions.join("")}</div></article>`;
  }).join("");
}

function renderHistory(items) {
  if (!items.length) {
    historyRegion.innerHTML = '<tr><td colspan="5"><div class="driver-empty-state"><strong>No delivery history yet</strong><span>Confirmed status updates from this account will appear here.</span></div></td></tr>';
    return;
  }
  historyRegion.innerHTML = items.map(item => `<tr><td>${escapeHTML(item.parcel_id)}</td><td>${escapeHTML(item.recipient)}</td><td>${escapeHTML(item.destination)}</td><td>${statusBadge(item.status)}</td><td>${escapeHTML(formatDate(item.occurred_at))}</td></tr>`).join("");
}

async function refreshDriverData() {
  pageError.hidden = true;
  try {
    const [parcels, history] = await Promise.all([apiRequest("/api/parcels"), apiRequest("/api/driver/history")]);
    assignedParcels = parcels.map(parcel => ({ trackingId: parcel.trackingId, recipient: parcel.recipient, phone: parcel.phone, destination: parcel.destination, status: parcel.status, estimatedDeliveryAt: parcel.estimatedDeliveryAt, history: parcel.history || [] }));
    renderStops();
    renderHistory(history);
  } catch (error) {
    pageError.textContent = `Could not refresh your delivery information: ${error.message}`;
    pageError.hidden = false;
  }
}

function fileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("The proof file could not be read."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.readAsDataURL(file);
  });
}

document.getElementById("driverStops").addEventListener("click", async event => {
  const redeliveryButton = event.target.closest("[data-driver-redelivery]");
  if (redeliveryButton) {
    const trackingId = redeliveryButton.dataset.driverRedelivery;
    if (!window.confirm(`Start a new delivery attempt for ${trackingId}? The previous failure will remain in the history.`)) return;
    redeliveryButton.disabled = true;
    try {
      await apiRequest(`/api/parcels/${encodeURIComponent(trackingId)}/redelivery`, { method: "POST", body: JSON.stringify({}) });
      showToast(`Redelivery for ${trackingId} started.`, "success");
      await refreshDriverData();
    } catch (error) {
      showToast(error.message || "Redelivery could not be started.", "error");
      redeliveryButton.disabled = false;
    }
    return;
  }
  const statusButton = event.target.closest("[data-driver-status]");
  if (statusButton) {
    statusButton.disabled = true;
    try {
      await apiRequest(`/api/driver/parcels/${encodeURIComponent(statusButton.dataset.trackingId)}/status`, { method: "PATCH", body: JSON.stringify({ status: statusButton.dataset.driverStatus }) });
      showToast(`Parcel ${statusButton.dataset.trackingId} updated.`, "success");
      await refreshDriverData();
    } catch (error) { showToast(error.message || "The parcel status could not be updated.", "error"); statusButton.disabled = false; }
    return;
  }
  const failureButton = event.target.closest("[data-driver-failure]");
  if (failureButton) {
    failureParcel = assignedParcels.find(parcel => parcel.trackingId === failureButton.dataset.driverFailure) || null;
    if (!failureParcel) return;
    document.getElementById("driverFailureParcel").textContent = `${failureParcel.trackingId} · ${failureParcel.recipient}`;
    document.getElementById("driverFailureForm").reset();
    document.getElementById("driverFailureError").hidden = true;
    failureDialog.showModal();
    document.getElementById("driverFailureReason").focus();
  }
});

document.getElementById("driverFailureForm").addEventListener("submit", async event => {
  event.preventDefault();
  if (!failureParcel || !event.currentTarget.reportValidity()) return;
  const submit = document.getElementById("driverFailureSubmit");
  const errorRegion = document.getElementById("driverFailureError");
  submit.disabled = true;
  submit.setAttribute("aria-busy", "true");
  errorRegion.hidden = true;
  try {
    const file = document.getElementById("driverProof").files[0];
    const proof = file ? { filename: file.name, contentType: file.type, base64: await fileAsBase64(file) } : null;
    await apiRequest(`/api/parcels/${encodeURIComponent(failureParcel.trackingId)}/failure`, { method: "POST", body: JSON.stringify({ reason: document.getElementById("driverFailureReason").value, customerNote: document.getElementById("driverCustomerNote").value.trim(), proof }) });
    const id = failureParcel.trackingId;
    failureDialog.close();
    showToast(`Failed delivery attempt for ${id} was saved.`, "success");
    failureParcel = null;
    await refreshDriverData();
  } catch (error) {
    errorRegion.textContent = error.message || "The failed delivery could not be saved.";
    errorRegion.hidden = false;
  } finally {
    submit.disabled = false;
    submit.removeAttribute("aria-busy");
  }
});

function closeFailureDialog() { failureDialog.close(); failureParcel = null; }
document.getElementById("driverFailureClose").addEventListener("click", closeFailureDialog);
document.getElementById("driverFailureCancel").addEventListener("click", closeFailureDialog);
document.getElementById("driverRefresh").addEventListener("click", refreshDriverData);
document.getElementById("driverSignOut").addEventListener("click", async event => {
  event.currentTarget.disabled = true;
  try { await apiRequest("/api/auth/logout", { method: "POST" }); }
  finally { window.location.replace("/driver/login"); }
});

(async function initializeDriverPortal() {
  try {
    const data = await apiRequest("/api/auth/me");
    currentUser = data.user;
    if (currentUser.role !== "driver" || !currentUser.driver_id) {
      await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
      window.location.replace("/driver/login");
      return;
    }
    document.getElementById("driverIdentity").textContent = currentUser.email;
    await refreshDriverData();
  } catch {
    window.location.replace("/driver/login");
  }
})();

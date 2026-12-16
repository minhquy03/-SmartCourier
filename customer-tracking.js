const lookupForm = document.getElementById("customerLookupForm");
const tokenInput = document.getElementById("customerToken");
const lookupButton = document.getElementById("customerLookupButton");
const lookupError = document.getElementById("customerLookupError");
const resultRegion = document.getElementById("customerResult");
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
let lookupGeneration = 0;

function tokenFromInput(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    const match = url.pathname.match(/^\/track\/([A-Za-z0-9_-]{43})\/?$/);
    return match ? match[1] : "";
  } catch {
    return trimmed;
  }
}

function customerStatusLabel(status) {
  return status;
}

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function formatEventDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function renderDeliveryJourney(data) {
  const events = Array.isArray(data.events) ? data.events : [];
  const failed = data.status === "Failed";
  const currentIndex = ({ Pending: 0, "In Transit": 1, "Out for Delivery": 2, Delivered: 3, Failed: 3 })[data.status] ?? 0;
  const stages = [
    { key: "registered", label: "Parcel Registered", matches: event => event.eventType === "created" || event.label === "Parcel registered" },
    { key: "transit", label: "In Transit", matches: event => event.status === "In Transit" },
    { key: "out-for-delivery", label: "Out for Delivery", matches: event => event.status === "Out for Delivery" },
    failed
      ? { key: "failed", label: "Failed", matches: event => event.status === "Failed", failed: true }
      : { key: "delivered", label: "Delivered", matches: event => event.status === "Delivered" }
  ];
  return `<ol class="customer-timeline" aria-label="Delivery progress">${stages.map((stage, index) => {
    const state = index < currentIndex ? "completed" : index === currentIndex ? (stage.failed ? "failed-current" : "current") : "upcoming";
    const event = [...events].reverse().find(item => stage.matches(item) && item.occurredAt && !Number.isNaN(new Date(item.occurredAt).valueOf()));
    const time = event ? `<time datetime="${safeText(event.occurredAt)}">${safeText(formatEventDate(event.occurredAt))}</time>` : `<span class="customer-stage-date">${state === "upcoming" ? "Not reached" : "Date unavailable"}</span>`;
    return `<li class="is-${state}"${state === "current" || state === "failed-current" ? ' aria-current="step"' : ""}><span class="customer-timeline-dot" aria-hidden="true"><i class="bi ${state === "completed" ? "bi-check-lg" : stage.failed ? "bi-exclamation-lg" : state === "current" ? "bi-circle-fill" : "bi-circle"}"></i></span><div><p class="customer-timeline-label">${stage.label}</p>${time}</div></li>`;
  }).join("")}</ol>`;
}

function renderTracking(data) {
  const status = safeText(data.status);
  const recipient = safeText(data.recipientFirstName);
  const trackingReference = safeText(data.trackingReference);
  const destination = safeText(data.destinationArea);
  const statusIcon = data.status === "Delivered" ? "bi-check-circle-fill" : data.status === "Failed" ? "bi-exclamation-circle-fill" : "bi-truck";
  const timeline = renderDeliveryJourney(data);
  const lastFailure = data.lastFailure || (data.status === "Failed" ? { reason: data.failureReason, customerNote: data.failureCustomerNote, attemptedAt: data.failedAttemptAt, isCurrent: true } : null);
  const failedDetails = lastFailure ? `<section class="customer-failed-note" aria-labelledby="customerFailureTitle"><h3 id="customerFailureTitle"><i class="bi bi-info-circle" aria-hidden="true"></i> ${lastFailure.isCurrent ? "Delivery attempt update" : "Previous delivery attempt"}</h3><p>${lastFailure.isCurrent ? "This delivery could not be completed." : "A previous delivery attempt could not be completed. The parcel is being processed for another attempt."}</p>${lastFailure.reason ? `<p><strong>Reason:</strong> ${safeText(lastFailure.reason)}</p>` : ""}${lastFailure.customerNote ? `<p>${safeText(lastFailure.customerNote)}</p>` : ""}${lastFailure.attemptedAt ? `<p><strong>Attempted:</strong> <time datetime="${safeText(lastFailure.attemptedAt)}">${safeText(formatEventDate(lastFailure.attemptedAt))}</time></p>` : ""}<p>Please contact the sender if you need assistance.</p></section>` : "";

  resultRegion.innerHTML = `<article class="customer-status-card" aria-labelledby="customerParcelTitle"><div class="customer-result-top"><div><p class="customer-result-reference">Tracking reference · ${trackingReference}</p><h2 class="customer-result-name" id="customerParcelTitle">${recipient ? `Hello, ${recipient}` : "Parcel found"}</h2></div><span class="customer-status-pill" data-status="${status}"><i class="bi ${statusIcon}" aria-hidden="true"></i>${safeText(customerStatusLabel(data.status))}</span></div>${destination ? `<div class="customer-destination"><i class="bi bi-geo-alt" aria-hidden="true"></i><span>Destination area: <strong>${destination}</strong></span></div>` : ""}${failedDetails}</article><section class="customer-timeline-card" aria-labelledby="trackingTimelineTitle"><h2 id="trackingTimelineTitle">Verified delivery updates</h2>${timeline}</section>${data.status === "Delivered" ? `<section class="customer-rating-card" id="customerRatingSlot" aria-label="Customer rating" aria-live="polite"><p class="customer-rating-loading" role="status">Checking rating options…</p></section>` : ""}`;
  if (data.status === "Delivered") loadCustomerRatingPanel(data.trackingReference);
}

function renderCustomerStars(value) {
  const stars = Array.from({ length: 5 }, (_, index) => `<i class="bi ${index < value ? "bi-star-fill" : "bi-star"}" aria-hidden="true"></i>`).join("");
  return `<span class="customer-review-stars" role="img" aria-label="${value} out of 5 stars">${stars}</span>`;
}

function customerRatingForm(trackingId) {
  return `<form class="customer-rating-form" data-rating-form data-tracking-id="${safeText(trackingId)}"><label class="form-label" for="customerRatingValue">Your rating</label><select class="form-select" id="customerRatingValue" name="value" required><option value="">Choose a rating</option><option value="5">5 · Excellent</option><option value="4">4 · Good</option><option value="3">3 · Okay</option><option value="2">2 · Poor</option><option value="1">1 · Very poor</option></select><label class="form-label" for="customerRatingFeedback">Feedback <span class="customer-optional-label">Optional</span></label><textarea class="form-control" id="customerRatingFeedback" name="feedback" rows="3" maxlength="2000"></textarea><p class="customer-rating-error" data-rating-error role="alert" hidden></p><button class="sc-btn sc-btn--primary" type="submit"><i class="bi bi-star" aria-hidden="true"></i>Submit rating</button></form>`;
}

function renderRatingPanelMessage(message, type = "info") {
  const slot = document.getElementById("customerRatingSlot");
  if (slot) slot.innerHTML = `<p class="customer-rating-message" data-message-type="${safeText(type)}" role="status">${safeText(message)}</p>`;
}

async function loadCustomerRatingPanel(trackingId) {
  const slot = document.getElementById("customerRatingSlot");
  if (!slot) return;
  slot.dataset.trackingId = trackingId;
  try {
    const response = await fetch(`/api/customer/parcels/${encodeURIComponent(trackingId)}/rating`, { headers: { Accept: "application/json" }, credentials: "same-origin" });
    if (!slot.isConnected || slot.dataset.trackingId !== trackingId) return;
    if (response.status === 401) {
      slot.innerHTML = `<div class="customer-rating-heading"><div><h2>Rate your delivery</h2><p>A rating is optional and available after delivery for linked Customer accounts.</p></div></div><button class="sc-btn sc-btn--secondary" type="button" data-show-customer-login>Sign in to rate</button><form class="customer-login-form" data-customer-login hidden novalidate><label class="form-label" for="customerEmail">Customer email</label><input class="form-control" id="customerEmail" name="email" type="email" autocomplete="username" maxlength="254" required><label class="form-label" for="customerPassword">Password</label><input class="form-control" id="customerPassword" name="password" type="password" autocomplete="current-password" maxlength="200" required><p class="customer-rating-error" data-login-error role="alert" hidden></p><button class="sc-btn sc-btn--primary" type="submit">Sign in</button></form>`;
      slot.querySelector("[data-show-customer-login]").addEventListener("click", (event) => { event.currentTarget.hidden = true; slot.querySelector("[data-customer-login]").hidden = false; slot.querySelector("#customerEmail").focus(); });
      slot.querySelector("[data-customer-login]").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const error = form.querySelector("[data-login-error]");
        error.hidden = true;
        if (!form.reportValidity()) return;
        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        try {
          const login = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ email: form.elements.email.value.trim(), password: form.elements.password.value }) });
          const payload = await login.json();
          if (!login.ok) throw new Error(payload?.error?.message || "Sign in failed. Check your details and try again.");
          if (payload?.data?.user?.role !== "customer") {
            await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
            throw new Error("Use a Customer account to submit a delivery rating.");
          }
          await loadCustomerRatingPanel(trackingId);
        } catch (caughtError) {
          error.textContent = caughtError.message || "The sign-in service could not be reached.";
          error.hidden = false;
        } finally { button.disabled = false; }
      });
      return;
    }
    const payload = await response.json();
      if (!slot.isConnected || slot.dataset.trackingId !== trackingId) return;
    if (response.status === 404) {
      renderRatingPanelMessage("This parcel is not linked to the signed-in Customer account. Contact SmartCourier support if you believe this is incorrect.", "warning");
      return;
    }
    if (!response.ok) throw new Error(payload?.error?.message || "Rating details are unavailable right now.");
    const rating = payload.data?.rating;
    slot.innerHTML = `<div class="customer-rating-heading"><div><h2>${rating ? "Your delivery rating" : "Rate your delivery"}</h2><p>${rating ? "Thank you for sharing your feedback." : "Your feedback is optional and helps us improve."}</p></div><button class="customer-signout" type="button" data-customer-signout>Sign out</button></div>${rating ? `<div class="customer-rating-saved">${renderCustomerStars(rating.value)}<time datetime="${safeText(rating.submittedAt)}">${safeText(formatEventDate(rating.submittedAt))}</time>${rating.feedback ? `<p>${safeText(rating.feedback)}</p>` : ""}</div>` : customerRatingForm(trackingId)}`;
    slot.querySelector("[data-customer-signout]").addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      renderRatingPanelMessage("You have signed out. Tracking remains available without an account.");
    });
    const ratingForm = slot.querySelector("[data-rating-form]");
    ratingForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const error = ratingForm.querySelector("[data-rating-error]");
      error.hidden = true;
      if (!ratingForm.reportValidity()) return;
      const button = ratingForm.querySelector("button[type=submit]");
      button.disabled = true;
      try {
        const submit = await fetch(`/api/parcels/${encodeURIComponent(trackingId)}/ratings`, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ value: Number(ratingForm.elements.value.value), feedback: ratingForm.elements.feedback.value }) });
        const submitted = submit.status === 204 ? {} : await submit.json();
        if (submit.status === 409) { await loadCustomerRatingPanel(trackingId); return; }
        if (!submit.ok) throw new Error(submitted?.error?.message || "Your rating could not be saved. Try again.");
        await loadCustomerRatingPanel(trackingId);
      } catch (caughtError) {
        error.textContent = caughtError.message || "Your rating could not be saved. Try again.";
        error.hidden = false;
      } finally { button.disabled = false; }
    });
  } catch {
    renderRatingPanelMessage("Rating options are temporarily unavailable. Your tracking information is still available.", "error");
  }
}

async function lookupToken(token, { updateUrl = true } = {}) {
  const generation = ++lookupGeneration;
  lookupError.hidden = true;
  resultRegion.innerHTML = '<div class="customer-loading" role="status"><i class="bi bi-arrow-repeat" aria-hidden="true"></i>Loading parcel updates…</div>';
  lookupButton.disabled = true;
  lookupButton.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(`/api/public/tracking/${encodeURIComponent(token)}`, { headers: { Accept: "application/json" }, credentials: "omit" });
    const payload = await response.json();
    if (generation !== lookupGeneration) return;
    if (response.status === 404) throw new Error("We couldn’t find a parcel for this tracking link. Check the link and try again.");
    if (!response.ok) throw new Error(payload?.error?.message || "Tracking is temporarily unavailable. Try again shortly.");
    renderTracking(payload.data);
    if (updateUrl) window.history.replaceState({}, "", `/track/${encodeURIComponent(token)}`);
  } catch (error) {
    if (generation !== lookupGeneration) return;
    lookupError.textContent = error.message || "Tracking is temporarily unavailable. Try again shortly.";
    lookupError.hidden = false;
    resultRegion.innerHTML = "";
  } finally {
    if (generation === lookupGeneration) {
      lookupButton.disabled = false;
      lookupButton.removeAttribute("aria-busy");
    }
  }
}

lookupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const token = tokenFromInput(tokenInput.value);
  if (!tokenPattern.test(token)) {
    lookupError.textContent = "Enter the secure tracking token from your SmartCourier link.";
    lookupError.hidden = false;
    tokenInput.focus();
    return;
  }
  lookupToken(token);
});

const directToken = window.location.pathname.match(/^\/track\/([A-Za-z0-9_-]{43})\/?$/)?.[1];
if (directToken) {
  tokenInput.value = directToken;
  lookupToken(directToken, { updateUrl: false });
} else if (window.location.pathname !== "/track" && window.location.pathname !== "/track/") {
  lookupError.textContent = "This tracking link is not valid. Please check the link you received.";
  lookupError.hidden = false;
}

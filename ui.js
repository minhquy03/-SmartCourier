// Shared UI feedback utilities for the SmartCourier frontend.

function showToast(message, type = "info") {
    const region = document.getElementById("toastRegion");

    if (!region) return;

    const toastIcons = {
        success: "bi-check-lg",
        error: "bi-exclamation-lg",
        warning: "bi-exclamation-triangle",
        info: "bi-info-lg"
    };
    const toastType = toastIcons[type] ? type : "info";
    const toast = document.createElement("div");
    const icon = document.createElement("i");
    const iconWrap = document.createElement("span");
    const messageText = document.createElement("span");
    const closeButton = document.createElement("button");
    const closeIcon = document.createElement("i");

    toast.className = "toast-item";
    toast.dataset.type = toastType;
    toast.setAttribute("role", toastType === "error" ? "alert" : "status");
    toast.setAttribute("aria-live", toastType === "error" ? "assertive" : "polite");
    toast.setAttribute("aria-atomic", "true");

    icon.className = `bi ${toastIcons[toastType]}`;
    icon.setAttribute("aria-hidden", "true");
    iconWrap.className = "toast-icon";
    iconWrap.appendChild(icon);

    messageText.className = "toast-message";
    messageText.textContent = String(message);

    closeButton.className = "toast-close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Dismiss notification");
    closeIcon.className = "bi bi-x-lg";
    closeIcon.setAttribute("aria-hidden", "true");
    closeButton.appendChild(closeIcon);

    let dismissTimer;
    let removeTimer;

    function removeToast() {
        window.clearTimeout(dismissTimer);
        window.clearTimeout(removeTimer);
        toast.classList.add("is-leaving");
        removeTimer = window.setTimeout(() => toast.remove(), 180);
    }

    function scheduleDismiss() {
        window.clearTimeout(dismissTimer);
        dismissTimer = window.setTimeout(removeToast, 5000);
    }

    toast.addEventListener("mouseenter", () => window.clearTimeout(dismissTimer));
    toast.addEventListener("mouseleave", scheduleDismiss);
    toast.addEventListener("focusin", () => window.clearTimeout(dismissTimer));
    toast.addEventListener("focusout", event => {
        if (!toast.contains(event.relatedTarget)) scheduleDismiss();
    });
    closeButton.addEventListener("click", removeToast);

    toast.append(iconWrap, messageText, closeButton);
    region.appendChild(toast);
    scheduleDismiss();
}

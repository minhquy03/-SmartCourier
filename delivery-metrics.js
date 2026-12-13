(function exposeDeliveryMetrics(root) {
    function getDelayedDeliveryCount(parcels, asOf = Date.now()) {
        let eligible = 0;
        let count = 0;
        for (const parcel of Array.isArray(parcels) ? parcels : []) {
            const eta = Date.parse(parcel?.estimatedDeliveryAt || "");
            if (!Number.isFinite(eta)) continue;
            if (parcel.status === "Delivered") {
                const actual = Date.parse(parcel.deliveredAt || "");
                if (!Number.isFinite(actual)) continue;
                eligible += 1;
                if (actual > eta) count += 1;
            } else if (["Pending", "Out for Delivery"].includes(parcel.status)) {
                eligible += 1;
                if (asOf > eta) count += 1;
            }
        }
        return { count: eligible ? count : null, eligible };
    }

    const metrics = Object.freeze({ getDelayedDeliveryCount });
    if (typeof module !== "undefined" && module.exports) module.exports = metrics;
    else root.SmartCourierMetrics = metrics;
})(globalThis);

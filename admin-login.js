const form = document.getElementById("adminLoginForm");
const message = document.getElementById("loginMessage");
const submitButton = document.getElementById("loginSubmit");

function safeAdminReturnPath() {
  const candidate = new URLSearchParams(window.location.search).get("returnTo") || "/admin";
  return /^\/admin(?:\/(?:dashboard|parcels|dispatcher|drivers|tracking|reports))?\/?$/.test(candidate) ? candidate : "/admin";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.hidden = true;
  if (!form.reportValidity()) return;

  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  submitButton.querySelector("span").textContent = "Signing in…";
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ email: form.elements.email.value.trim(), password: form.elements.password.value })
    });
    const payload = response.status === 204 ? {} : await response.json();
    if (!response.ok) throw new Error(payload?.error?.message || "Sign in failed. Check your details and try again.");
    if (!["admin", "dispatcher"].includes(payload?.data?.user?.role)) {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      throw new Error("This account does not have Admin Portal access.");
    }
    window.location.replace(safeAdminReturnPath());
  } catch (error) {
    message.textContent = error.message || "The sign-in service could not be reached. Try again.";
    message.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.querySelector("span").textContent = "Sign in";
  }
});

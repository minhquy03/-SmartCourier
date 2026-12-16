const form = document.getElementById("driverLoginForm");
const message = document.getElementById("driverLoginMessage");
const submitButton = document.getElementById("driverLoginSubmit");

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.hidden = true;
  if (!form.reportValidity()) return;
  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  submitButton.querySelector("span").textContent = "Signing in…";
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ email: form.elements.email.value.trim(), password: form.elements.password.value })
    });
    const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error?.message || "Sign in failed. Check your details and try again.");
    if (payload?.data?.user?.role !== "driver") {
      await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      throw new Error("This account does not have Driver Portal access.");
    }
    window.location.replace("/driver");
  } catch (error) {
    message.textContent = error.message || "The sign-in service could not be reached. Try again.";
    message.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
    submitButton.querySelector("span").textContent = "Sign in";
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("register-form");

  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const username = e.target.username.value;
      const email = e.target.email.value;
      const password = e.target.password.value;

      try {
        const res = await fetch("/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            username,
            email,
            password,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          window.location.href = "/";
        } else {
          document.getElementById("error").textContent =
            data.error || data.message || "Registration failed";
        }
      } catch (err) {
        console.error("Registration error:", err);
      }
    });
  }

  const loginForm = document.getElementById("login-form");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = e.target.email.value;
      const password = e.target.password.value;

      try {
        const res = await fetch("/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email,
            password,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          window.location.href = "/";
        } else {
          document.getElementById("error").textContent =
            data.error || data.message || "Login failed";
        }
      } catch (err) {
        console.error("Login error:", err);
      }
    });
  }

  const forgotPasswordForm = document.getElementById("forgot-password-form");

  if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = e.target.email.value;

      try {
        const res = await fetch("/api/auth/request-password-reset", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email,
            redirectTo: `${window.location.origin}/reset-password`,
          }),
        });

        const message = document.getElementById("message");

        if (res.ok) {
          message.textContent =
            "If an account exists with that email address, you will receive a password reset link.";
        } else {
          message.textContent =
            "Unable to process your request. Please try again later.";
        }
      } catch (err) {
        console.error("Password Reset Error:", err);
        message.textContent = "Something went wrong. Please try again later.";
      }
    });
  }

  const resetPasswordForm = document.getElementById("reset-password-form");

  if (resetPasswordForm) {
    resetPasswordForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const newPassword = e.target.newPassword.value;
      const confirmPassword = e.target.confirmPassword.value;
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");
      const message = document.getElementById("message");

      try {
        if (!token) {
          message.textContent =
            "Invalid or missing reset token. Please request a new link.";
          return;
        }
        if (newPassword !== confirmPassword) {
          message.textContent = "Passwords do not match.";
          return;
        }

        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            newPassword,
            token,
          }),
        });

        if (res.ok) {
          message.textContent =
            "Your password has been reset successfully. You can now log in.";
        } else {
          message.textContent =
            "Password reset failed. Your link may have expired or your new password may not meet the requirements.";
        }
      } catch (err) {
        console.error("Password Reset Error:", err);
        message.textContent = "Something went wrong. Please try again later.";
      }
    });
  }
});

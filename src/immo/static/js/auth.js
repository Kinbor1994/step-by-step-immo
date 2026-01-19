/**
 * auth.js - Authentication utilities for Step by Step Immo
 * Handles JWT token management and API calls for login/register
 */

const AUTH_API_BASE = "/api/users";
const TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";
const USER_KEY = "current_user";

/**
 * Store authentication tokens in localStorage
 */
function storeTokens(accessToken, refreshToken, user) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

/**
 * Clear all authentication data
 */
function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Get current access token
 */
function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Get current user from localStorage
 */
function getCurrentUser() {
  const userStr = localStorage.getItem(USER_KEY);
  return userStr ? JSON.parse(userStr) : null;
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  return !!getAccessToken();
}

/**
 * Show error message in form
 */
function showError(formElement, message) {
  // Remove existing error
  const existingError = formElement.querySelector(".alert-danger");
  if (existingError) {
    existingError.remove();
  }

  // Create error alert
  const errorDiv = document.createElement("div");
  errorDiv.className = "alert alert-danger";
  errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;

  // Insert at top of form
  const firstChild = formElement.querySelector(".form-group");
  if (firstChild) {
    formElement.insertBefore(errorDiv, firstChild);
  } else {
    formElement.prepend(errorDiv);
  }

  // Auto-hide after 5 seconds
  setTimeout(() => {
    errorDiv.remove();
  }, 5000);
}

/**
 * Show success message
 */
function showSuccess(formElement, message) {
  const successDiv = document.createElement("div");
  successDiv.className = "alert alert-success";
  successDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;

  const firstChild = formElement.querySelector(".form-group");
  if (firstChild) {
    formElement.insertBefore(successDiv, firstChild);
  } else {
    formElement.prepend(successDiv);
  }
}

/**
 * Login user via API
 */
async function loginUser(email, password) {
  const formData = new URLSearchParams();
  formData.append("username", email); // OAuth2 uses 'username' field
  formData.append("password", password);

  const response = await fetch(`${AUTH_API_BASE}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Erreur de connexion");
  }

  return data;
}

/**
 * Register user via API
 */
async function registerUser(userData) {
  const response = await fetch(`${AUTH_API_BASE}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Erreur lors de l'inscription");
  }

  return data;
}

/**
 * Handle login form submission
 */
function initLoginForm() {
  const loginForm = document.querySelector('.auth-form[action="/login"]');
  if (!loginForm) return;

  loginForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const email = this.querySelector("#email").value;
    const password = this.querySelector("#password").value;
    const submitBtn = this.querySelector('button[type="submit"]');

    // Disable button and show loading
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connexion...';

    try {
      const data = await loginUser(email, password);

      // Store tokens
      storeTokens(data.access_token, data.refresh_token, data.user);

      // Show success
      showSuccess(this, "Connexion réussie ! Redirection...");

      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1000);
    } catch (error) {
      showError(this, error.message);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

/**
 * Handle register form submission
 */
function initRegisterForm() {
  const registerForm = document.querySelector('.auth-form[action="/register"]');
  if (!registerForm) return;

  registerForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const firstName = this.querySelector("#first_name").value;
    const lastName = this.querySelector("#last_name").value;
    const email = this.querySelector("#email").value;
    const password = this.querySelector("#password").value;
    const confirmPassword = this.querySelector("#confirm_password").value;
    const terms = this.querySelector("#terms").checked;
    const submitBtn = this.querySelector('button[type="submit"]');

    // Validate passwords match
    if (password !== confirmPassword) {
      showError(this, "Les mots de passe ne correspondent pas");
      return;
    }

    // Validate terms accepted
    if (!terms) {
      showError(this, "Vous devez accepter les conditions d'utilisation");
      return;
    }

    // Generate username from email
    const username = email
      .split("@")[0]
      .replace(/[^a-zA-Z0-9]/g, "")
      .substring(0, 15);

    // Disable button and show loading
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin"></i> Création du compte...';

    try {
      const userData = {
        username: username,
        email: email,
        first_name: firstName,
        last_name: lastName,
        password: password,
        confirm_password: confirmPassword,
        terms_confirmation: terms,
      };

      await registerUser(userData);

      // Show success
      showSuccess(
        this,
        "Compte créé avec succès ! Vous pouvez maintenant vous connecter."
      );

      // Redirect to login
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
    } catch (error) {
      showError(this, error.message);
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  });
}

/**
 * Update header based on auth state
 */
function updateHeaderAuth() {
  const user = getCurrentUser();
  const authButtons = document.querySelector(".auth-buttons");
  const mobileAuth = document.querySelector(".mobile-auth");

  if (user && authButtons) {
    authButtons.innerHTML = `
            <a href="/create-project" class="btn btn-outline">Créer un projet</a>
            <a href="/logout" class="btn btn-primary">Déconnexion</a>
        `;
  }

  if (user && mobileAuth) {
    mobileAuth.innerHTML = `
            <a href="/create-project" class="btn btn-outline btn-block">Créer un projet</a>
            <a href="/logout" class="btn btn-primary btn-block">Déconnexion</a>
        `;
  }
}

/**
 * Initialize authentication handlers
 */
document.addEventListener("DOMContentLoaded", function () {
  initLoginForm();
  initRegisterForm();
  updateHeaderAuth();

  // Clear auth on logout page
  if (window.location.pathname === "/logout") {
    clearAuth();
  }
});

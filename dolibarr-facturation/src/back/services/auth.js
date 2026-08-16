const STORAGE_KEY = "backoffice_auth";

export function login(code) {
  const PASSWORD = "123456"; // Code unique

  if (code === PASSWORD) {
    sessionStorage.setItem(STORAGE_KEY, "true");
    return true;
  }

  return false;
}

export function logout() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function isAuthenticated() {
  return sessionStorage.getItem(STORAGE_KEY) === "true";
}
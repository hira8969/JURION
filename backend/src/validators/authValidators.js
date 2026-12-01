function validateRegister(body) {
  if (!body.name || String(body.name).trim().length < 2) return "Name must be at least 2 characters.";
  if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email))) return "Valid email address is required.";
  if (!body.password || String(body.password).length < 8) return "Password must be at least 8 characters.";
  return null;
}

function validateLogin(body) {
  if (!body.email || !body.password) return "Email and password are required.";
  return null;
}

function validateDemoEnquiry(body) {
  if (!body.name || !body.email || !body.organizationName) {
    return "Name, email, and organization name are required.";
  }
  return null;
}

module.exports = { validateRegister, validateLogin, validateDemoEnquiry };


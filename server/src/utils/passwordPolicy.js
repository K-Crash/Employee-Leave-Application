/**
 * Enforces the CvSU Leave System password policy:
 * - Minimum 8 characters, maximum 128 characters
 * - At least one uppercase letter (A-Z)
 * - At least one lowercase letter (a-z)
 * - At least one digit (0-9)
 */
function validatePasswordPolicy(password, fieldName = 'password') {
  const errors = [];

  if (typeof password !== 'string' || password.length === 0) {
    errors.push({ field: fieldName, message: 'Password is required.' });
    return { valid: false, message: errors[0].message, errors };
  }

  if (password.length < 8) {
    errors.push({
      field: fieldName,
      message: 'Password must be at least 8 characters long.',
    });
  }

  if (password.length > 128) {
    errors.push({
      field: fieldName,
      message: 'Password must not exceed 128 characters.',
    });
  }

  if (!/[A-Z]/.test(password)) {
    errors.push({
      field: fieldName,
      message: 'Password must include at least one uppercase letter.',
    });
  }

  if (!/[a-z]/.test(password)) {
    errors.push({
      field: fieldName,
      message: 'Password must include at least one lowercase letter.',
    });
  }

  if (!/[0-9]/.test(password)) {
    errors.push({
      field: fieldName,
      message: 'Password must include at least one number.',
    });
  }

  return {
    valid: errors.length === 0,
    message:
      errors.length > 0
        ? errors.map((e) => e.message).join(' ')
        : 'Password meets security policy.',
    errors,
  };
}

module.exports = {
  validatePasswordPolicy,
};

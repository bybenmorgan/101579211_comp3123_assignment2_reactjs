import isEmail from 'validator/es/lib/isEmail.js';
import isLength from 'validator/es/lib/isLength.js';

const encoder = new TextEncoder();

function usernameError(username) {
  if (!isLength(username, { min: 3, max: 30 })) {
    return 'Username must be between 3 and 30 characters.';
  }
}

function emailError(email) {
  if (!isEmail(email)) return 'Enter a valid email address.';
  if (!isLength(email, { max: 254 })) return 'Email must not exceed 254 characters.';
}

function passwordError(password, signup) {
  if (signup) {
    if (!isLength(password, { min: 8 })) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(password)) return 'Password must contain a letter.';
    if (!/[0-9]/.test(password)) return 'Password must contain a number.';
  } else if (!password) {
    return 'Enter your password.';
  }
  if (encoder.encode(password).length > 72) return 'Password must not exceed 72 bytes.';
}

export function validateAuthFields(fields, signup) {
  const { password } = fields;
  const errors = { password: passwordError(password, signup) };

  if (signup) {
    const username = fields.username.trim();
    const email = fields.email.trim();
    errors.username = usernameError(username);
    if (!errors.username && !/^[A-Za-z0-9_]+$/.test(username)) {
      errors.username = 'Use only letters, numbers, and underscores.';
    }
    errors.email = emailError(email);
    return { payload: { username, email: email.toLowerCase(), password }, errors };
  }

  const identifier = fields.identifier.trim();
  if (!identifier) errors.identifier = 'Enter your username or email.';

  if (identifier.includes('@')) {
    errors.identifier = emailError(identifier);
    return { payload: { email: identifier.toLowerCase(), password }, errors };
  }

  errors.identifier ??= usernameError(identifier);
  return { payload: { username: identifier, password }, errors };
}

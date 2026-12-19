/**
 * Pure email normalization and format validation utilities.
 * Kept strictly separated from CSV parsing and database logic.
 */

// Pragmatic RFC-compatible email format check requiring a valid domain and >=2-char TLD
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Strips invisible BOM/zero-width chars, trims whitespace, and lowercases.
 * Returns null for blank values so PostgreSQL UNIQUE allows multiple empty emails
 * without falsely treating unrelated blank rows as duplicates of one another.
 */
function normalizeEmail(value) {
  const rawEmail = String(value ?? '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

  if (rawEmail.length === 0) {
    return {
      rawEmail: null,
      normalizedEmail: null,
    };
  }

  return {
    rawEmail,
    normalizedEmail: rawEmail.toLowerCase(),
  };
}

/**
 * Validates a normalized email address and returns a descriptive issue code if invalid.
 */
function validateEmailFormat(normalizedEmail) {
  if (!normalizedEmail) {
    return {
      isValid: false,
      issue: 'MISSING_EMAIL',
    };
  }

  if (normalizedEmail.length > 254) {
    return {
      isValid: false,
      issue: 'EMAIL_TOO_LONG',
    };
  }

  if (
    normalizedEmail.includes('..') ||
    normalizedEmail.startsWith('.') ||
    normalizedEmail.includes('.@') ||
    normalizedEmail.includes('@.')
  ) {
    return {
      isValid: false,
      issue: 'INVALID_FORMAT',
    };
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return {
      isValid: false,
      issue: 'INVALID_FORMAT',
    };
  }

  const [localPart, domainPart] = normalizedEmail.split('@');
  if (!localPart || localPart.length > 64 || !domainPart) {
    return {
      isValid: false,
      issue: 'INVALID_FORMAT',
    };
  }

  const domainLabels = domainPart.split('.');
  const hasInvalidLabel = domainLabels.some(
    (label) => !label || label.length > 63 || label.startsWith('-') || label.endsWith('-')
  );
  const tld = domainLabels[domainLabels.length - 1];

  if (hasInvalidLabel || !/^[a-z]{2,}$/i.test(tld)) {
    return {
      isValid: false,
      issue: 'INVALID_FORMAT',
    };
  }

  return {
    isValid: true,
    issue: null,
  };
}

/**
 * Normalizes and validates an applicant email in one step.
 */
function inspectEmail(value) {
  const { rawEmail, normalizedEmail } = normalizeEmail(value);
  const { isValid, issue } = validateEmailFormat(normalizedEmail);

  return {
    rawEmail,
    normalizedEmail,
    isValid,
    issue,
  };
}

module.exports = {
  normalizeEmail,
  validateEmailFormat,
  inspectEmail,
};

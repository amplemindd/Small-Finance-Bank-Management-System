export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateIdentifier(value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, error: 'Email or username is required.' };
  }
  if (trimmed.length < 3) {
    return { valid: false, error: 'Enter at least 3 characters.' };
  }
  return { valid: true };
}

export function validateEmail(value: string): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, error: 'Registered email address is required.' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address (e.g. user@sfbms.in).' };
  }
  return { valid: true };
}

export function validatePasswordRequired(value: string, fieldLabel = 'Password'): ValidationResult {
  if (!value) {
    return { valid: false, error: `${fieldLabel} is required.` };
  }
  if (value.length < 6) {
    return { valid: false, error: `${fieldLabel} must be at least 6 characters.` };
  }
  return { valid: true };
}

export interface PasswordRuleCheck {
  id: string;
  label: string;
  passed: boolean;
}

export function evaluatePasswordPolicy(password: string): {
  valid: boolean;
  error?: string;
  rules: PasswordRuleCheck[];
} {
  const rules: PasswordRuleCheck[] = [
    { id: 'length', label: 'At least 8 characters', passed: password.length >= 8 },
    {
      id: 'case',
      label: 'Uppercase & lowercase letters',
      passed: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    { id: 'digit', label: 'At least 1 numeric digit', passed: /\d/.test(password) },
    {
      id: 'symbol',
      label: 'Special character (@$!%*?&#)',
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];

  if (!password) {
    return { valid: false, error: 'New password is required.', rules };
  }

  const failed = rules.find((r) => !r.passed);
  if (failed) {
    return {
      valid: false,
      error: `Password requirement missing: ${failed.label.toLowerCase()}.`,
      rules,
    };
  }

  return { valid: true, rules };
}

/**
 * Validation utilities for form inputs
 */

/**
 * Validate email format
 * @param {string} email - The email to validate
 * @returns {boolean} True if email is valid
 */
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number format (US format)
 * @param {string} phone - The phone number to validate
 * @returns {boolean} True if phone is valid
 */
export const validatePhone = (phone) => {
  const phoneRegex = /^\+?1?[-.\s]?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}$/;
  return phoneRegex.test(phone);
};

/**
 * Validate password strength
 * @param {string} password - The password to validate
 * @returns {object} Validation result with isValid and errors
 */
export const validatePassword = (password) => {
  const errors = [];
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[!@#$%^&*]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*)');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Validate required field
 * @param {any} value - The value to validate
 * @param {string} fieldName - The name of the field
 * @returns {string|null} Error message or null if valid
 */
export const validateRequired = (value, fieldName = 'Field') => {
  if (!value || (typeof value === 'string' && value.trim() === '')) {
    return `${fieldName} is required`;
  }
  return null;
};

/**
 * Validate numeric input
 * @param {any} value - The value to validate
 * @param {object} options - Validation options (min, max, integer)
 * @returns {string|null} Error message or null if valid
 */
export const validateNumber = (value, options = {}) => {
  const { min, max, integer = false, fieldName = 'Value' } = options;
  
  const num = parseFloat(value);
  
  if (isNaN(num)) {
    return `${fieldName} must be a valid number`;
  }
  
  if (integer && !Number.isInteger(num)) {
    return `${fieldName} must be a whole number`;
  }
  
  if (min !== undefined && num < min) {
    return `${fieldName} must be at least ${min}`;
  }
  
  if (max !== undefined && num > max) {
    return `${fieldName} must be no more than ${max}`;
  }
  
  return null;
};

/**
 * Validate string length
 * @param {string} value - The string to validate
 * @param {object} options - Validation options (min, max)
 * @returns {string|null} Error message or null if valid
 */
export const validateStringLength = (value, options = {}) => {
  const { min, max, fieldName = 'Field' } = options;
  
  if (typeof value !== 'string') {
    return `${fieldName} must be a string`;
  }
  
  if (min !== undefined && value.length < min) {
    return `${fieldName} must be at least ${min} characters long`;
  }
  
  if (max !== undefined && value.length > max) {
    return `${fieldName} must be no more than ${max} characters long`;
  }
  
  return null;
};

/**
 * Validate date format and range
 * @param {string} dateString - The date string to validate
 * @param {object} options - Validation options (min, max, future, past)
 * @returns {string|null} Error message or null if valid
 */
export const validateDate = (dateString, options = {}) => {
  const { min, max, future = false, past = false, fieldName = 'Date' } = options;
  
  const date = new Date(dateString);
  const now = new Date();
  
  if (isNaN(date.getTime())) {
    return `${fieldName} must be a valid date`;
  }
  
  if (future && date <= now) {
    return `${fieldName} must be in the future`;
  }
  
  if (past && date >= now) {
    return `${fieldName} must be in the past`;
  }
  
  if (min && date < new Date(min)) {
    return `${fieldName} must be after ${min}`;
  }
  
  if (max && date > new Date(max)) {
    return `${fieldName} must be before ${max}`;
  }
  
  return null;
};

/**
 * Validate US ZIP code format
 * @param {string} zipCode - The ZIP code to validate
 * @returns {boolean} True if ZIP code is valid
 */
export const validateZipCode = (zipCode) => {
  const zipRegex = /^\d{5}(-\d{4})?$/;
  return zipRegex.test(zipCode);
};

/**
 * Validate form data against a schema
 * @param {object} data - The form data to validate
 * @param {object} schema - The validation schema
 * @returns {object} Validation result with isValid and errors
 */
export const validateForm = (data, schema) => {
  const errors = {};
  let isValid = true;
  
  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const fieldErrors = [];
    
    for (const rule of rules) {
      const error = rule(value);
      if (error) {
        fieldErrors.push(error);
        isValid = false;
      }
    }
    
    if (fieldErrors.length > 0) {
      errors[field] = fieldErrors;
    }
  }
  
  return { isValid, errors };
};

// Add devis validation function
const validateDevisId = (devisId) => {
  const errors = [];
  
  if (!devisId || !devisId.trim()) {
    errors.push('Devis number is required');
  } else {
    const trimmed = devisId.trim();
    
    // Check length
    if (trimmed.length < 3) {
      errors.push('Devis number must be at least 3 characters long');
    }
    
    if (trimmed.length > 50) {
      errors.push('Devis number cannot exceed 50 characters');
    }
    
    // Check for valid characters (letters, numbers, hyphens, underscores)
    const validPattern = /^[A-Za-z0-9_-]+$/;
    if (!validPattern.test(trimmed)) {
      errors.push('Devis number can only contain letters, numbers, hyphens, and underscores');
    }
  }
  
  return errors;
};

export default {
  validateEmail,
  validatePhone,
  validatePassword,
  validateRequired,
  validateNumber,
  validateStringLength,
  validateDate,
  validateZipCode,
  validateForm,
  validateDevisId
};

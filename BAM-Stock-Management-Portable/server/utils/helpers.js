/**
 * Generate unique ID for various entities
 */
const generateUniqueId = (prefix = '') => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substr(2, 5);
  return `${prefix}${timestamp}${randomStr}`.toUpperCase();
};

/**
 * Generate employee ID
 */
const generateEmployeeId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substr(2, 5);
  return `EMP${timestamp}${randomStr}`.toUpperCase();
};

/**
 * Generate client ID
 */
const generateClientId = () => {
  return generateUniqueId('CLT');
};

/**
 * Generate transaction ID
 */
const generateTransactionId = () => {
  return generateUniqueId('TXN');
};

/**
 * Format currency amount
 */
const formatCurrency = (amount, currency = 'TND') => {
  return new Intl.NumberFormat('ar-TN', {
    style: 'currency',
    currency: currency
  }).format(amount);
};

/**
 * Calculate age from date of birth
 */
const calculateAge = (dateOfBirth) => {
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
};

/**
 * Format phone number
 */
const formatPhoneNumber = (phone) => {
  // Remove all non-numeric characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as Moroccan phone number if it starts with 212
  if (cleaned.startsWith('212')) {
    return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8, 10)} ${cleaned.slice(10)}`;
  }
  
  // Format as local Moroccan number if it starts with 0
  if (cleaned.startsWith('0')) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8, 10)}`;
  }
  
  return phone; // Return original if format not recognized
};

/**
 * Validate email format
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate Moroccan phone number
 */
const isValidMoroccanPhone = (phone) => {
  const phoneRegex = /^(\+212|0)[5-7][0-9]{8}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

/**
 * Generate pagination info
 */
const getPaginationInfo = (page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPrevPage = page > 1;
  
  return {
    currentPage: page,
    totalPages,
    totalItems: total,
    hasNextPage,
    hasPrevPage,
    nextPage: hasNextPage ? page + 1 : null,
    prevPage: hasPrevPage ? page - 1 : null
  };
};

/**
 * Filter and sanitize object properties
 */
const sanitizeObject = (obj, allowedFields) => {
  const sanitized = {};
  
  allowedFields.forEach(field => {
    if (obj.hasOwnProperty(field)) {
      sanitized[field] = obj[field];
    }
  });
  
  return sanitized;
};

module.exports = {
  generateUniqueId,
  generateEmployeeId,
  generateClientId,
  generateTransactionId,
  formatCurrency,
  calculateAge,
  formatPhoneNumber,
  isValidEmail,
  isValidMoroccanPhone,
  getPaginationInfo,
  sanitizeObject
};

/**
 * Format a number as currency
 * @param {number} amount - The amount to format
 * @param {string} currency - The currency code (default: USD)
 * @param {string} locale - The locale for formatting (default: en-US)
 * @returns {string} The formatted currency string
 */
export const formatCurrency = (amount, currency = 'TND', locale = 'ar-TN') => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '0.00 TND';
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (error) {
    // Fallback if currency formatting fails
    return `${parseFloat(amount).toFixed(2)} ${currency}`;
  }
};

/**
 * Parse a currency string to a number
 * @param {string} currencyString - The currency string to parse
 * @returns {number} The parsed number
 */
export const parseCurrency = (currencyString) => {
  if (!currencyString) return 0;
  
  // Remove currency symbols and spaces, then parse
  const cleanString = currencyString.replace(/[$,\s]/g, '');
  return parseFloat(cleanString) || 0;
};

/**
 * Format a number as a percentage
 * @param {number} value - The value to format as percentage
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} The formatted percentage string
 */
export const formatPercentage = (value, decimals = 1) => {
  if (value === null || value === undefined || isNaN(value)) {
    return '0%';
  }

  return `${value.toFixed(decimals)}%`;
};

/**
 * Format large numbers with abbreviations (K, M, B)
 * @param {number} num - The number to format
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} The formatted number string
 */
export const formatLargeNumber = (num, decimals = 1) => {
  if (num === null || num === undefined || isNaN(num)) {
    return '0';
  }

  if (num < 1000) {
    return num.toString();
  }

  const units = ['', 'K', 'M', 'B', 'T'];
  const unitIndex = Math.floor(Math.log10(Math.abs(num)) / 3);
  const unitValue = Math.pow(1000, unitIndex);
  const formattedValue = (num / unitValue).toFixed(decimals);

  return `${formattedValue}${units[unitIndex]}`;
};

// Simple number formatter for TND
export const formatTND = (amount) => {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '0.00 TND';
  }
  return `${parseFloat(amount).toFixed(2)} TND`;
};

export default formatCurrency;

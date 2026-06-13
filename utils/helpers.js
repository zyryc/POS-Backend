const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

class Helpers {
  // Generate unique transaction ID
  static generateTransactionId(prefix = 'TXN') {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }

  // Generate receipt number
  static generateReceiptNumber() {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `RCP-${year}${month}${day}-${random}`;
  }

  // Generate barcode
  static generateBarcode() {
    return Date.now().toString() + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  }

  // Calculate tax amount
  static calculateTax(amount, taxRate) {
    return parseFloat((amount * taxRate).toFixed(2));
  }

  // Calculate discount
  static calculateDiscount(amount, discount, discountType = 'percentage') {
    if (discountType === 'percentage') {
      return parseFloat((amount * (discount / 100)).toFixed(2));
    }
    return parseFloat(discount.toFixed(2));
  }

  // Format currency
  static formatCurrency(amount, currency = 'KES') {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency
    }).format(amount);
  }

  // Sanitize filename
  static sanitizeFilename(filename) {
    return filename.replace(/[^a-z0-9.-]/gi, '_').toLowerCase();
  }

  // Generate pagination metadata
  static getPaginationMeta(page, limit, total) {
    return {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(total),
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1
    };
  }

  // Calculate offset for pagination
  static getOffset(page, limit) {
    return (page - 1) * limit;
  }

  // Generate random PIN
  static generatePIN(length = 6) {
    return Math.floor(Math.random() * Math.pow(10, length)).toString().padStart(length, '0');
  }

  // Mask sensitive data
  static maskData(data, type = 'phone') {
    if (!data) return '';
    
    if (type === 'phone') {
      return data.slice(0, 3) + '****' + data.slice(-3);
    }
    if (type === 'email') {
      const [username, domain] = data.split('@');
      return username.slice(0, 2) + '***@' + domain;
    }
    if (type === 'card') {
      return '****-****-****-' + data.slice(-4);
    }
    return data;
  }

  // Calculate percentage change
  static calculatePercentageChange(oldValue, newValue) {
    if (oldValue === 0) return newValue > 0 ? 100 : 0;
    return ((newValue - oldValue) / oldValue) * 100;
  }

  // Deep clone object
  static deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Check if date is today
  static isToday(date) {
    const today = new Date();
    const checkDate = new Date(date);
    return today.toDateString() === checkDate.toDateString();
  }

  // Get date range
  static getDateRange(range = 'today') {
    const now = new Date();
    let startDate, endDate;

    switch (range) {
      case 'today':
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'week':
        startDate = new Date(now.setDate(now.getDate() - 7));
        endDate = new Date();
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31);
        break;
      default:
        startDate = new Date(now.setHours(0, 0, 0, 0));
        endDate = new Date(now.setHours(23, 59, 59, 999));
    }

    return { startDate, endDate };
  }

  // Validate email
  static isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }

  // Validate phone (Kenya format)
  static isValidPhone(phone) {
    const regex = /^(?:254|\+254|0)?([71]\d{8})$/;
    return regex.test(phone);
  }

  // Format phone to standard format
  static formatPhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('254')) {
      return cleaned;
    }
    if (cleaned.startsWith('0')) {
      return '254' + cleaned.slice(1);
    }
    return '254' + cleaned;
  }

  // Generate slug
  static generateSlug(text) {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // Round to 2 decimal places
  static round(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}

module.exports = Helpers;
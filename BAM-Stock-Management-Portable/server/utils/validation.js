const Joi = require('joi');

// User validation schemas
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'manager', 'employee').default('employee')
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).max(50),
  email: Joi.string().email(),
  avatar: Joi.string().uri()
});

const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

// Stock validation schemas
const stockItemSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().max(500),
  category: Joi.string().valid(
    'Wood', 'Tools', 'Hardware', 'Finishing', 
    'Safety Equipment', 'Machinery', 'Other'
  ).required(),
  quantity: Joi.number().min(0).required(),
  minQuantity: Joi.number().min(0).required(),
  unit: Joi.string().valid('pieces', 'kg', 'liters', 'meters', 'sheets', 'boxes').required(),
  purchasePrice: Joi.number().min(0).required(),
  sellingPrice: Joi.number().min(0).required(),
  supplier: Joi.object({
    name: Joi.string().required(),
    contact: Joi.string().required()
  }).required(),
  location: Joi.string().required(),
  image: Joi.string().uri()
});

const updateQuantitySchema = Joi.object({
  quantity: Joi.number().min(0.01).required(),
  operation: Joi.string().valid('add', 'subtract').required()
});

// Employee validation schemas
const employeeSchema = Joi.object({
  employeeId: Joi.string().required(),
  personalInfo: Joi.object({
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    phone: Joi.string().required(),
    address: Joi.object({
      street: Joi.string(),
      city: Joi.string(),
      state: Joi.string(),
      zipCode: Joi.string(),
      country: Joi.string().default('Morocco')
    }),
    dateOfBirth: Joi.date(),
    avatar: Joi.string().uri()
  }).required(),
  jobInfo: Joi.object({
    position: Joi.string().valid(
      'Carpenter', 'Assistant Carpenter', 'Supervisor', 
      'Manager', 'Apprentice', 'Quality Inspector', 
      'Maintenance', 'Other'
    ).required(),
    department: Joi.string().valid(
      'Production', 'Quality Control', 'Maintenance', 
      'Administration', 'Sales', 'Warehouse'
    ).required(),
    hireDate: Joi.date().required(),
    salary: Joi.number().min(0).required(),
    salaryType: Joi.string().valid('hourly', 'monthly', 'yearly').default('monthly'),
    workSchedule: Joi.string().valid('full-time', 'part-time', 'contract').default('full-time')
  }).required(),
  skills: Joi.array().items(Joi.object({
    name: Joi.string(),
    level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced', 'Expert')
  })),
  emergencyContact: Joi.object({
    name: Joi.string(),
    relationship: Joi.string(),
    phone: Joi.string()
  })
});

// Client validation schemas
const clientSchema = Joi.object({
  clientId: Joi.string().required(),
  type: Joi.string().valid('individual', 'company').required(),
  personalInfo: Joi.when('type', {
    is: 'individual',
    then: Joi.object({
      firstName: Joi.string().min(2).max(50).required(),
      lastName: Joi.string().min(2).max(50).required()
    }).required(),
    otherwise: Joi.object({
      firstName: Joi.string().min(2).max(50),
      lastName: Joi.string().min(2).max(50)
    })
  }),
  companyInfo: Joi.when('type', {
    is: 'company',
    then: Joi.object({
      name: Joi.string().min(2).max(100).required(),
      registrationNumber: Joi.string().required(),
      taxId: Joi.string()
    }).required(),
    otherwise: Joi.object({
      name: Joi.string().min(2).max(100),
      registrationNumber: Joi.string(),
      taxId: Joi.string()
    })
  }),
  contactInfo: Joi.object({
    email: Joi.string().email().required(),
    phone: Joi.string().required(),
    alternatePhone: Joi.string(),
    website: Joi.string().uri()
  }).required(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().default('Morocco')
  }).required(),
  financialInfo: Joi.object({
    creditLimit: Joi.number().min(0).default(0),
    paymentTerms: Joi.string().valid('cash', 'net-30', 'net-60', 'net-90').default('cash'),
    preferredPaymentMethod: Joi.string().valid('cash', 'check', 'virement-bancaire', 'credit-card').default('cash')
  }),
  notes: Joi.string().max(1000)
});

// Transaction validation schemas
const transactionSchema = Joi.object({
  transactionId: Joi.string().required(),
  type: Joi.string().valid('income', 'expense').required(),
  category: Joi.string().valid(
    'Sales', 'Services', 'Other Income',
    'Materials', 'Labor', 'Equipment', 'Utilities', 'Rent', 
    'Insurance', 'Marketing', 'Office Supplies', 'Transportation', 
    'Professional Services', 'Maintenance', 'Other Expenses'
  ).required(),
  description: Joi.string().min(3).max(200).required(),
  amount: Joi.number().min(0.01).required(),
  currency: Joi.string().valid('TND', 'USD', 'EUR').default('TND'),
  date: Joi.date().default(Date.now),
  paymentMethod: Joi.string().valid('cash', 'check', 'virement-bancaire', 'credit-card', 'mobile-payment').required(),
  reference: Joi.string(),
  client: Joi.when('type', {
    is: 'income',
    then: Joi.string().required(),
    otherwise: Joi.string()
  }),
  supplier: Joi.object({
    name: Joi.string(),
    contact: Joi.string()
  }),
  tags: Joi.array().items(Joi.string())
});

// Validation middleware
const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      const errorMessage = error.details.map(detail => detail.message).join(', ');
      return res.status(400).json({ message: errorMessage });
    }
    
    next();
  };
};

module.exports = {
  // Auth validations
  validateRegister: validate(registerSchema),
  validateLogin: validate(loginSchema),
  validateUpdateProfile: validate(updateProfileSchema),
  validateUpdatePassword: validate(updatePasswordSchema),
  
  // Stock validations
  validateStockItem: validate(stockItemSchema),
  validateUpdateQuantity: validate(updateQuantitySchema),
  
  // Employee validations
  validateEmployee: validate(employeeSchema),
  
  // Client validations
  validateClient: validate(clientSchema),
  
  // Transaction validations
  validateTransaction: validate(transactionSchema),
  
  // Generic validate function
  validate
};

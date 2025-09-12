import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT
};

// Create database connection pool
const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Initialize database and table
async function initializeDatabase() {
  try {
    const connection = await pool.getConnection();
    
    // Create database if it doesn't exist
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    await connection.execute(`USE ${process.env.DB_NAME}`);
    
    // Create leads table
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS leads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        mobile_number VARCHAR(15) NOT NULL,
        email VARCHAR(100) NOT NULL,
        pancard_number VARCHAR(20) NOT NULL,
        aadhar_number VARCHAR(20) NOT NULL,
        area_pincode VARCHAR(10) NOT NULL,
        requirement_type VARCHAR(50) NOT NULL,
        monthly_income DECIMAL(10,2) NOT NULL,
        source_of_income VARCHAR(50) NOT NULL,
        loan_amount DECIMAL(12,2) NOT NULL,
        lead_type VARCHAR(20) NOT NULL,
        referral_code VARCHAR(50),
        privacy_policy BOOLEAN NOT NULL DEFAULT FALSE,
        notifications_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    await connection.execute(createTableQuery);
    connection.release();
    console.log('Database and table initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Validation middleware
const validateLead = (req, res, next) => {
  const {
    fullName,
    mobileNumber,
    email,
    pancardNumber,
    aadharNumber,
    areaPincode,
    requirementType,
    monthlyIncome,
    sourceOfIncome,
    loanAmount,
    leadType,
    privacyPolicy,
    notificationsOptIn
  } = req.body;

  const errors = [];

  // Required field validation
  if (!fullName || fullName.trim().length < 2) {
    errors.push('Full name is required and must be at least 2 characters');
  }

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    errors.push('Mobile number must be a valid 10-digit Indian number');
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Valid email address is required');
  }

  if (!pancardNumber || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pancardNumber)) {
    errors.push('Valid PAN card number is required (ABCDE1234F format)');
  }

  if (!aadharNumber || !/^\d{12}$/.test(aadharNumber)) {
    errors.push('Valid 12-digit Aadhar number is required');
  }

  if (!areaPincode || !/^\d{6}$/.test(areaPincode)) {
    errors.push('Valid 6-digit pincode is required');
  }

  if (!requirementType) {
    errors.push('Requirement type is required');
  }

  if (!monthlyIncome || monthlyIncome <= 0) {
    errors.push('Monthly income must be a positive number');
  }

  if (!sourceOfIncome) {
    errors.push('Source of income is required');
  }

  if (!loanAmount || loanAmount <= 0) {
    errors.push('Loan amount must be a positive number');
  }

  if (!leadType) {
    errors.push('Lead type is required');
  }

  if (!privacyPolicy) {
    errors.push('You must accept the Privacy Policy and Terms & Conditions');
  }

  if (!notificationsOptIn) {
    errors.push('You must agree to receive calls and notifications');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors
    });
  }

  next();
};

// POST /api/leads endpoint
app.post('/api/leads', validateLead, async (req, res) => {
  try {
    const {
      fullName,
      mobileNumber,
      email,
      pancardNumber,
      aadharNumber,
      areaPincode,
      requirementType,
      monthlyIncome,
      sourceOfIncome,
      loanAmount,
      leadType,
      referralCode,
      privacyPolicy,
      notificationsOptIn
    } = req.body;

    const insertQuery = `
      INSERT INTO leads (
        full_name, mobile_number, email, pancard_number, aadhar_number,
        area_pincode, requirement_type, monthly_income, source_of_income,
        loan_amount, lead_type, referral_code, privacy_policy, notifications_opt_in
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      fullName.trim(),
      mobileNumber,
      email.toLowerCase(),
      pancardNumber.toUpperCase(),
      aadharNumber,
      areaPincode,
      requirementType,
      monthlyIncome,
      sourceOfIncome,
      loanAmount,
      leadType,
      referralCode || null,
      privacyPolicy,
      notificationsOptIn
    ];

    const [result] = await pool.execute(insertQuery, values);

    res.status(201).json({
      success: true,
      message: 'Lead added successfully',
      leadId: result.insertId
    });

  } catch (error) {
    console.error('Database error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Lead with this email or mobile number already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.'
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Start server
app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await initializeDatabase();
});
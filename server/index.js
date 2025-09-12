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

// CORS configuration
const corsOptions = {
  origin: ['http://localhost:5173', 'https://graceful-dieffenbachia-1cc1d2.netlify.app'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Supabase connection
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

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



// Validation middleware for leads
const validateLead = (req, res, next) => {
  const {
    customerName,
    mobileNumber,
    product,
    loanAmount
  } = req.body;

  const errors = [];

  if (!customerName || customerName.trim().length < 2) {
    errors.push('Customer name is required and must be at least 2 characters');
  }

  if (!mobileNumber || !/^[6-9]\d{9}$/.test(mobileNumber)) {
    errors.push('Mobile number must be a valid 10-digit Indian number');
  }

  if (!product) {
    errors.push('Product type is required');
  }

  if (!loanAmount || loanAmount <= 0) {
    errors.push('Loan amount must be a positive number');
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

// POST /api/leads - Create new lead
app.post('/api/leads', async (req, res) => {
  try {
    // Map old format to new format
    let leadData = {
      customer_name: req.body.customerName?.trim() || req.body.fullName?.trim(),
      mobile_number: req.body.mobileNumber,
      product: req.body.product || req.body.requirementType,
      loan_amount: req.body.loanAmount,
      email: req.body.email?.toLowerCase(),
      pancard_number: req.body.pancardNumber?.toUpperCase(),
      aadhar_number: req.body.aadharNumber,
      area_pincode: req.body.areaPincode,
      monthly_income: req.body.monthlyIncome,
      source_of_income: req.body.sourceOfIncome,
      lead_type: req.body.leadType,
      lead_status: 'New',
      referral_code: req.body.referralCode
    };

    // Validate required fields
    if (!leadData.customer_name || leadData.customer_name.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Customer name is required and must be at least 2 characters'
      });
    }

    if (!leadData.mobile_number || !/^[6-9]\d{9}$/.test(leadData.mobile_number)) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number must be a valid 10-digit Indian number'
      });
    }

    if (!leadData.product) {
      return res.status(400).json({
        success: false,
        message: 'Product/Requirement type is required'
      });
    }

    if (!leadData.loan_amount || leadData.loan_amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Loan amount must be a positive number'
      });
    }

    const { data, error } = await supabase
      .from('leads')
      .insert(leadData)
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }

    // Format loan amount as Indian currency string
    const formattedAmount = new Intl.NumberFormat('en-IN', {
      maximumFractionDigits: 0
    }).format(data.loan_amount) + '/-';

    res.status(201).json({
      success: true,
      message: 'Lead added successfully',
      lead: {
        customerName: data.customer_name,
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: formattedAmount,
        leadStatus: data.lead_status
      }
    });

  } catch (error) {
    console.error('Error creating lead:', error);
    
    // Handle specific Supabase errors
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({
        success: false,
        message: 'A lead with this mobile number already exists'
      });
    }
    
    if (error.code === '42P01') { // Undefined table
      return res.status(500).json({
        success: false,
        message: 'Database table not found. Please ensure proper setup.'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create lead. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/leads/:id - Get lead by ID
app.get('/api/leads/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('lead_id', req.params.id)
      .single();

    if (error) throw error;
    
    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      lead: {
        customerName: data.customer_name,
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: data.loan_amount,
        leadStatus: data.lead_status
      }
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve lead'
    });
  }
});

// PUT /api/leads/:id/status - Update lead status
app.put('/api/leads/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const { data, error } = await supabase
      .from('leads')
      .update({ lead_status: status, updated_at: new Date().toISOString() })
      .eq('lead_id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      message: 'Lead status updated successfully',
      lead: {
        customerName: data.customer_name,
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: data.loan_amount,
        leadStatus: data.lead_status
      }
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lead status'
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
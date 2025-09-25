import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 3001;

// CORS configuration
const corsOptions = {
  origin: [
    'http://localhost:5173',
    'https://graceful-dieffenbachia-1cc1d2.netlify.app'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Supabase connection
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Validation middleware for leads
const validateLead = (req, res, next) => {
  const { full_name, mobileNumber, product, loanAmount } = req.body;
  const errors = [];

  if (!full_name || full_name.trim().length < 2) {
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
app.post('/api/leads', validateLead, async (req, res) => {
  try {
    const leadData = {
      full_name: req.body.full_name?.trim() || req.body.fullName?.trim(),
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

    const { data, error } = await supabase
      .from('leads')
      .insert(leadData)
      .select()
      .single();

    if (error) throw error;

    const formattedAmount =
      new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(
        data.loan_amount
      ) + '/-';

    res.status(201).json({
      success: true,
      message: 'Lead added successfully',
      lead: {
        full_name: data.customer_name,
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: formattedAmount,
        leadStatus: data.lead_status
      }
    });
  } catch (error) {
    console.error('Error creating lead:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to create lead. Please try again.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});


app.get('/api/getleads', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('leads')
      .select('*')   // fetch all columns
      .order('created_at', { ascending: false }); // optional: newest first

    if (error) throw error;

    res.json({
      success: true,
      leads: data
    });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leads',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/leads/:id - Get lead by ID
app.get('/api/leads/:id', async (req, res) => {
  try {
    const leadId = req.params.id;

    const { data, error } = await supabase
      .from('leads')
      .select('lead_id, full_name, mobile_number, product, loan_amount, lead_status')
      .eq('lead_id', leadId)
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({
        success: false,
        message: 'Database query failed',
        error
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      lead: {
        full_name: data.full_name,          // ✅ fixed column name
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: data.loan_amount,
        leadStatus: data.lead_status
      }
    });
  } catch (error) {
    console.error('Server error:', error);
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
      return res.status(400).json({ success: false, message: 'Status is required' });
    }

    const { data, error } = await supabase
      .from('leads')
      .update({ lead_status: status, updated_at: new Date().toISOString() })
      .eq('lead_id', req.params.id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    res.json({
      success: true,
      message: 'Lead status updated successfully',
      lead: {
        full_name: data.customer_name,
        mobileNumber: data.mobile_number,
        leadId: data.lead_id,
        product: data.product,
        loanAmount: data.loan_amount,
        leadStatus: data.lead_status
      }
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, message: 'Failed to update lead status' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

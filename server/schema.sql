CREATE TABLE leads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100),
  mobile_number VARCHAR(15),
  email VARCHAR(100),
  pancard_number VARCHAR(20),
  aadhar_number VARCHAR(20),
  area_pincode VARCHAR(10),
  requirement_type VARCHAR(50),
  monthly_income DECIMAL(10,2),
  source_of_income VARCHAR(50),
  loan_amount DECIMAL(12,2),
  lead_type VARCHAR(20),
  referral_code VARCHAR(50),
  privacy_policy BOOLEAN,
  notifications_opt_in BOOLEAN,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

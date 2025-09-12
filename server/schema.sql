CREATE TABLE leads (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lead_id VARCHAR(10) UNIQUE NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  mobile_number VARCHAR(15) NOT NULL,
  email VARCHAR(100),
  pancard_number VARCHAR(20),
  aadhar_number VARCHAR(20),
  area_pincode VARCHAR(10),
  product VARCHAR(50) NOT NULL,
  monthly_income DECIMAL(10,2),
  source_of_income VARCHAR(50),
  loan_amount DECIMAL(12,2) NOT NULL,
  lead_status VARCHAR(50) DEFAULT 'New',
  lead_type VARCHAR(20),
  referral_code VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now())
);

-- Create a function to generate lead_id
CREATE OR REPLACE FUNCTION generate_lead_id() 
RETURNS trigger AS $$
BEGIN
  NEW.lead_id := to_char(NEW.id, 'FM000000');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate lead_id
CREATE TRIGGER set_lead_id
  BEFORE INSERT ON leads
  FOR EACH ROW
  EXECUTE FUNCTION generate_lead_id();

-- Add RLS policies
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON leads
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON leads
  FOR INSERT WITH CHECK (true);

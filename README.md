# Lead Management System

A React application for lead management built with Supabase and modern web technologies.

## Features

### Frontend (React + Tailwind CSS)
- Clean, LinkedIn-style form interface
- Comprehensive form validation with real-time feedback
- Toast notifications for success/error states
- Responsive design optimized for all devices
- Professional UI with smooth animations and transitions

### Backend (Node.js + Express + MySQL)
- RESTful API with proper validation
- Secure database operations with connection pooling
- Comprehensive error handling and logging
- Input sanitization and validation
- Database schema auto-creation

### Form Fields
- Full Name (text validation)
- Mobile Number (Indian format validation)
- Email ID (email format validation)
- PAN Card Number (ABCDE1234F format validation)
- Aadhar Number (12-digit validation)
- Area Pincode (6-digit validation)
- Type of Requirements (dropdown selection)
- Monthly Income (numeric validation)
- Source of Income (dropdown selection)
- Required Loan Amount (numeric validation)
- Type of Lead (Hot/Warm/Cold)
- Referral Code (optional)
- Privacy Policy acceptance (required)
- Notifications opt-in (required)

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn package manager

### Database Setup
1. Install and start MySQL server
2. Create a new database called `lead_management` (optional - will be auto-created)
3. Update database credentials in `.env` file

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   Create a `.env` file in the root directory with the following:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=lead_management
   DB_PORT=3306
   PORT=3001
   ```

3. Start the backend server:
   ```bash
   npm run server
   ```

4. In a new terminal, start the frontend development server:
   ```bash
   npm run dev
   ```

5. Open your browser and navigate to `http://localhost:5173`

### Database Schema

The application automatically creates the following table structure:

```sql
CREATE TABLE leads (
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
);
```

## API Endpoints

### POST /api/leads
Creates a new lead with comprehensive validation.

**Request Body:**
```json
{
  "fullName": "John Doe",
  "mobileNumber": "9876543210",
  "email": "john@example.com",
  "pancardNumber": "ABCDE1234F",
  "aadharNumber": "123456789012",
  "areaPincode": "560001",
  "requirementType": "Personal Loan",
  "monthlyIncome": 50000.00,
  "sourceOfIncome": "Salary",
  "loanAmount": 200000.00,
  "leadType": "Hot",
  "referralCode": "REF123",
  "privacyPolicy": true,
  "notificationsOptIn": true
}
```

**Success Response:**
```json
{
  "success": true,
  "message": "Lead added successfully",
  "leadId": 1
}
```

### GET /api/health
Health check endpoint to verify server status.

## Validation Rules

- **Full Name**: Minimum 2 characters required
- **Mobile Number**: Must be a valid 10-digit Indian mobile number (starting with 6-9)
- **Email**: Must be a valid email format
- **PAN Card**: Must follow ABCDE1234F format (5 letters, 4 digits, 1 letter)
- **Aadhar Number**: Must be exactly 12 digits
- **Pincode**: Must be exactly 6 digits
- **Income & Loan Amount**: Must be positive numbers
- **Dropdowns**: Must select valid options
- **Checkboxes**: Both privacy policy and notifications consent are required

## Error Handling

The application includes comprehensive error handling:
- Form validation with real-time feedback
- API error responses with meaningful messages
- Database connection error handling
- Duplicate entry detection
- Network error handling with user-friendly messages

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Axios, React Hot Toast, Lucide React
- **Backend**: Node.js, Express.js, MySQL2
- **Development**: Vite, ESLint, TypeScript
- **Database**: MySQL with connection pooling

## Security Features

- Input sanitization and validation
- SQL injection prevention with parameterized queries
- CORS configuration
- Environment variable configuration for sensitive data
- Proper error handling without exposing internal details

## Production Deployment

For production deployment:
1. Set up proper environment variables
2. Configure MySQL with appropriate user permissions
3. Use process managers like PM2 for the Node.js server
4. Set up proper logging and monitoring
5. Configure reverse proxy (nginx) for the frontend
6. Enable HTTPS with SSL certificates

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with proper validation and testing
4. Submit a pull request with detailed description

## License

This project is licensed under the MIT License.
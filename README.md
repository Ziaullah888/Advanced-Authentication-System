# Backend Project - User Authentication API

A Node.js Express-based REST API backend for user authentication with JWT tokens, email verification, and session management.

## Features

- **User Registration**: Register new users with email and password validation
- **User Login**: Secure login with JWT access tokens
- **Email Verification**: OTP-based email verification during registration
- **JWT Authentication**: Access and refresh token-based authentication
- **Session Management**: Track and manage user sessions
- **Rate Limiting**: Protection against brute-force attacks on login and registration
- **Password Security**: Bcrypt hashing for secure password storage
- **CORS & Security**: CORS enabled with secure cookie handling

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt
- **Email Service**: Nodemailer (Google OAuth)
- **Validation**: express-validator
- **Middleware**: Morgan (logging), CORS, Cookie Parser
- **Environment**: dotenv

## Project Structure

```
backend/
├── config/
│   └── db.js                 # MongoDB connection configuration
├── controllers/
│   └── user.controller.js    # User authentication logic
├── middlewares/
│   ├── authenticate.middleware.js   # JWT verification middleware
│   └── rateLimit.middleware.js      # Rate limiting middleware
├── models/
│   ├── user.model.js         # User schema & methods
│   ├── session.model.js      # Session tracking schema
│   └── otp.model.js          # OTP verification schema
├── routes/
│   └── user.routes.js        # Authentication endpoints
├── services/
│   └── email.service.js      # Email sending service
├── utils/
│   └── utils.js              # Helper utilities (OTP generation, etc.)
├── server.js                 # Main server entry point
├── package.json              # Dependencies & scripts
├── .env                      # Environment variables
└── .gitignore               # Git ignore rules
```

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (running locally or Atlas URI)
- npm or yarn package manager
- Google OAuth credentials (for email service)

## Installation

1. **Clone or download the project**

   ```bash
   cd backend
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create or update the `.env` file with the following variables:

   ```env
   PORT=4000
   MONGO_URI=mongodb://localhost:27017/PracticeDB
   JWT_ACCESS_SECRET=your_jwt_secret_key
   JWT_REFRESH_SECRET=your_refresh_token_secret_key

   # Google OAuth credentials for email service
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   GOOGLE_REFRESH_TOKEN=your_google_refresh_token
   GOOGLE_USER=your_email@gmail.com
   ```

4. **Ensure MongoDB is running**
   ```bash
   # If using local MongoDB
   mongod
   ```

## Running the Server

```bash
npm start
```

The server will start on the port specified in `.env` (default: 4000).

```
Server is running on port 4000
```

## API Endpoints

### Authentication Routes (`/api/auth`)

#### 1. Register User

- **Endpoint**: `POST /api/auth/register`
- **Rate Limit**: 5 requests per 15 minutes
- **Request Body**:
  ```json
  {
    "username": "john_doe",
    "email": "john@example.com",
    "password": "SecurePassword123"
  }
  ```
- **Validation Rules**:
  - Username: 3-15 characters
  - Email: Valid email format
  - Password: Minimum 6 characters
- **Response**: User object with access token & refresh token (cookie)

#### 2. Login User

- **Endpoint**: `POST /api/auth/login`
- **Rate Limit**: 5 requests per 15 minutes
- **Request Body**:
  ```json
  {
    "email": "john@example.com",
    "password": "SecurePassword123"
  }
  ```
- **Response**: Access token & refresh token (cookie)

#### 3. Get Current User

- **Endpoint**: `GET /api/auth/me`
- **Auth Required**: Yes (Bearer token)
- **Response**: Current user details

#### 4. Refresh Token

- **Endpoint**: `POST /api/auth/refresh-token`
- **Auth Required**: Refresh token (cookie)
- **Response**: New access token

#### 5. Logout

- **Endpoint**: `GET /api/auth/logout`
- **Auth Required**: Yes
- **Response**: Success message (clears refresh token cookie)

#### 6. Logout All Sessions

- **Endpoint**: `GET /api/auth/logout-all`
- **Auth Required**: Yes
- **Response**: Success message (invalidates all user sessions)

#### 7. Verify Email

- **Endpoint**: `POST /api/auth/verify-email`
- **Request Body**:
  ```json
  {
    "email": "john@example.com",
    "otp": "123456"
  }
  ```
- **Response**: Verification success

## Security Features

- **Rate Limiting**: Prevents brute-force attacks with configurable limits
- **JWT Tokens**: Secure token-based authentication with expiration
- **Password Hashing**: Bcrypt with salt for secure password storage
- **Session Management**: Track user sessions and support multi-device logout
- **CORS Protection**: Configured CORS headers
- **HttpOnly Cookies**: Refresh tokens stored in secure, HttpOnly cookies
- **Input Validation**: Express-validator for request body validation

## Database Models

### User Model

- `username`: String (unique)
- `email`: String (unique)
- `password`: String (hashed)
- `verified`: Boolean (default: false)
- Token generation methods for JWT

### Session Model

- `user`: Reference to User
- `refreshTokenHash`: Hashed refresh token
- `ip`: Client IP address
- `userAgent`: Client user agent

### OTP Model

- `user`: Reference to User
- `email`: User's email
- `otpHash`: Hashed OTP for verification
- Expiration timestamp

## Error Handling

The API returns appropriate HTTP status codes:

- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `404`: Not Found
- `500`: Internal Server Error

## Development

### Scripts

```bash
npm start     # Start server with nodemon (auto-reload on file changes)
npm test      # Run tests (not configured yet)
```

### Logs

- All requests are logged using Morgan middleware in development mode
- Error logs are printed to the console

## Middleware

- **Morgan**: HTTP request logging
- **CORS**: Cross-Origin Resource Sharing
- **Cookie Parser**: Parse cookie headers
- **Express JSON**: Parse JSON request bodies
- **Rate Limiter**: Limit requests per IP for specific endpoints
- **Authentication**: Verify JWT tokens on protected routes

## Notes

- Keep `.env` file secure and never commit it to version control
- Ensure MongoDB is running before starting the server
- Update Google OAuth credentials for email functionality
- Test all endpoints using Postman or similar tools

## Future Enhancements

- Add role-based access control (RBAC)
- Implement password reset functionality
- Add user profile management
- Implement OAuth social login (Google, GitHub)
- Add request validation schemas
- Implement API documentation with Swagger/OpenAPI
- Add comprehensive test suite
- Database migration tools

## Support

For issues or questions, refer to the project documentation or contact the development team.

---

**Created**: 2026 | **Version**: 1.0.0

const express = require('express');
const dotenv = require('dotenv').config();
const connectDB = require('./config/db');
const morgan = require('morgan');
const cors = require('cors');
const cookie = require('cookie-parser');
const app = express();

const userRoutes = require('./routes/user.routes');

// Connect to MongoDB
connectDB();

app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(cookie());

// Routes
app.get('/', (req, res) => {
  res.send('Server is running!');
});

app.use('/api/auth', userRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// error handler
app.use((err, req, res) => {
  console.error('Server error:', err);
  res
    .status(500)
    .json({ message: 'Internal server error', error: err.message });
});

// server setup
app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`);
});

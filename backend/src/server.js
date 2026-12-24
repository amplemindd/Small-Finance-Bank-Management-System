
require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/database');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Connect to PostgreSQL database first
    await connectDB();

    // Start Express server
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Small Finance Bank API running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });

  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
}

startServer();

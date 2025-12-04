// backend/db/database-config.js
require('dotenv').config();
const { Sequelize } = require('sequelize');


let sequelize;      // Primary database
let oncSequelize;   // ONC database

const AZURE_ENV = process.env.AZURE_ENV;

// Choose auth mode based on environment
if (AZURE_ENV === 'DEVELOPMENT' || AZURE_ENV === 'PRODUCTION' || AZURE_ENV === 'STAGING') {
  // Managed Identity (User Assigned) - Primary Database
  sequelize = new Sequelize(process.env.DB_NAME, process.env.AZURE_CLIENT_ID_MI, '', {
    host: process.env.DB_SERVER,
    port: parseInt(process.env.DB_PORT, 10),
    dialect: 'mssql',
    dialectOptions: {
      authentication: {
        type: 'azure-active-directory-msi-app-service',
        options: {
          clientId: process.env.AZURE_CLIENT_ID_MI,
        },
      },
      encrypt: true,
    },
    logging: false,
  });

  // Managed Identity (User Assigned) - ONC Database
  oncSequelize = new Sequelize('oncDB', process.env.AZURE_CLIENT_ID_MI, '', {
    host: process.env.DB_SERVER,
    port: parseInt(process.env.DB_PORT, 10),
    dialect: 'mssql',
    dialectOptions: {
      authentication: {
        type: 'azure-active-directory-msi-app-service',
        options: {
          clientId: process.env.AZURE_CLIENT_ID_MI,
        },
      },
      encrypt: true,
    },
    logging: false,
  });
} else {
  // Service Principal (local/dev fallback) - Primary Database
  sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_CLIENT_ID, process.env.DB_CLIENT_SECRET, {
    host: process.env.DB_SERVER,
    port: parseInt(process.env.DB_PORT, 10),
    dialect: 'mssql',
    dialectOptions: {
      authentication: {
        type: 'azure-active-directory-service-principal-secret',
        options: {
          clientId: process.env.DB_CLIENT_ID,
          clientSecret: process.env.DB_CLIENT_SECRET,
          tenantId: process.env.DB_TENANT_ID,
        },
      },
      encrypt: true,
    },
    logging: false,
  });

  // Service Principal (local/dev fallback) - ONC Database
  oncSequelize = new Sequelize('oncDB', process.env.DB_CLIENT_ID, process.env.DB_CLIENT_SECRET, {
    host: process.env.DB_SERVER,
    port: parseInt(process.env.DB_PORT, 10),
    dialect: 'mssql',
    dialectOptions: {
      authentication: {
        type: 'azure-active-directory-service-principal-secret',
        options: {
          clientId: process.env.DB_CLIENT_ID,
          clientSecret: process.env.DB_CLIENT_SECRET,
          tenantId: process.env.DB_TENANT_ID,
        },
      },
      encrypt: true,
    },
    logging: false,
  });
}

// Call this once during server bootstrap
async function connectToDatabase() {
  try {
    // Connect to primary database
    await sequelize.authenticate();
    console.log('✅ Primary database connected successfully');

    await sequelize.sync({ alter: false });
    console.log('✅ Primary database synced');

    // Connect to ONC database
    await oncSequelize.authenticate();
    console.log('✅ oncDB connected successfully');

    await oncSequelize.sync({ alter: false });
    console.log('✅ oncDB synced');
  } catch (err) {
    console.error('❌ Database connection/sync error:', err);
    throw err; // Let server.js decide how to handle
  }
}

// Optional: graceful shutdown helper
async function closeDatabase() {
  try {
    await sequelize.close();
    console.log('🛑 Primary database connection closed');

    await oncSequelize.close();
    console.log('🛑 oncDB connection closed');
  } catch (err) {
    console.error('Error closing database connection:', err);
  }
}

module.exports = { sequelize, oncSequelize, connectToDatabase, closeDatabase };
#!/usr/bin/env node

/**
 * Quick Demo Setup Script
 * This script sets up everything needed for a professor presentation demo
 */

require('dotenv').config();
const { execSync } = require('child_process');
const { logger } = require('../utils/logger');
const pool = require('../config/database');

async function checkDatabaseConnection() {
  try {
    await pool.query('SELECT 1');
    logger.info('✅ Database connection successful');
    return true;
  } catch (error) {
    logger.error('❌ Database connection failed:', error.message);
    logger.info('💡 Make sure PostgreSQL is running: docker-compose up -d postgres');
    return false;
  }
}

async function checkServices() {
  const services = {
    postgres: false,
    redis: false,
    rabbitmq: false
  };

  try {
    const result = execSync('docker-compose ps --format json', { encoding: 'utf-8' });
    const containers = result.split('\n').filter(line => line.trim()).map(line => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    }).filter(Boolean);

    containers.forEach(container => {
      if (container.Service === 'postgres' && container.State === 'running') {
        services.postgres = true;
      }
      if (container.Service === 'redis' && container.State === 'running') {
        services.redis = true;
      }
      if (container.Service === 'rabbitmq' && container.State === 'running') {
        services.rabbitmq = true;
      }
    });
  } catch (error) {
    logger.warn('Could not check Docker services:', error.message);
  }

  return services;
}

async function main() {
  logger.info('🎯 SYNAPSE Demo Setup');
  logger.info('========================\n');

  // Check database connection
  logger.info('📊 Checking database connection...');
  const dbConnected = await checkDatabaseConnection();
  if (!dbConnected) {
    logger.error('❌ Cannot proceed without database connection');
    process.exit(1);
  }

  // Check Docker services
  logger.info('\n🐳 Checking Docker services...');
  const services = await checkServices();
  logger.info(`PostgreSQL: ${services.postgres ? '✅' : '❌'}`);
  logger.info(`Redis: ${services.redis ? '✅' : '⚠️  (optional)'}`);
  logger.info(`RabbitMQ: ${services.rabbitmq ? '✅' : '⚠️  (optional)'}`);

  if (!services.postgres) {
    logger.warn('\n⚠️  PostgreSQL is not running. Starting it...');
    try {
      execSync('docker-compose up -d postgres', { stdio: 'inherit' });
      logger.info('⏳ Waiting for PostgreSQL to be ready...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error) {
      logger.error('❌ Failed to start PostgreSQL:', error.message);
      process.exit(1);
    }
  }

  // Check environment variables
  logger.info('\n🔐 Checking environment variables...');
  const required = ['JWT_SECRET', 'GEMINI_API_KEY'];
  const optional = ['HF_API_TOKEN', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'];
  
  let missing = [];
  required.forEach(key => {
    if (!process.env[key]) {
      missing.push(key);
      logger.error(`❌ Missing required: ${key}`);
    } else {
      logger.info(`✅ ${key} is set`);
    }
  });

  optional.forEach(key => {
    if (!process.env[key]) {
      logger.warn(`⚠️  Missing optional: ${key}`);
    } else {
      logger.info(`✅ ${key} is set`);
    }
  });

  if (missing.length > 0) {
    logger.error('\n❌ Missing required environment variables. Please check your .env file.');
    logger.info('💡 See ENV_SETUP.md for details');
    process.exit(1);
  }

  // Seed demo data
  logger.info('\n🌱 Seeding demo data...');
  try {
    const { seedDemoData } = require('./seedDemoData');
    await seedDemoData();
  } catch (error) {
    logger.error('❌ Failed to seed demo data:', error.message);
    process.exit(1);
  }

  // Trigger Athena analysis
  logger.info('\n🤖 Triggering Athena analysis...');
  try {
    const { triggerAthenaAnalysis } = require('./triggerAthenaAnalysis');
    await triggerAthenaAnalysis();
  } catch (error) {
    logger.warn('⚠️  Athena analysis trigger failed (this is okay if RabbitMQ/Athena is not running):', error.message);
  }

  logger.info('\n✅ Demo setup complete!');
  logger.info('\n📋 Next steps:');
  logger.info('1. Start backend: npm run dev');
  logger.info('2. Start Athena service: cd athena-service && python -m uvicorn app.main:app --reload');
  logger.info('3. Start frontend: cd frontend && npm run dev');
  logger.info('\n🎤 Demo credentials:');
  logger.info('Email: alex.chen@faffconnect.com');
  logger.info('Password: demo123');
  logger.info('\n📖 See DEMO_SETUP.md for presentation guide');
}

main().catch(error => {
  logger.error('💥 Setup failed:', error);
  process.exit(1);
});


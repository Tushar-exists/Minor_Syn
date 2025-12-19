#!/usr/bin/env node

/**
 * Start All Services Script
 * Starts Backend, Athena, and Frontend services
 */

const { spawn } = require('child_process');
const path = require('path');
const { logger } = require('../utils/logger');

const services = [
  {
    name: 'Backend',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.join(__dirname, '..'),
    port: 3000
  },
  {
    name: 'Athena Service',
    command: 'python',
    args: ['-m', 'uvicorn', 'app.main:app', '--reload', '--port', '8000'],
    cwd: path.join(__dirname, '..', 'athena-service'),
    port: 8000
  },
  {
    name: 'Frontend',
    command: 'npm',
    args: ['run', 'dev'],
    cwd: path.join(__dirname, '..', 'frontend'),
    port: 3001
  }
];

console.log('🚀 Starting SYNAPSE - All Services');
console.log('Created by TUSHAR\n');

services.forEach((service, index) => {
  console.log(`[${index + 1}/${services.length}] Starting ${service.name} (Port ${service.port})...`);
  
  const proc = spawn(service.command, service.args, {
    cwd: service.cwd,
    shell: true,
    stdio: 'inherit'
  });

  proc.on('error', (error) => {
    console.error(`❌ Error starting ${service.name}:`, error.message);
  });

  proc.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.log(`⚠️  ${service.name} exited with code ${code}`);
    }
  });
});

console.log('\n✅ All services starting!');
console.log('\n📍 Service URLs:');
console.log('   Backend:  http://localhost:3000');
console.log('   Athena:   http://localhost:8000');
console.log('   Frontend: http://localhost:3001');
console.log('\n🎤 Ready for presentation!');
console.log('   Login: alex.chen@synapse.com / demo123\n');

// Keep process alive
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down services...');
  process.exit(0);
});


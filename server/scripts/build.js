const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Building BAM Stock Management...');

try {
  // Clean previous builds
  console.log('🧹 Cleaning previous builds...');
  if (fs.existsSync('dist-electron')) {
    fs.rmSync('dist-electron', { recursive: true, force: true });
  }

  // Build client
  console.log('📦 Building client...');
  execSync('cd client && npm run build', { stdio: 'inherit' });

  // Install server dependencies for production
  console.log('📦 Installing server dependencies...');
  execSync('cd server && npm install --production', { stdio: 'inherit' });

  // Build Electron app
  console.log('⚡ Building Electron app...');
  execSync('electron-builder --publish=never', { stdio: 'inherit' });

  console.log('✅ Build completed successfully!');
  console.log('📁 Output directory: dist-electron/');

} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}
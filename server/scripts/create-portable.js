const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const archiver = require('archiver');

console.log('🚀 Creating Portable BAM Stock Management...');

async function createPortable() {
  try {
    // Clean previous builds
    console.log('🧹 Cleaning previous builds...');
    if (fs.existsSync('BAM-Stock-Management-Portable')) {
      fs.rmSync('BAM-Stock-Management-Portable', { recursive: true, force: true });
    }

    // Create portable directory structure
    console.log('📁 Creating portable structure...');
    fs.mkdirSync('BAM-Stock-Management-Portable', { recursive: true });
    fs.mkdirSync('BAM-Stock-Management-Portable/client', { recursive: true });
    fs.mkdirSync('BAM-Stock-Management-Portable/server', { recursive: true });

    // Build client
    console.log('📦 Building React client...');
    execSync('cd client && npm run build', { stdio: 'inherit' });

    // Copy client build
    console.log('📁 Copying client files...');
    copyClientFiles();

    // Copy server files (excluding node_modules and db files)
    console.log('📁 Copying server files...');
    copyServerFiles();

    // Install server dependencies
    console.log('📦 Installing server dependencies...');
    execSync('cd BAM-Stock-Management-Portable/server && npm install --omit=dev', { stdio: 'inherit' });

    // Create startup scripts
    console.log('📄 Creating startup scripts...');
    createStartupScripts();

    // Create documentation
    console.log('📄 Creating documentation...');
    createDocumentation();

    // Create ZIP archive
    console.log('📦 Creating ZIP archive...');
    await createZipArchive();

    console.log('✅ Portable version created successfully!');
    console.log('📁 Files created:');
    console.log('   - BAM-Stock-Management-Portable/ (folder)');
    console.log('   - BAM-Stock-Management-Portable.zip (archive)');

  } catch (error) {
    console.error('❌ Build failed:', error.message);
    process.exit(1);
  }
}

function copyDirectory(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Source directory does not exist: ${src}`);
  }
  
  fs.mkdirSync(dest, { recursive: true });
  const items = fs.readdirSync(src);
  
  for (const item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    
    if (fs.statSync(srcPath).isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function copyClientFiles() {
  // Copy built client files
  if (fs.existsSync('client/dist')) {
    copyDirectory('client/dist', 'BAM-Stock-Management-Portable/client/dist');
    console.log('✅ Client dist files copied');
  } else {
    console.error('❌ Client dist folder not found. Please run "npm run build" in client folder first.');
    process.exit(1);
  }

  // Ensure logo is specifically copied
  const logoSrc = 'client/public/images/bam-logo.png';
  const logoDest = 'BAM-Stock-Management-Portable/client/dist/images/bam-logo.png';
  
  if (fs.existsSync(logoSrc)) {
    // Create images directory if it doesn't exist
    fs.mkdirSync(path.dirname(logoDest), { recursive: true });
    fs.copyFileSync(logoSrc, logoDest);
    console.log('✅ BAM logo copied to portable version');
  } else {
    console.warn('⚠️  BAM logo not found at:', logoSrc);
  }
}

function copyServerFiles() {
  const serverFiles = [
    'config',
    'controllers', 
    'middleware',
    'models',
    'routes',
    'schedulers',
    'templates',
    'utils',
    'server.js',
    'package.json'
  ];

  // Copy server files
  for (const file of serverFiles) {
    const srcPath = path.join('server', file);
    const destPath = path.join('BAM-Stock-Management-Portable/server', file);
    
    if (fs.existsSync(srcPath)) {
      if (fs.statSync(srcPath).isDirectory()) {
        copyDirectory(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }

  // Create data directory
  fs.mkdirSync('BAM-Stock-Management-Portable/server/data', { recursive: true });
  fs.writeFileSync('BAM-Stock-Management-Portable/server/data/.gitkeep', '');

  // Copy .env file but create a production version
  const envContent = `NODE_ENV=production
PORT=5000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d`;

  fs.writeFileSync('BAM-Stock-Management-Portable/server/.env', envContent);
}

function createStartupScripts() {
  // Windows batch file
  const startBat = `@echo off
title BAM Stock Management
echo.
echo ========================================
echo   BAM Stock Management System
echo ========================================
echo.
echo Starting server...
echo.

cd /d "%~dp0"
cd server

REM Check if Node.js is available
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo.
    echo Please install Node.js from: https://nodejs.org
    echo Download the LTS version and install it.
    echo.
    pause
    exit /b 1
)

REM Start the server
echo Server starting on port 5000...
start /B node server.js

REM Wait for server to start
timeout /t 5 /nobreak >nul

REM Open browser
echo Opening application...
start http://localhost:5000

echo.
echo ========================================
echo Application is running!
echo.
echo Server: http://localhost:5000
echo.
echo Close this window to stop the server.
echo ========================================
echo.

REM Keep the window open
pause >nul`;

  // Linux/Mac shell script
  const startSh = `#!/bin/bash

echo "========================================"
echo "   BAM Stock Management System"
echo "========================================"
echo ""
echo "Starting server..."
echo ""

# Change to script directory
cd "$(dirname "$0")"
cd server

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed or not in PATH"
    echo ""
    echo "Please install Node.js from: https://nodejs.org"
    echo "Download the LTS version and install it."
    echo ""
    read -p "Press any key to exit..."
    exit 1
fi

# Start the server
echo "Server starting on port 5000..."
node server.js &
SERVER_PID=$!

# Wait for server to start
sleep 5

# Open browser (try different commands for different systems)
echo "Opening application..."
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:5000
elif command -v open &> /dev/null; then
    open http://localhost:5000
else
    echo "Please open http://localhost:5000 in your browser"
fi

echo ""
echo "========================================"
echo "Application is running!"
echo ""
echo "Server: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop the server."
echo "========================================"
echo ""

# Wait for server process
wait $SERVER_PID`;

  fs.writeFileSync('BAM-Stock-Management-Portable/start.bat', startBat);
  fs.writeFileSync('BAM-Stock-Management-Portable/start.sh', startSh);
  
  // Make shell script executable (on Unix systems)
  try {
    fs.chmodSync('BAM-Stock-Management-Portable/start.sh', '755');
  } catch (e) {
    // Ignore on Windows
  }
}

function createDocumentation() {
  const readme = `# BAM Stock Management - Portable Version

## Quick Start

### Windows Users
1. Double-click \`start.bat\`
2. Wait for the application to open in your browser
3. Create your admin account on first run

### Mac/Linux Users
1. Open Terminal in this folder
2. Run: \`./start.sh\`
3. Or run: \`bash start.sh\`
4. Wait for the application to open in your browser
5. Create your admin account on first run

## Requirements

- **Node.js 18+** (Download from: https://nodejs.org)
- **Modern web browser** (Chrome, Firefox, Safari, Edge)

## First Time Setup

1. **Install Node.js** if not already installed
2. **Run the application** using the startup script
3. **Create admin account** with these details:
   - Username: admin
   - Email: admin@test.com
   - Password: 123456 (change after first login)

## Troubleshooting

### "Node.js not found" Error
- Download and install Node.js from https://nodejs.org
- Choose the LTS (Long Term Support) version
- Restart your computer after installation

### "Port 5000 already in use" Error
- Close any other applications using port 5000
- Or edit \`server/server.js\` and change PORT to another number (like 3000)

### Application won't load
- Wait 10-15 seconds after starting for server to fully initialize
- Check if your antivirus is blocking the application
- Try opening http://localhost:5000 manually in your browser

### Database Issues
- The database file is created automatically in \`server/data/\`
- If you have issues, delete the \`server/data/\` folder and restart

## Features

- ✅ Complete stock management system
- ✅ Employee management
- ✅ Client management
- ✅ Financial tracking
- ✅ Invoicing and quotations
- ✅ Offline operation (no internet required)
- ✅ Automatic database backups

## File Structure

\`\`\`
BAM-Stock-Management-Portable/
├── start.bat              # Windows startup script
├── start.sh               # Mac/Linux startup script  
├── README.md              # This file
├── client/                # Web application files
│   └── dist/              # Built web app
└── server/                # Backend server
    ├── server.js          # Main server file
    ├── data/              # Database files (auto-created)
    └── [other files]      # Server components
\`\`\`

## Support

For technical support:
- Email: support@bam-carpentry.com
- Check the troubleshooting section above
- Ensure Node.js is properly installed

## Version

Version: 1.0.0
Built: ${new Date().toLocaleDateString()}

---

**BAM Stock Management** - Professional carpentry business management system.`;

  const installGuide = `# Installation Guide - BAM Stock Management

## Step-by-Step Installation

### 1. Download & Extract
- Extract the ZIP file to your desired location
- Example: \`C:\\BAM-Stock-Management\` or \`/home/user/BAM-Stock-Management\`

### 2. Install Node.js (If Not Already Installed)

#### Windows:
1. Go to https://nodejs.org
2. Download "LTS" version (recommended)
3. Run the installer (.msi file)
4. Follow the installation wizard
5. Restart your computer

#### Mac:
1. Go to https://nodejs.org
2. Download "LTS" version
3. Run the installer (.pkg file)
4. Follow the installation wizard

#### Linux (Ubuntu/Debian):
\`\`\`bash
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs
\`\`\`

### 3. Run the Application

#### Windows:
- Double-click \`start.bat\`
- Windows might show a security warning - click "More info" then "Run anyway"

#### Mac:
- Open Terminal
- Navigate to the folder: \`cd /path/to/BAM-Stock-Management-Portable\`
- Run: \`./start.sh\`

#### Linux:
- Open Terminal
- Navigate to the folder: \`cd /path/to/BAM-Stock-Management-Portable\`
- Run: \`bash start.sh\`

### 4. First Login
- The application will open in your default browser
- Create admin account:
  - Username: \`admin\`
  - Email: \`admin@test.com\`
  - Password: \`123456\`
- **Important**: Change the password after first login!

## Verification

To verify everything is working:
1. Server should start on port 5000
2. Browser should open automatically
3. You should see the login page
4. After creating admin account, you should see the dashboard

## Common Issues & Solutions

### Issue: "Command not found: node"
**Solution**: Node.js is not installed or not in system PATH
- Reinstall Node.js from nodejs.org
- Restart computer after installation

### Issue: "Port 5000 is already in use"
**Solution**: Another application is using port 5000
- Close other applications
- Or edit \`server/server.js\` line 21: change \`5000\` to \`3000\`

### Issue: "Permission denied" (Mac/Linux)
**Solution**: Make script executable
\`\`\`bash
chmod +x start.sh
\`\`\`

### Issue: Browser doesn't open automatically
**Solution**: Open manually
- Go to: http://localhost:5000

## Security Notes

- This application runs locally on your computer
- No data is sent to external servers
- Database files are stored in \`server/data/\`
- Regular backups are recommended

## Need Help?

Contact: support@bam-carpentry.com

Include this information when asking for help:
- Operating System (Windows 10, macOS, Ubuntu, etc.)
- Node.js version (run \`node --version\` in terminal)
- Error messages (exact text)
- Screenshots of any error dialogs`;

  fs.writeFileSync('BAM-Stock-Management-Portable/README.md', readme);
  fs.writeFileSync('BAM-Stock-Management-Portable/INSTALL.md', installGuide);
}

async function createZipArchive() {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream('BAM-Stock-Management-Portable.zip');
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`📦 ZIP archive created: ${archive.pointer()} bytes`);
      resolve();
    });

    archive.on('error', (err) => {
      reject(err);
    });

    archive.pipe(output);
    archive.directory('BAM-Stock-Management-Portable/', false);
    archive.finalize();
  });
}

// Run the build
createPortable();
# Installation Guide - BAM Stock Management

## Step-by-Step Installation

### 1. Download & Extract
- Extract the ZIP file to your desired location
- Example: `C:\BAM-Stock-Management` or `/home/user/BAM-Stock-Management`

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
```bash
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 3. Run the Application

#### Windows:
- Double-click `start.bat`
- Windows might show a security warning - click "More info" then "Run anyway"

#### Mac:
- Open Terminal
- Navigate to the folder: `cd /path/to/BAM-Stock-Management-Portable`
- Run: `./start.sh`

#### Linux:
- Open Terminal
- Navigate to the folder: `cd /path/to/BAM-Stock-Management-Portable`
- Run: `bash start.sh`

### 4. First Login
- The application will open in your default browser
- Create admin account:
  - Username: `admin`
  - Email: `admin@test.com`
  - Password: `123456`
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
- Or edit `server/server.js` line 21: change `5000` to `3000`

### Issue: "Permission denied" (Mac/Linux)
**Solution**: Make script executable
```bash
chmod +x start.sh
```

### Issue: Browser doesn't open automatically
**Solution**: Open manually
- Go to: http://localhost:5000

## Security Notes

- This application runs locally on your computer
- No data is sent to external servers
- Database files are stored in `server/data/`
- Regular backups are recommended

## Need Help?

Contact: support@bam-carpentry.com

Include this information when asking for help:
- Operating System (Windows 10, macOS, Ubuntu, etc.)
- Node.js version (run `node --version` in terminal)
- Error messages (exact text)
- Screenshots of any error dialogs
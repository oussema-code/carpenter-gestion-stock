# BAM Stock Management - Portable Version

## Quick Start

### Windows Users
1. Double-click `start.bat`
2. Wait for the application to open in your browser
3. Create your admin account on first run

### Mac/Linux Users
1. Open Terminal in this folder
2. Run: `./start.sh`
3. Or run: `bash start.sh`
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
- Or edit `server/server.js` and change PORT to another number (like 3000)

### Application won't load
- Wait 10-15 seconds after starting for server to fully initialize
- Check if your antivirus is blocking the application
- Try opening http://localhost:5000 manually in your browser

### Database Issues
- The database file is created automatically in `server/data/`
- If you have issues, delete the `server/data/` folder and restart

## Features

- ✅ Complete stock management system
- ✅ Employee management
- ✅ Client management
- ✅ Financial tracking
- ✅ Invoicing and quotations
- ✅ Offline operation (no internet required)
- ✅ Automatic database backups

## File Structure

```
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
```

## Support

For technical support:
- Email: support@bam-carpentry.com
- Check the troubleshooting section above
- Ensure Node.js is properly installed

## Version

Version: 1.0.0
Built: 04/08/2025

---

**BAM Stock Management** - Professional carpentry business management system.
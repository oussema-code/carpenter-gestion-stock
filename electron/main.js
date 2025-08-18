const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// Check if running in development
const isDev = process.env.NODE_ENV === 'development' || process.defaultApp || /[\\/]electron-prebuilt[\\/]/.test(process.execPath) || /[\\/]electron[\\/]/.test(process.execPath);

let mainWindow;
let server;
let serverStarted = false;

async function startServer() {
  if (isDev) {
    console.log('Development mode - server should be running separately');
    return Promise.resolve();
  }

  try {
    console.log('Starting embedded server...');
    
    // In production, the server files are unpacked due to asarUnpack configuration
    const serverPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'server');
    
    // Change working directory to server folder
    process.chdir(serverPath);
    
    // Set environment variables
    process.env.NODE_ENV = 'production';
    process.env.PORT = '5000';
    
    // Import and start the server directly
    const startServerFunction = require(path.join(serverPath, 'server.js'));
    
    // If server.js exports a function, call it; otherwise it should start automatically
    if (typeof startServerFunction === 'function') {
      server = startServerFunction();
    }
    
    console.log('✅ Server started successfully');
    serverStarted = true;
    
    // Give server time to fully initialize
    return new Promise(resolve => setTimeout(resolve, 3000));
    
  } catch (error) {
    console.error('Failed to start server:', error);
    
    // Fallback: try to start a simple HTTP server
    try {
      console.log('Attempting fallback server...');
      const express = require('express');
      const fallbackApp = express();
      
      // Serve static files from client/dist
      const clientPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'client', 'dist');
      fallbackApp.use(express.static(clientPath));
      
      // Basic API endpoint
      fallbackApp.get('/api/health', (req, res) => {
        res.json({ message: 'Fallback server running', timestamp: new Date() });
      });
      
      // Catch all for React routing
      fallbackApp.get('*', (req, res) => {
        res.sendFile(path.join(clientPath, 'index.html'));
      });
      
      server = fallbackApp.listen(5000, '127.0.0.1', () => {
        console.log('✅ Fallback server started on port 5000');
        serverStarted = true;
      });
      
      return new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (fallbackError) {
      console.error('Fallback server also failed:', fallbackError);
      throw new Error('Unable to start any server');
    }
  }
}

function createWindow() {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      webSecurity: !isDev
    },
    show: false,
    titleBarStyle: 'default',
    backgroundColor: '#f8fafc'
  });

  // Load the app
  let startUrl;
  
  if (isDev) {
    startUrl = 'http://localhost:5173'; // Vite dev server
  } else {
    // In production, load from local server
    startUrl = 'http://localhost:5000';
  }
  
  console.log('Loading URL:', startUrl);
  mainWindow.loadURL(startUrl);

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
    if (server && server.close) {
      server.close();
    }
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Create application menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Quit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: 'Redo', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: 'Force Reload', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: 'Toggle Developer Tools', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { type: 'separator' },
        { label: 'Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About BAM Stock Management',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'About',
              message: 'BAM Stock Management',
              detail: 'Professional stock management system for carpenter businesses.\nVersion 1.0.0'
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// App event handlers
app.whenReady().then(async () => {
  try {
    // Start server first, then create window
    await startServer();
    createWindow();
    createMenu();
  } catch (error) {
    console.error('Failed to start server:', error);
    
    // Show error dialog and exit
    dialog.showErrorBox(
      'Server Startup Failed', 
      `Failed to start the application server:\n\n${error.message}\n\nThe application will now close.`
    );
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (server && server.close) {
    server.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (server && server.close) {
    server.close();
  }
});
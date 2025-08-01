const { app, BrowserWindow, Menu, ipcMain, dialog, shell, protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

// Replace electron-is-dev with simple environment check
const isDev = process.env.NODE_ENV === 'development' || process.defaultApp || /[\\/]electron-prebuilt[\\/]/.test(process.execPath) || /[\\/]electron[\\/]/.test(process.execPath);

let mainWindow;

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
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: !isDev // Disable web security in development
    },
    icon: path.join(__dirname, '../client/public/images/bam-logo.png'),
    show: false,
    titleBarStyle: 'default',
    backgroundColor: '#f8fafc'
  });

  // Load the app
  let startUrl;
  
  if (isDev) {
    startUrl = 'http://localhost:5173'; // Vite dev server
  } else {
    const distPath = path.join(__dirname, '../client/dist');
    const indexPath = path.join(distPath, 'index.html');
    
    // Check if the built files exist
    if (fs.existsSync(indexPath)) {
      // Use pathToFileURL to ensure proper file URL formatting
      startUrl = pathToFileURL(indexPath).href;
      
      // Register a custom protocol for loading assets
      protocol.registerFileProtocol('app', (request, callback) => {
        const url = request.url.substr(6); // Remove 'app://' prefix
        const filePath = path.join(distPath, url);
        callback({ path: filePath });
      });
    } else {
      console.error('Built files not found at:', indexPath);
      console.error('Make sure to run "npm run build" first');
      // Fallback to a simple error page
      startUrl = `data:text/html,<h1>Build files not found</h1><p>Please run "npm run build" first</p>`;
    }
  }
  
  console.log('Loading URL:', startUrl);
  console.log('isDev:', isDev);
  console.log('__dirname:', __dirname);
  
  mainWindow.loadURL(startUrl);

  // Show window when ready to prevent visual flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    
    if (isDev) {
      mainWindow.webContents.openDevTools();
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Handle loading errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Failed to load:', errorCode, errorDescription, validatedURL);
    
    if (isDev && errorCode === -102) { // ERR_CONNECTION_REFUSED
      console.log('Retrying connection to dev server...');
      setTimeout(() => {
        mainWindow.loadURL(startUrl);
      }, 2000);
    }
  });

  // Add debugging for resource loading
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    console.error('Resource failed to load:', {
      errorCode,
      errorDescription,
      validatedURL
    });
  });
}

// Create application menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'New Stock Item',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow.webContents.send('navigate', '/stock/add');
          }
        },
        {
          label: 'New Client',
          accelerator: 'CmdOrCtrl+Shift+C',
          click: () => {
            mainWindow.webContents.send('navigate', '/clients/add');
          }
        },
        {
          label: 'New Employee',
          accelerator: 'CmdOrCtrl+Shift+E',
          click: () => {
            mainWindow.webContents.send('navigate', '/employees/add');
          }
        },
        { type: 'separator' },
        {
          label: 'Export Data',
          accelerator: 'CmdOrCtrl+E',
          click: () => {
            // Handle export functionality
            mainWindow.webContents.send('export-data');
          }
        },
        { type: 'separator' },
        {
          label: 'Exit',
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
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectall' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Navigate',
      submenu: [
        {
          label: 'Dashboard',
          accelerator: 'CmdOrCtrl+1',
          click: () => {
            mainWindow.webContents.send('navigate', '/dashboard');
          }
        },
        {
          label: 'Stock',
          accelerator: 'CmdOrCtrl+2',
          click: () => {
            mainWindow.webContents.send('navigate', '/stock');
          }
        },
        {
          label: 'Employees',
          accelerator: 'CmdOrCtrl+3',
          click: () => {
            mainWindow.webContents.send('navigate', '/employees');
          }
        },
        {
          label: 'Clients',
          accelerator: 'CmdOrCtrl+4',
          click: () => {
            mainWindow.webContents.send('navigate', '/clients');
          }
        },
        {
          label: 'Finance',
          accelerator: 'CmdOrCtrl+5',
          click: () => {
            mainWindow.webContents.send('navigate', '/finance');
          }
        },
        {
          label: 'Annual Report',
          accelerator: 'CmdOrCtrl+6',
          click: () => {
            mainWindow.webContents.send('navigate', '/finance/bilan');
          }
        }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'close' }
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
              title: 'About BAM Stock Management',
              message: 'BAM Stock Management',
              detail: 'Professional stock management system for carpenter businesses.\n\nVersion: 1.0.0\n\n© 2024 BAM Stock Management. All rights reserved.',
              buttons: ['OK']
            });
          }
        },
        {
          label: 'Learn More',
          click: () => {
            shell.openExternal('https://github.com/your-repo/bam-stock-management');
          }
        }
      ]
    }
  ];

  // macOS specific menu adjustments
  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    });

    // Window menu
    template[5].submenu = [
      { role: 'close' },
      { role: 'minimize' },
      { role: 'zoom' },
      { type: 'separator' },
      { role: 'front' }
    ];
  }

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result;
});

ipcMain.handle('export-data', async (event, data, format) => {
  // Handle data export
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: `bam-export-${new Date().toISOString().split('T')[0]}.${format}`,
    filters: [
      { name: 'Excel Files', extensions: ['xlsx'] },
      { name: 'CSV Files', extensions: ['csv'] },
      { name: 'JSON Files', extensions: ['json'] }
    ]
  });
  return result;
});

ipcMain.handle('show-notification', (event, title, body) => {
  // Handle notifications
  return { title, body };
});

// Window controls
ipcMain.on('window-minimize', () => {
  mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});

ipcMain.on('window-close', () => {
  mainWindow.close();
});

ipcMain.handle('window-is-maximized', () => {
  return mainWindow.isMaximized();
});

// Development helpers
if (isDev) {
  ipcMain.on('open-dev-tools', () => {
    mainWindow.webContents.openDevTools();
  });
}

// Debugging function for paths
function debugPaths() {
  console.log('=== Path Debugging ===');
  console.log('__dirname:', __dirname);
  console.log('process.cwd():', process.cwd());
  console.log('app.getAppPath():', app.getAppPath());
  
  const distPath = path.join(__dirname, '../client/dist');
  const indexPath = path.join(distPath, 'index.html');
  const assetsPath = path.join(distPath, 'assets');
  
  console.log('Dist path:', distPath);
  console.log('Index path:', indexPath);
  console.log('Assets path:', assetsPath);
  
  console.log('Dist exists:', fs.existsSync(distPath));
  console.log('Index exists:', fs.existsSync(indexPath));
  console.log('Assets exists:', fs.existsSync(assetsPath));
  
  if (fs.existsSync(distPath)) {
    console.log('Dist contents:', fs.readdirSync(distPath));
  }
  
  if (fs.existsSync(assetsPath)) {
    console.log('Assets contents:', fs.readdirSync(assetsPath));
  }
  console.log('======================');
}

// App event handlers
app.whenReady().then(() => {
  // Register protocols before creating window
  if (!isDev) {
    protocol.registerFileProtocol('file', (request, callback) => {
      const pathname = decodeURI(request.url.replace('file:///', ''));
      callback(pathname);
    });
  }
  
  debugPaths();
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (navigationEvent, navigationURL) => {
    event.preventDefault();
  });
});

module.exports = { mainWindow };

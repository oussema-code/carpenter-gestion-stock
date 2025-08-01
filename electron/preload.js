const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Navigation
  onNavigate: (callback) => {
    ipcRenderer.on('navigate', callback);
  },
  
  // Remove listener
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },

  // App info
  getAppVersion: () => {
    return ipcRenderer.invoke('get-app-version');
  },

  // File system operations (if needed later)
  selectDirectory: () => {
    return ipcRenderer.invoke('select-directory');
  },

  // Print functionality
  print: () => {
    return ipcRenderer.invoke('print');
  },

  // Export functionality
  exportData: (data, format) => {
    return ipcRenderer.invoke('export-data', data, format);
  },

  // System notifications
  showNotification: (title, body) => {
    return ipcRenderer.invoke('show-notification', title, body);
  }
});

// Window controls
contextBridge.exposeInMainWorld('windowAPI', {
  minimize: () => {
    ipcRenderer.send('window-minimize');
  },
  
  maximize: () => {
    ipcRenderer.send('window-maximize');
  },
  
  close: () => {
    ipcRenderer.send('window-close');
  },

  isMaximized: () => {
    return ipcRenderer.invoke('window-is-maximized');
  }
});

// Development helpers
if (process.env.NODE_ENV === 'development') {
  contextBridge.exposeInMainWorld('devAPI', {
    openDevTools: () => {
      ipcRenderer.send('open-dev-tools');
    }
  });
}

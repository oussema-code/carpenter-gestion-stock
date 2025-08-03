import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Import your pages
import Login from './pages/Auth/Login';
import Dashboard from './pages/Dashboard';
import StockList from './pages/Stock/StockList';
import AddStock from './pages/Stock/AddStock';
import EditStock from './pages/Stock/EditStock'; // Import EditStock
import ClientList from './pages/Clients/ClientList';
import AddClient from './pages/Clients/AddClient';
import EditClient from './pages/Clients/EditClient'; // Import EditClient
import EmployeeList from './pages/Employees/EmployeeList';
import AddEmployee from './pages/Employees/AddEmployee';
import EditEmployee from './pages/Employees/EditEmployee'; // Import EditEmployee
import AdvanceHistory from './pages/Employees/AdvanceHistory';
import BilanYear from './pages/Finance/BilanYear';
import Transactions from './pages/Finance/Transactions';
import Devis from './pages/Finance/Devis';
import Facture from './pages/Finance/Facture';
import Settings from './pages/Settings';
import EditTransaction from './pages/Finance/EditTransaction'; // Import EditTransaction
import PaymentHistory from './pages/Clients/PaymentHistory'; // Import PaymentHistory

import './App.css';

// Navigation component to handle Electron menu navigation
const NavigationHandler = () => {
  const navigate = useNavigate();

  useEffect(() => {
    console.log('NavigationHandler mounted');
    
    // Listen for navigation events from Electron menu
    if (window.electronAPI) {
      console.log('electronAPI found, setting up navigation listener');
      
      const handleNavigation = (event, path) => {
        console.log('Navigation event received:', path);
        navigate(path);
      };

      window.electronAPI.onNavigate(handleNavigation);

      // Cleanup
      return () => {
        if (window.electronAPI.removeAllListeners) {
          window.electronAPI.removeAllListeners('navigate');
        }
      };
    } else {
      console.log('electronAPI not found - running in browser mode');
    }
  }, [navigate]);

  return null;
};

// Create AppContent component that uses AuthProvider inside Router
const AppContent = () => {
  return (
    <AuthProvider>
      <NavigationHandler />
      <div className="App">
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          
          {/* Protected routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          {/* Stock routes */}
          <Route path="/stock" element={
            <ProtectedRoute>
              <StockList />
            </ProtectedRoute>
          } />
          
          <Route path="/stock/add" element={
            <ProtectedRoute>
              <AddStock />
            </ProtectedRoute>
          } />

          {/* ADD THIS ROUTE - Stock Edit */}
          <Route path="/stock/edit/:id" element={
            <ProtectedRoute>
              <EditStock />
            </ProtectedRoute>
          } />
          
          {/* Client routes */}
          <Route path="/clients" element={
            <ProtectedRoute>
              <ClientList />
            </ProtectedRoute>
          } />
          
          <Route path="/clients/add" element={
            <ProtectedRoute>
              <AddClient />
            </ProtectedRoute>
          } />

          {/* ADD THIS ROUTE - Client Edit */}
          <Route path="/clients/edit/:id" element={
            <ProtectedRoute>
              <EditClient />
            </ProtectedRoute>
          } />
          
          {/* Employee routes */}
          <Route path="/employees" element={
            <ProtectedRoute>
              <EmployeeList />
            </ProtectedRoute>
          } />
          
          <Route path="/employees/add" element={
            <ProtectedRoute>
              <AddEmployee />
            </ProtectedRoute>
          } />

          {/* ADD THIS ROUTE - Employee Edit */}
          <Route path="/employees/edit/:id" element={
            <ProtectedRoute>
              <EditEmployee />
            </ProtectedRoute>
          } />
          
          {/* ADD THIS NEW ROUTE - Advance History */}
          <Route path="/employees/:id/advances" element={
            <ProtectedRoute>
              <AdvanceHistory />
            </ProtectedRoute>
          } />
          
          {/* Finance routes */}
          <Route path="/finance" element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          } />
          
          <Route path="/finance/transactions" element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          } />
          
          <Route path="/finance/bilan" element={
            <ProtectedRoute>
              <BilanYear />
            </ProtectedRoute>
          } />
          
          <Route path="/finance/transactions" element={
            <ProtectedRoute>
              <Transactions />
            </ProtectedRoute>
          } />
          
          <Route path="/finance/devis" element={
            <ProtectedRoute>
              <Devis />
            </ProtectedRoute>
          } />
          
          <Route path="/finance/factures" element={
            <ProtectedRoute>
              <Facture />
            </ProtectedRoute>
          } />

          {/* ADD THIS ROUTE - Transaction Edit */}
          <Route path="/finance/transactions/edit/:id" element={
            <ProtectedRoute>
              <EditTransaction />
            </ProtectedRoute>
          } />
          
          {/* Settings */}
          <Route path="/settings" element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          } />

          {/* ADD THIS ROUTE - Payment History */}
          <Route path="/clients/:id/payment-history" element={
            <ProtectedRoute>
              <PaymentHistory />
            </ProtectedRoute>
          } />
        </Routes>
      </div>
    </AuthProvider>
  );
};

function App() {
  console.log('App component rendering');
  
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;

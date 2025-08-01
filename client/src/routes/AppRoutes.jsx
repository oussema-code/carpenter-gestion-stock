import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // ← CHANGE: from '../hooks/useAuth' to '../context/AuthContext'

// Auth Components
import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';

// Main Components
import Dashboard from '../pages/Dashboard';

// Stock Components  
import StockList from '../pages/Stock/StockList';
import AddStock from '../pages/Stock/AddStock';
import EditStock from '../pages/Stock/EditStock';
import StockDetails from '../pages/Stock/StockDetails';

// Client Components
import ClientList from '../pages/Clients/ClientList';
import AddClient from '../pages/Clients/AddClient';
import EditClient from '../pages/Clients/EditClient';

// Employee Components
import EmployeeList from '../pages/Employees/EmployeeList';
import AddEmployee from '../pages/Employees/AddEmployee';
import EditEmployee from '../pages/Employees/EditEmployee';

// Finance Components
import Transactions from '../pages/Finance/Transactions';
import Devis from '../pages/Finance/Devis';
import Facture from '../pages/Finance/Facture';
import BilanYear from '../pages/Finance/BilanYear';

// Other Components
import Statistics from '../pages/Statistics/Statistics';
import Settings from '../pages/Settings';

const AppRoutes = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Auth Routes */}
      <Route 
        path="/login" 
        element={!isAuthenticated ? <Login /> : <Navigate to="/dashboard" />} 
      />
      <Route 
        path="/register" 
        element={!isAuthenticated ? <Register /> : <Navigate to="/dashboard" />} 
      />

      {/* Protected Routes */}
      <Route 
        path="/dashboard" 
        element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} 
      />
      
      {/* Stock Routes */}
      <Route 
        path="/stock" 
        element={isAuthenticated ? <StockList /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/stock/add" 
        element={isAuthenticated ? <AddStock /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/stock/edit/:id" 
        element={isAuthenticated ? <EditStock /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/stock/:id" 
        element={isAuthenticated ? <StockDetails /> : <Navigate to="/login" />} 
      />

      {/* Client Routes */}
      <Route 
        path="/clients" 
        element={isAuthenticated ? <ClientList /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/clients/add" 
        element={isAuthenticated ? <AddClient /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/clients/edit/:id" 
        element={isAuthenticated ? <EditClient /> : <Navigate to="/login" />} 
      />

      {/* Employee Routes */}
      <Route 
        path="/employees" 
        element={isAuthenticated ? <EmployeeList /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/employees/add" 
        element={isAuthenticated ? <AddEmployee /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/employees/edit/:id" 
        element={isAuthenticated ? <EditEmployee /> : <Navigate to="/login" />} 
      />

      {/* Finance Routes */}
      <Route 
        path="/finance" 
        element={isAuthenticated ? <Transactions /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/finance/devis" 
        element={isAuthenticated ? <Devis /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/finance/factures" 
        element={isAuthenticated ? <Facture /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/finance/bilan" 
        element={isAuthenticated ? <BilanYear /> : <Navigate to="/login" />} 
      />

      {/* Other Routes */}
      <Route 
        path="/statistics" 
        element={isAuthenticated ? <Statistics /> : <Navigate to="/login" />} 
      />
      <Route 
        path="/settings" 
        element={isAuthenticated ? <Settings /> : <Navigate to="/login" />} 
      />

      {/* Default Routes */}
      <Route 
        path="/" 
        element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} />} 
      />
    </Routes>
  );
};

export default AppRoutes;

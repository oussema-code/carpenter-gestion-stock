import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { statsService } from '../services/statsService';
import { financeService } from '../services/financeService';
import { formatTND } from '../utils/formatCurrency';
import { 
  ChartBarIcon, 
  ExclamationTriangleIcon, 
  UserGroupIcon, 
  UsersIcon,
  CubeIcon,
  DocumentChartBarIcon,
  DocumentTextIcon,
  BanknotesIcon,
  ClockIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // State for real data
  const [dashboardStats, setDashboardStats] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch dashboard statistics
      const stats = await statsService.getDashboardStats();
      setDashboardStats(stats);
      
      // Fetch recent transactions
      const transactionsData = await financeService.getTransactions({ limit: 5 });
      setRecentTransactions(transactionsData.transactions || []);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError(error.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const navigationItems = [
    {
      name: 'Stock',
      icon: CubeIcon,
      path: '/stock',
      color: 'text-bam-orange-600 hover:text-bam-orange-700'
    },
    {
      name: 'Clients',
      icon: UsersIcon,
      path: '/clients',
      color: 'text-bam-navy-600 hover:text-bam-navy-700'
    },
    {
      name: 'Employees',
      icon: UserGroupIcon,
      path: '/employees',
      color: 'text-bam-orange-600 hover:text-bam-orange-700'
    },
    {
      name: 'Factures/Devis',
      icon: DocumentTextIcon,
      path: '/finance',
      color: 'text-bam-navy-600 hover:text-bam-navy-700'
    },
    {
      name: 'Bilan Year',
      icon: BanknotesIcon,
      path: '/finance/bilan',
      color: 'text-bam-orange-600 hover:text-bam-orange-700'
    }
  ];

  // Create stats array from real data
  const getStatsCards = () => {
    if (!dashboardStats) return [];
    
    const formatChange = (change) => {
      const num = parseFloat(change) || 0;
      return num >= 0 ? `+${num.toFixed(1)}%` : `${num.toFixed(1)}%`;
    };

    const getChangeColor = (change) => {
      const num = parseFloat(change) || 0;
      return num >= 0 ? 'text-green-600' : 'text-red-600';
    };
    
    return [
      { 
        title: 'Total Stock Items', 
        value: dashboardStats.overview?.totalStock?.toString() || '0', 
        color: 'bg-bam-orange-500',
        textColor: 'text-bam-orange-600',
        icon: CubeIcon,
        change: formatChange(dashboardStats.changes?.stockChange), // REAL DATA
        changeColor: getChangeColor(dashboardStats.changes?.stockChange)
      },
      { 
        title: 'Low Stock Alerts', 
        value: dashboardStats.overview?.lowStockCount?.toString() || '0', 
        color: 'bg-red-500',
        textColor: 'text-red-600',
        icon: ExclamationTriangleIcon,
        change: formatChange(dashboardStats.changes?.lowStockChange), // REAL DATA
        changeColor: getChangeColor(dashboardStats.changes?.lowStockChange)
      },
      { 
        title: 'Total Employees', 
        value: dashboardStats.overview?.totalEmployees?.toString() || '0', 
        color: 'bg-bam-navy-500',
        textColor: 'text-bam-navy-600',
        icon: UserGroupIcon,
        change: formatChange(dashboardStats.changes?.employeeChange), // REAL DATA
        changeColor: getChangeColor(dashboardStats.changes?.employeeChange)
      },
      { 
        title: 'Active Clients', 
        value: dashboardStats.overview?.activeClients?.toString() || '0', 
        color: 'bg-bam-orange-400',
        textColor: 'text-bam-orange-600',
        icon: UsersIcon,
        change: formatChange(dashboardStats.changes?.clientChange), // REAL DATA
        changeColor: getChangeColor(dashboardStats.changes?.clientChange)
      },
    ];
  };

  const formatTransactionDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return '1 day ago';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'income':
        return <CheckIcon className="w-4 h-4 text-green-500" />;
      case 'expense':
        return <XMarkIcon className="w-4 h-4 text-red-500" />;
      default:
        return <ClockIcon className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'income':
        return 'bg-green-50 border-green-200';
      case 'expense':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-bam-light flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bam-orange-500 mb-4"></div>
          <p className="text-bam-navy-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen w-full bg-bam-light flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={fetchDashboardData}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const stats = getStatsCards();

  return (
    <div className="min-h-screen w-full bg-bam-light">
      {/* Header/Navigation - Full Width */}
      <nav className="w-full bg-white shadow-lg border-b border-bam-orange-100">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo Section */}
            <div className="flex items-center space-x-4">
              <div 
                className="flex items-center space-x-3 cursor-pointer"
                onClick={() => navigate('/dashboard')}
              >
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-md border border-gray-100">
                  <img 
                    src="/images/bam-logo.png" 
                    alt="BAM Logo" 
                    className="w-8 h-8 object-contain"
                    onError={(e) => {
                      // Fallback to letter "B" if logo doesn't load
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  {/* Fallback letter "B" */}
                  <div className="w-8 h-8 bg-bam-orange-500 rounded-lg flex items-center justify-center" style={{ display: 'none' }}>
                    <span className="text-white font-bold text-lg">B</span>
                  </div>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-bam-navy-900">BAM</h1>
                  <p className="text-xs text-bam-orange-600 font-medium">Stock Management</p>
                </div>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              {navigationItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${item.color} hover:bg-gray-50`}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span className="font-medium">{item.name}</span>
                  </button>
                );
              })}
            </div>

            {/* User Section */}
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-bam-navy-900">Welcome back!</p>
                <p className="text-xs text-bam-orange-600">{user?.name || user?.email}</p>
              </div>
              <button 
                onClick={logout}
                className="bg-bam-orange-500 text-white px-4 py-2 rounded-lg hover:bg-bam-orange-600 transition-all duration-200 font-medium shadow-md"
              >
                Logout
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden border-t border-gray-200 py-3">
            <div className="flex flex-wrap gap-2">
              {navigationItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center space-x-1 px-2 py-1 rounded text-sm ${item.color} hover:bg-gray-50`}
                  >
                    <IconComponent className="w-4 h-4" />
                    <span>{item.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
      
      {/* Main Content - Full Width */}
      <main className="w-full py-8 px-4 sm:px-6 lg:px-8">
        {/* Welcome Banner - Full Width */}
        <div className="bg-gradient-to-r from-bam-navy-900 to-bam-navy-700 rounded-2xl shadow-xl p-8 mb-8 w-full">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2">
                Welcome to BAM Dashboard
              </h2>
              <p className="text-bam-navy-100 text-lg">
                Manage your carpenter business with professional tools
              </p>
            </div>
            <div className="hidden md:block">
              <div className="w-20 h-20 bg-bam-orange-500 rounded-full flex items-center justify-center">
                <ChartBarIcon className="w-10 h-10 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid - Full Width */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 w-full">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <div key={index} className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-200 border border-gray-100">
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600 mb-1">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold text-bam-dark mb-2">
                        {stat.value}
                      </p>
                      <div className="flex items-center">
                        <span className={`text-sm font-medium ${stat.changeColor}`}>
                          {stat.change}
                        </span>
                        <span className="text-sm text-gray-500 ml-1">vs last month</span>
                      </div>
                    </div>
                    <div className={`w-12 h-12 rounded-lg ${stat.color} flex items-center justify-center`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Financial Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 w-full">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-bam-navy-900">Monthly Income</h3>
              <CheckIcon className="w-6 h-6 text-green-500" />
            </div>
            <p className="text-2xl font-bold text-green-600">
              {formatTND(dashboardStats?.financial?.monthlyIncome || 0)}
            </p>
            <p className="text-sm text-gray-500 mt-1">This month's revenue</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-bam-navy-900">Monthly Expenses</h3>
              <XMarkIcon className="w-6 h-6 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-red-600">
              {formatTND(dashboardStats?.financial?.monthlyExpenses || 0)}
            </p>
            <p className="text-sm text-gray-500 mt-1">This month's costs</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-bam-navy-900">Monthly Profit</h3>
              <ChartBarIcon className="w-6 h-6 text-blue-500" />
            </div>
            <p className={`text-2xl font-bold ${(dashboardStats?.financial?.monthlyProfit || 0) >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatTND(dashboardStats?.financial?.monthlyProfit || 0)}
            </p>
            <p className="text-sm text-gray-500 mt-1">This month's profit</p>
          </div>
        </div>

        {/* Action Cards - Full Width */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 w-full">
          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-xl font-semibold text-bam-navy-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button 
                onClick={() => navigate('/stock')}
                className="w-full bg-bam-orange-500 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-600 transition-colors font-medium flex items-center justify-center space-x-2"
              >
                <CubeIcon className="w-5 h-5" />
                <span>Manage Stock</span>
              </button>
              <button 
                onClick={() => navigate('/finance')}
                className="w-full bg-bam-navy-500 text-white px-6 py-3 rounded-lg hover:bg-bam-navy-600 transition-colors font-medium flex items-center justify-center space-x-2"
              >
                <DocumentChartBarIcon className="w-5 h-5" />
                <span>View Reports</span>
              </button>
              <button 
                onClick={() => navigate('/clients')}
                className="w-full border-2 border-bam-orange-500 text-bam-orange-600 px-6 py-3 rounded-lg hover:bg-bam-orange-50 transition-colors font-medium"
              >
                Add New Client
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-xl font-semibold text-bam-navy-900 mb-4">Recent Transactions</h3>
            <div className="space-y-4">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction, index) => (
                  <div key={index} className={`flex items-center space-x-3 p-3 rounded-lg border ${getTransactionColor(transaction.type)}`}>
                    <div className="flex-shrink-0">
                      {getTransactionIcon(transaction.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-bam-dark truncate">
                        {transaction.description || `${transaction.type} transaction`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {transaction.category} • {formatTransactionDate(transaction.date)}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <p className={`text-sm font-bold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatTND(transaction.amount)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <ClockIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500">No recent transactions</p>
                </div>
              )}
            </div>
            {recentTransactions.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <button 
                  onClick={() => navigate('/finance/transactions')}
                  className="w-full text-center text-bam-orange-600 hover:text-bam-orange-700 font-medium text-sm"
                >
                  View All Transactions →
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

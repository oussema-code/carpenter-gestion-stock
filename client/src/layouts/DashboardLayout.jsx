import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  CubeIcon, 
  UsersIcon, 
  UserGroupIcon, 
  DocumentTextIcon, 
  BanknotesIcon,
  ChartBarIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

const DashboardLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navigationItems = [
    {
      name: 'Dashboard',
      icon: ChartBarIcon,
      path: '/dashboard',
      color: 'text-bam-orange-600 hover:text-bam-orange-700'
    },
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
      name: 'Finance',
      icon: DocumentTextIcon,
      path: '/finance',
      color: 'text-bam-navy-600 hover:text-bam-navy-700'
    },
    {
      name: 'Reports',
      icon: BanknotesIcon,
      path: '/finance/bilan',
      color: 'text-bam-orange-600 hover:text-bam-orange-700'
    },
    {
      name: 'Settings',
      icon: Cog6ToothIcon,
      path: '/settings',
      color: 'text-gray-600 hover:text-gray-700'
    }
  ];

  return (
    <div className="min-h-screen w-full bg-gray-50">
      {/* Header/Navigation */}
      <nav className="w-full bg-white shadow-lg border-b border-bam-orange-100">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo Section */}
            <div className="flex items-center space-x-4">
              <div 
                className="flex items-center space-x-3 cursor-pointer"
                onClick={() => navigate('/dashboard')}
              >
                <div className="w-10 h-10 bg-bam-orange-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">B</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-bam-navy-900">BAM</h1>
                  <p className="text-xs text-bam-orange-600 font-medium">Stock Management</p>
                </div>
              </div>
            </div>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center space-x-6">
              {navigationItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = window.location.pathname === item.path || 
                                window.location.pathname.startsWith(item.path + '/');
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                      isActive 
                        ? 'bg-bam-orange-100 text-bam-orange-700 font-semibold' 
                        : `${item.color} hover:bg-gray-50`
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                    <span className="font-medium">{item.name}</span>
                  </button>
                );
              })}
            </div>

            {/* User Section */}
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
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
                const isActive = window.location.pathname === item.path || 
                                window.location.pathname.startsWith(item.path + '/');
                return (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className={`flex items-center space-x-1 px-2 py-1 rounded text-sm transition-colors ${
                      isActive 
                        ? 'bg-bam-orange-100 text-bam-orange-700 font-semibold' 
                        : `${item.color} hover:bg-gray-50`
                    }`}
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
      
      {/* Main Content */}
      <main className="w-full py-8 px-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;

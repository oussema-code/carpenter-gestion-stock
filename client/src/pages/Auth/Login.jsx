import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const { login, loading } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('Login attempt with:', formData);
    
    try {
      const result = await login(formData.email, formData.password);
      console.log('Login successful:', result);
    } catch (error) {
      console.error('Login failed:', error);
      alert('Login failed: ' + (error.message || 'Unknown error'));
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-bam-orange-50 via-white to-bam-navy-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-bam-orange-200 to-bam-orange-100 rounded-full opacity-20 -translate-y-32 translate-x-32"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-bam-navy-200 to-bam-navy-100 rounded-full opacity-20 translate-y-16 -translate-x-16"></div>
      <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-bam-orange-300 rounded-full opacity-10"></div>
      
      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
          {/* Logo and Brand */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                {/* Replace the letter "B" with actual logo */}
                <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-gray-100">
                  <img 
                    src="/images/bam-logo.png" 
                    alt="BAM Logo" 
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      // Fallback to letter "B" if logo doesn't load
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                  {/* Fallback letter "B" */}
                  <div className="w-16 h-16 bg-gradient-to-r from-bam-orange-500 to-bam-orange-400 rounded-xl flex items-center justify-center" style={{ display: 'none' }}>
                    <span className="text-white font-bold text-2xl">B</span>
                  </div>
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-bam-navy-600 rounded-full flex items-center justify-center">
                  <div className="w-3 h-3 bg-white rounded-sm transform rotate-45"></div>
                </div>
              </div>
            </div>
            
            <h1 className="text-3xl font-bold text-bam-navy-900 mb-2">
              Welcome Back
            </h1>
            <p className="text-bam-navy-600 text-lg font-medium mb-1">
              BAM Stock Management
            </p>
            <p className="text-gray-500 text-sm">
              Professional tools for your carpenter business
            </p>
          </div>

          {/* Login Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 placeholder-gray-400"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 placeholder-gray-400"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-bam-orange-500 focus:ring-bam-orange-400 border-gray-300 rounded"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-bam-navy-700">
                Remember me
              </label>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-bam-orange-500 to-bam-orange-600 text-white py-3 px-4 rounded-xl font-semibold text-lg shadow-lg hover:from-bam-orange-600 hover:to-bam-orange-700 focus:outline-none focus:ring-4 focus:ring-bam-orange-200 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Signing in...
                </div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center">
          <p className="text-xs text-gray-500">
            © 2024 BAM Stock Management. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
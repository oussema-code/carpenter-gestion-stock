import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';

const Login = () => {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    username: '',
    confirmPassword: ''
  });
  const { login, loading } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(`${isLoginMode ? 'Login' : 'Register'} attempt with:`, formData);
    
    try {
      if (isLoginMode) {
        // Login
        const result = await login(formData.email, formData.password);
        console.log('Login successful:', result);
      } else {
        // Register
        if (formData.password !== formData.confirmPassword) {
          alert('Passwords do not match');
          return;
        }

        const registerData = {
          username: formData.username,
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: 'admin' // First user gets admin role
        };

        const result = await authService.register(registerData);
        console.log('Registration successful:', result);
        
        // Auto-login after registration
        await login(formData.email, formData.password);
      }
    } catch (error) {
      console.error(`${isLoginMode ? 'Login' : 'Registration'} failed:`, error);
      alert(`${isLoginMode ? 'Login' : 'Registration'} failed: ` + (error.message || 'Unknown error'));
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
    // Clear form when switching modes
    setFormData({
      email: '',
      password: '',
      name: '',
      username: '',
      confirmPassword: ''
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-bam-orange-50 via-white to-bam-navy-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-bam-orange-200 to-bam-orange-100 rounded-full opacity-20 -translate-y-32 translate-x-32"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-bam-navy-200 to-bam-navy-100 rounded-full opacity-20 translate-y-16 -translate-x-16"></div>
      <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-bam-orange-300 rounded-full opacity-10"></div>
      
      <div className="max-w-md w-full space-y-8 relative z-10">
        {/* Login/Register Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
          {/* Logo and Brand */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-gray-100">
                  <img 
                    src="/images/bam-logo.png" 
                    alt="BAM Logo" 
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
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
              {isLoginMode ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-bam-navy-600 text-lg font-medium mb-1">
              BAM Stock Management
            </p>
            <p className="text-gray-500 text-sm">
              Professional tools for your carpenter business
            </p>
          </div>

          {/* Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* Registration Fields */}
              {!isLoginMode && (
                <>
                  <div>
                    <label htmlFor="name" className="block text-sm font-semibold text-bam-navy-800 mb-2">
                      Full Name
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 placeholder-gray-400"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="username" className="block text-sm font-semibold text-bam-navy-800 mb-2">
                      Username
                    </label>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 placeholder-gray-400"
                      placeholder="Choose a username"
                      value={formData.username}
                      onChange={handleChange}
                    />
                  </div>
                </>
              )}

              {/* Email Field */}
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
              
              {/* Password Field */}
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

              {/* Confirm Password (Registration only) */}
              {!isLoginMode && (
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-semibold text-bam-navy-800 mb-2">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 placeholder-gray-400"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                </div>
              )}
            </div>

            {/* Remember Me (Login only) */}
            {isLoginMode && (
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
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-bam-orange-500 to-bam-orange-600 text-white py-3 px-4 rounded-xl font-semibold text-lg shadow-lg hover:from-bam-orange-600 hover:to-bam-orange-700 focus:outline-none focus:ring-4 focus:ring-bam-orange-200 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  {isLoginMode ? 'Signing in...' : 'Creating account...'}
                </div>
              ) : (
                isLoginMode ? 'Sign In' : 'Create Account'
              )}
            </button>

            {/* Toggle Mode Button */}
            <div className="text-center">
              <button
                type="button"
                onClick={toggleMode}
                className="text-bam-orange-600 hover:text-bam-orange-700 font-medium text-sm transition-colors"
              >
                {isLoginMode 
                  ? "Don't have an account? Create one" 
                  : "Already have an account? Sign in"
                }
              </button>
            </div>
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
import api from './api';

// Statistics service
export const statsService = {
  // Get dashboard statistics
  getDashboardStats: async () => {
    try {
      const response = await api.get('/statistics/dashboard');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch dashboard stats' };
    }
  },

  // Get stock analytics
  getStockAnalytics: async () => {
    try {
      const response = await api.get('/statistics/stock');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch stock analytics' };
    }
  },

  // Get financial analytics
  getFinancialAnalytics: async () => {
    try {
      const response = await api.get('/statistics/financial');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch financial analytics' };
    }
  },

  // Get employee analytics
  getEmployeeAnalytics: async () => {
    try {
      const response = await api.get('/statistics/employees');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch employee analytics' };
    }
  },

  // Get client analytics
  getClientAnalytics: async () => {
    try {
      const response = await api.get('/statistics/clients');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch client analytics' };
    }
  },

  // Get performance metrics
  getPerformanceMetrics: async () => {
    try {
      const response = await api.get('/statistics/performance');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch performance metrics' };
    }
  }
};

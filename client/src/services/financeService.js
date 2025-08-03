import api from './api';

// Finance management service
const financeService = {
  // Get all transactions - UPDATED METHOD
  getTransactions: async (params = {}) => {
    try {
      const response = await api.get('/finance', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch transactions' };
    }
  },

  // ADD THIS METHOD - getAllTransactions (alias for getTransactions)
  getAllTransactions: async (params = {}) => {
    try {
      const response = await api.get('/finance', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch transactions' };
    }
  },

  // Get single transaction
  getTransaction: async (id) => {
    try {
      const response = await api.get(`/finance/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch transaction' };
    }
  },

  // Create new transaction
  createTransaction: async (transactionData) => {
    try {
      const response = await api.post('/finance', transactionData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create transaction' };
    }
  },

  // Update transaction
  updateTransaction: async (id, transactionData) => {
    try {
      const response = await api.put(`/finance/${id}`, transactionData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update transaction' };
    }
  },

  // Delete transaction
  deleteTransaction: async (id) => {
    try {
      const response = await api.delete(`/finance/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete transaction' };
    }
  },

  // Get transactions by type
  getTransactionsByType: async (type) => {
    try {
      const response = await api.get(`/finance/type/${type}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch transactions by type' };
    }
  },

  // Get transactions by category
  getTransactionsByCategory: async (category) => {
    try {
      const response = await api.get(`/finance/category/${category}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch transactions by category' };
    }
  },

  // Get financial summary
  getFinancialSummary: async () => {
    try {
      const response = await api.get('/finance/summary');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch financial summary' };
    }
  },

  // Get monthly report
  getMonthlyReport: async (year) => {
    try {
      const response = await api.get('/finance/reports/monthly', { 
        params: { year } 
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch monthly report' };
    }
  },

  // Get yearly financial report (for BilanYear)
  getYearlyBilan: async (year) => {
    try {
      console.log('Fetching yearly bilan for year:', year); // Debug log
      const response = await api.get('/finance/reports/bilan', {
        params: { year }
      });
      console.log('Bilan API response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error in getYearlyBilan:', error);
      throw error.response?.data || { message: 'Failed to fetch yearly financial bilan' };
    }
  },

  // Export yearly financial report
  exportYearlyReport: async (year) => {
    try {
      console.log('Calling export for year:', year); // Debug log
      
      const response = await api.get('/finance/reports/bilan/export', {
        params: { year },
        responseType: 'blob' // Important for file downloads
      });
      
      console.log('Export response received:', response.headers); // Debug log
      
      // Create blob URL and download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from response headers or use default
      const contentDisposition = response.headers['content-disposition'];
      const filename = contentDisposition 
        ? contentDisposition.split('filename=')[1].replace(/"/g, '')
        : `Financial_Report_${year}.xlsx`;
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { message: 'Report exported successfully' };
    } catch (error) {
      console.error('Export error:', error);
      console.error('Error response:', error.response); // Debug log
      throw error.response?.data || { message: 'Failed to export yearly report' };
    }
  },

  // Add this to financeService.js:
  debugAllTransactions: async () => {
    try {
      const response = await api.get('/finance/debug-all');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to debug transactions' };
    }
  }
};

export default financeService;

import api from './api';

// Stock management service
export const stockService = {
  // Get all stocks
  getAllStocks: async () => {
    try {
      const response = await api.get('/stock');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch stocks' };
    }
  },

  // Get stock by ID
  getStockById: async (id) => {
    try {
      const response = await api.get(`/stock/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch stock' };
    }
  },

  // Create new stock
  createStock: async (stockData) => {
    try {
      const response = await api.post('/stock', stockData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create stock' };
    }
  },

  // Update stock
  updateStock: async (id, stockData) => {
    try {
      const response = await api.put(`/stock/${id}`, stockData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update stock' };
    }
  },

  // Delete stock
  deleteStock: async (id) => {
    try {
      const response = await api.delete(`/stock/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete stock' };
    }
  },

  // Get low stock items
  getLowStockItems: async () => {
    try {
      const response = await api.get('/stock/low-stock');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch low stock items' };
    }
  },

  // Reduce stock quantity
  reduceStock: async (id, data) => {
    try {
      const response = await api.patch(`/stock/${id}/reduce`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to reduce stock' };
    }
  },

  // Get stock by category
  getStockByCategory: async (category) => {
    try {
      const response = await api.get(`/stock/category/${category}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch stock by category' };
    }
  },

  // Get stock by type
  getStockByType: async (type) => {
    try {
      const response = await api.get(`/stock/type/${type}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch stock by type' };
    }
  }
};

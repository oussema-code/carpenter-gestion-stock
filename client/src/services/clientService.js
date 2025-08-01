import api from './api';

// Client management service
export const clientService = {
  // Get all clients
  getAllClients: async (params = {}) => {
    try {
      const response = await api.get('/clients', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch clients' };
    }
  },

  // Get single client
  getClient: async (id) => {
    try {
      const response = await api.get(`/clients/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch client' };
    }
  },

  // Create new client
  createClient: async (clientData) => {
    try {
      const response = await api.post('/clients', clientData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create client' };
    }
  },

  // Update client
  updateClient: async (id, clientData) => {
    try {
      const response = await api.put(`/clients/${id}`, clientData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update client' };
    }
  },

  // Delete client
  deleteClient: async (id) => {
    try {
      const response = await api.delete(`/clients/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete client' };
    }
  },

  // Record payment for client
  recordPayment: async (id, paymentData) => {
    try {
      const response = await api.patch(`/clients/${id}/payment`, paymentData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to record payment' };
    }
  },

  // Get client payment history - NEW METHOD
  getPaymentHistory: async (id) => {
    try {
      const response = await api.get(`/clients/${id}/payments`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch payment history' };
    }
  },

  // Get clients by type
  getClientsByType: async (type) => {
    try {
      const response = await api.get(`/clients/type/${type}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch clients by type' };
    }
  },

  // Update client status
  updateClientStatus: async (id, status) => {
    try {
      const response = await api.patch(`/clients/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update client status' };
    }
  }
};

import api from './api';

export const factureService = {
  // Get all factures
  getAllFactures: async (params = {}) => {
    try {
      const response = await api.get('/factures', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch factures' };
    }
  },

  // Get single facture
  getFacture: async (id) => {
    try {
      const response = await api.get(`/factures/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch facture' };
    }
  },

  // Create new facture
  createFacture: async (factureData) => {
    try {
      const response = await api.post('/factures', factureData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create facture' };
    }
  },

  // Update facture
  updateFacture: async (id, factureData) => {
    try {
      const response = await api.put(`/factures/${id}`, factureData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update facture' };
    }
  },

  // Delete facture
  deleteFacture: async (id) => {
    try {
      const response = await api.delete(`/factures/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete facture' };
    }
  },

  // Update facture status
  updateFactureStatus: async (id, status) => {
    try {
      const response = await api.patch(`/factures/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update facture status' };
    }
  },

  // Export facture to Excel
  exportFactureToExcel: async (id) => {
    try {
      const response = await api.get(`/factures/${id}/export`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      const contentDisposition = response.headers['content-disposition'];
      const filename = contentDisposition 
        ? contentDisposition.split('filename=')[1].replace(/"/g, '')
        : `Facture_${id}.xlsx`;
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { message: 'Facture exported successfully' };
    } catch (error) {
      throw error.response?.data || { message: 'Failed to export facture' };
    }
  }
};
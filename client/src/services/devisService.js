import api from './api';

export const devisService = {
  // Get all devis
  getAllDevis: async (params = {}) => {
    try {
      const response = await api.get('/devis', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch devis' };
    }
  },

  // Get single devis
  getDevis: async (id) => {
    try {
      const response = await api.get(`/devis/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch devis' };
    }
  },

  // Create new devis
  createDevis: async (devisData) => {
    try {
      const response = await api.post('/devis', devisData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create devis' };
    }
  },

  // Update devis
  updateDevis: async (id, devisData) => {
    try {
      const response = await api.put(`/devis/${id}`, devisData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update devis' };
    }
  },

  // Delete devis
  deleteDevis: async (id) => {
    try {
      const response = await api.delete(`/devis/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete devis' };
    }
  },

  // Update devis status
  updateDevisStatus: async (id, status) => {
    try {
      const response = await api.patch(`/devis/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update devis status' };
    }
  },

  // Export devis to Excel
  exportDevisToExcel: async (id) => {
    try {
      const response = await api.get(`/devis/${id}/export`, {
        responseType: 'blob' // Important for file download
      });
      
      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Get filename from response headers or use default
      const contentDisposition = response.headers['content-disposition'];
      const filename = contentDisposition 
        ? contentDisposition.split('filename=')[1].replace(/"/g, '')
        : `Devis_${id}.xlsx`;
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      return { message: 'Devis exported successfully' };
    } catch (error) {
      throw error.response?.data || { message: 'Failed to export devis' };
    }
  }
};
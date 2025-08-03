import api from './api';

// Employee management service
export const employeeService = {
  // Get all employees
  getAllEmployees: async (params = {}) => {
    try {
      const response = await api.get('/employees', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch employees' };
    }
  },

  // Get single employee
  getEmployee: async (id) => {
    try {
      const response = await api.get(`/employees/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch employee' };
    }
  },

  // Create new employee
  createEmployee: async (employeeData) => {
    try {
      const response = await api.post('/employees', employeeData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create employee' };
    }
  },

  // Update employee
  updateEmployee: async (id, employeeData) => {
    try {
      const response = await api.put(`/employees/${id}`, employeeData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update employee' };
    }
  },

  // Delete employee
  deleteEmployee: async (id) => {
    try {
      const response = await api.delete(`/employees/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete employee' };
    }
  },

  // Give bonus to employee
  giveBonus: async (id, bonusData) => {
    try {
      const response = await api.patch(`/employees/${id}/bonus`, bonusData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to give bonus' };
    }
  },

  // Get employee bonus history
  getBonusHistory: async (id) => {
    try {
      const response = await api.get(`/employees/${id}/bonuses`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch bonus history' };
    }
  },

  // Update employee status
  updateEmployeeStatus: async (id, status) => {
    try {
      const response = await api.patch(`/employees/${id}/status`, { status });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update employee status' };
    }
  },

  // Trigger salary processing
  triggerSalaryProcessing: async () => {
    try {
      const response = await api.post('/employees/trigger-salary-processing');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to trigger salary processing' };
    }
  },

  // Give advance to employee
  giveAdvance: async (id, advanceData) => {
    try {
      const response = await api.patch(`/employees/${id}/advance`, advanceData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to give advance' };
    }
  },

  // Get employee advance history
  getAdvanceHistory: async (id) => {
    try {
      const response = await api.get(`/employees/${id}/advances`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to fetch advance history' };
    }
  }
};

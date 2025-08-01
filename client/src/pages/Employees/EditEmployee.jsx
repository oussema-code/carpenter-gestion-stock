import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { employeeService } from '../../services/employeeService';

const EditEmployee = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    monthlySalary: '',
    notes: '',
    status: 'active' // Add status to form data
  });
  const [originalEmployee, setOriginalEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  useEffect(() => {
    fetchEmployee();
  }, [id]);

  const fetchEmployee = async () => {
    try {
      let employee;
      if (location.state?.employee) {
        employee = location.state.employee;
      } else {
        employee = await employeeService.getEmployee(id);
      }

      setOriginalEmployee(employee);

      const transformedData = {
        firstName: employee.personalInfo?.firstName || '',
        lastName: employee.personalInfo?.lastName || '',
        phone: employee.contactInfo?.phone || '',
        monthlySalary: employee.jobInfo?.monthlySalary?.toString() || '',
        notes: employee.notes || '',
        status: employee.status || 'active' // Include status
      };

      setFormData(transformedData);
    } catch (error) {
      console.error('Error fetching employee:', error);
      alert('Error loading employee data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const employeeData = {
        ...originalEmployee,
        personalInfo: {
          ...originalEmployee.personalInfo,
          firstName: formData.firstName,
          lastName: formData.lastName
        },
        contactInfo: {
          ...originalEmployee.contactInfo,
          phone: formData.phone
        },
        jobInfo: {
          ...originalEmployee.jobInfo,
          monthlySalary: parseFloat(formData.monthlySalary),
          hireDate: originalEmployee.jobInfo?.hireDate || new Date()
        },
        notes: formData.notes || '',
        status: formData.status, // Include status in update
        employeeId: originalEmployee.employeeId,
        bonuses: originalEmployee.bonuses,
        createdBy: originalEmployee.createdBy
      };

      await employeeService.updateEmployee(id, employeeData);
      alert('Employee updated successfully!');
      navigate('/employees');
    } catch (error) {
      console.error('Error updating employee:', error);
      alert('Error updating employee: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async () => {
    const newStatus = formData.status === 'active' ? 'inactive' : 'active';
    const action = newStatus === 'active' ? 'activate' : 'deactivate';
    
    if (window.confirm(`Are you sure you want to ${action} this employee?\n\n${newStatus === 'inactive' ? 'Note: Inactive employees will not appear in salary calculations for financial reports.' : 'Note: Active employees will be included in salary calculations for financial reports.'}`)) {
      setStatusUpdating(true);
      try {
        await employeeService.updateEmployeeStatus(id, newStatus);
        setFormData({
          ...formData,
          status: newStatus
        });
        
        // Update original employee data to reflect the status change
        setOriginalEmployee({
          ...originalEmployee,
          status: newStatus
        });
        
        alert(`Employee ${action}d successfully!`);
      } catch (error) {
        console.error('Error updating employee status:', error);
        alert('Error updating employee status: ' + (error.message || 'Unknown error'));
      } finally {
        setStatusUpdating(false);
      }
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/employees');
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'active':
        return {
          label: 'Active',
          color: 'bg-green-100 text-green-800 border-green-200',
          buttonColor: 'bg-yellow-500 hover:bg-yellow-600',
          buttonText: 'Deactivate Employee',
          description: 'Employee is currently active and included in salary calculations'
        };
      case 'inactive':
        return {
          label: 'Inactive',
          color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          buttonColor: 'bg-green-500 hover:bg-green-600',
          buttonText: 'Activate Employee',
          description: 'Employee is inactive and excluded from salary calculations'
        };
      case 'terminated':
        return {
          label: 'Terminated',
          color: 'bg-red-100 text-red-800 border-red-200',
          buttonColor: 'bg-green-500 hover:bg-green-600',
          buttonText: 'Reactivate Employee',
          description: 'Employee is terminated and excluded from all calculations'
        };
      default:
        return {
          label: 'Unknown',
          color: 'bg-gray-100 text-gray-800 border-gray-200',
          buttonColor: 'bg-blue-500 hover:bg-blue-600',
          buttonText: 'Update Status',
          description: 'Employee status is unknown'
        };
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bam-orange-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  const statusInfo = getStatusInfo(formData.status);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Edit Employee</h1>
            <p className="text-gray-600 mt-1">Update employee information</p>
          </div>
          <button
            onClick={handleCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors font-medium"
          >
            Back to Employees
          </button>
        </div>

        {/* Employee Status Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <h3 className="text-lg font-semibold text-bam-navy-900">Employee Status</h3>
                <p className="text-sm text-gray-600 mt-1">{statusInfo.description}</p>
              </div>
              <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full border ${statusInfo.color}`}>
                {statusInfo.label}
              </span>
            </div>
            
            {formData.status !== 'terminated' && (
              <button
                onClick={handleStatusToggle}
                disabled={statusUpdating}
                className={`${statusInfo.buttonColor} text-white px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50`}
              >
                {statusUpdating ? 'Updating...' : statusInfo.buttonText}
              </button>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* First Name */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  First Name *
                </label>
                <input
                  type="text"
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>

              {/* Last Name */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Last Name *
                </label>
                <input
                  type="text"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>

              {/* Monthly Salary */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Monthly Salary (TND) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="monthlySalary"
                  required
                  min="0"
                  value={formData.monthlySalary}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>
            </div>

            {/* Notes (Full Width) */}
            <div>
              <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                Notes
                <span className="text-gray-500 font-normal ml-1">(Optional)</span>
              </label>
              <textarea
                name="notes"
                rows={4}
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter any additional notes about the employee..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 resize-none"
              />
            </div>

            {/* Preview Section */}
            {formData.firstName && formData.lastName && (
              <div className="bg-bam-navy-50 rounded-xl p-4 border border-bam-navy-200">
                <h4 className="text-sm font-semibold text-bam-navy-800 mb-2">Preview:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-bam-navy-700">
                  <div>
                    <strong>Employee Name:</strong> {formData.firstName} {formData.lastName}
                  </div>
                  <div>
                    <strong>Phone:</strong> {formData.phone || 'Not specified'}
                  </div>
                  <div>
                    <strong>Monthly Salary:</strong> {formData.monthlySalary ? `${formData.monthlySalary} TND` : '0.00 TND'}
                  </div>
                  <div>
                    <strong>Status:</strong> <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-gradient-to-r from-bam-orange-500 to-bam-orange-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:from-bam-orange-600 hover:to-bam-orange-700 focus:outline-none focus:ring-4 focus:ring-bam-orange-200 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
              >
                {saving ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Updating...</span>
                  </div>
                ) : (
                  'Update Employee'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Information Panel */}
        <div className="bg-bam-orange-50 rounded-xl p-6 border border-bam-orange-200">
          <h3 className="text-lg font-semibold text-bam-orange-800 mb-3">Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-bam-orange-700">
            <div>
              <strong>Monthly Salary:</strong> The fixed monthly salary amount for the employee.
            </div>
            <div>
              <strong>Status Management:</strong> Control whether employee is included in financial calculations.
            </div>
            <div>
              <strong>Active Employees:</strong> Included in monthly payroll and annual financial reports.
            </div>
            <div>
              <strong>Inactive Employees:</strong> Excluded from all salary calculations and financial reports.
            </div>
            <div className="md:col-span-2 mt-2 pt-2 border-t border-bam-orange-300">
              <strong>Note:</strong> Changes will only affect the employee's basic information. Hire date and bonus history remain unchanged. Status changes affect financial report calculations.
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EditEmployee;

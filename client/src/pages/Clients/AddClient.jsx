import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { clientService } from '../../services/clientService';

const AddClient = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    clientType: 'individual', // Default to individual
    city: '',
    phone: '',
    owedAmount: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Generate client ID
  const generateClientId = () => {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substr(2, 5);
    return `CLT${timestamp}${randomStr}`.toUpperCase();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Clean data structure - only what we need
      const clientData = {
        clientId: generateClientId(),
        type: formData.clientType,
        personalInfo: {
          firstName: formData.firstName,
          lastName: formData.lastName
        },
        contactInfo: {
          phone: formData.phone
        },
        address: {
          city: formData.city
        },
        financialInfo: {
          currentBalance: -Math.abs(parseFloat(formData.owedAmount) || 0)
        },
        notes: formData.notes || '',
        status: 'active'
      };

      await clientService.createClient(clientData);
      alert('Client added successfully!');
      navigate('/clients');
    } catch (error) {
      console.error('Error adding client:', error);
      alert('Error adding client: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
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
      navigate('/clients');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Add New Client</h1>
            <p className="text-gray-600 mt-1">Add a new client to your database</p>
          </div>
          <button
            onClick={handleCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors font-medium"
          >
            Back to Clients
          </button>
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

              {/* Client Type */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Client Type *
                </label>
                <select
                  name="clientType"
                  required
                  value={formData.clientType}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                >
                  <option value="individual">Individual</option>
                  <option value="company">Company</option>
                </select>
              </div>

              {/* City */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  City *
                </label>
                <input
                  type="text"
                  name="city"
                  required
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter city"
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

              {/* Owed Amount */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Amount Owed (TND) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="owedAmount"
                  required
                  min="0"
                  value={formData.owedAmount}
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
                placeholder="Enter any additional notes about the client..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 resize-none"
              />
            </div>

            {/* Preview Section */}
            {formData.firstName && formData.lastName && (
              <div className="bg-bam-navy-50 rounded-xl p-4 border border-bam-navy-200">
                <h4 className="text-sm font-semibold text-bam-navy-800 mb-2">Preview:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-bam-navy-700">
                  <div>
                    <strong>Client Name:</strong> {formData.firstName} {formData.lastName}
                  </div>
                  <div>
                    <strong>Type:</strong> {formData.clientType === 'individual' ? 'Individual' : 'Company'}
                  </div>
                  <div>
                    <strong>Location:</strong> {formData.city || 'Not specified'}
                  </div>
                  <div>
                    <strong>Amount Owed:</strong> {formData.owedAmount ? `${formData.owedAmount} TND` : '0.00 TND'}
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
                disabled={loading}
                className="bg-gradient-to-r from-bam-orange-500 to-bam-orange-600 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:from-bam-orange-600 hover:to-bam-orange-700 focus:outline-none focus:ring-4 focus:ring-bam-orange-200 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:transform-none"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Adding...</span>
                  </div>
                ) : (
                  'Add Client'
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
              <strong>Individual:</strong> Personal clients for custom carpentry work.
            </div>
            <div>
              <strong>Company:</strong> Business clients for commercial projects.
            </div>
            <div className="md:col-span-2 mt-2 pt-2 border-t border-bam-orange-300">
              <strong>Note:</strong> The amount owed represents how much money the client currently owes you for completed work or services. A unique Client ID will be automatically generated.
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AddClient;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import financeService from '../../services/financeService';
import { XMarkIcon } from '@heroicons/react/24/outline';

const EditTransaction = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    type: 'expense',
    category: '',
    description: '',
    amount: '',
    date: '',
    paymentMethod: 'cash',
    notes: ''
  });

  useEffect(() => {
    fetchTransaction();
  }, [id]);

  const fetchTransaction = async () => {
    try {
      setLoading(true);
      const data = await financeService.getTransaction(id);
      setTransaction(data);
      
      // Populate form with transaction data
      setFormData({
        type: data.type || 'expense',
        category: data.category || '',
        description: data.description || '',
        amount: data.amount?.toString() || '',
        date: data.date || '',
        paymentMethod: data.paymentMethod || 'cash',
        notes: data.notes || ''
      });
    } catch (error) {
      console.error('Error fetching transaction:', error);
      alert('Error loading transaction: ' + (error.message || 'Unknown error'));
      navigate('/finance/transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Validate required fields
      if (!formData.description.trim()) {
        alert('Please enter a description');
        setSaving(false);
        return;
      }

      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        alert('Please enter a valid amount');
        setSaving(false);
        return;
      }

      if (!formData.date) {
        alert('Please select a date');
        setSaving(false);
        return;
      }

      const updateData = {
        type: formData.type,
        category: formData.category,
        description: formData.description.trim(),
        amount: parseFloat(formData.amount),
        date: formData.date,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes.trim()
      };

      await financeService.updateTransaction(id, updateData);
      alert('Transaction updated successfully!');
      navigate('/finance/transactions');
    } catch (error) {
      console.error('Error updating transaction:', error);
      alert('Error updating transaction: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/finance/transactions');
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

  if (!transaction) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Transaction Not Found</h2>
          <button
            onClick={() => navigate('/finance/transactions')}
            className="bg-bam-orange-600 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-700 transition-colors"
          >
            Back to Transactions
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Edit Transaction</h1>
            <p className="text-gray-600 mt-1">
              Update transaction details for ID: {transaction.transactionId}
            </p>
          </div>
          <button
            onClick={handleCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors font-medium"
          >
            Back to Transactions
          </button>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-bam-navy-900">Transaction Details</h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Transaction Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Transaction Type *
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                required
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category *
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                required
              >
                <option value="">Select Category</option>
                {formData.type === 'income' ? (
                  <>
                    <option value="Sales">Sales</option>
                    <option value="Services">Services</option>
                    <option value="Other Income">Other Income</option>
                  </>
                ) : (
                  <>
                    <option value="Materials">Materials</option>
                    <option value="Labor">Labor</option>
                    <option value="Equipment">Equipment</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Rent">Rent</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Office Supplies">Office Supplies</option>
                    <option value="Transportation">Transportation</option>
                    <option value="Professional Services">Professional Services</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Employee Advances">Employee Advances</option>
                    <option value="Salaries & Benefits">Salaries & Benefits</option>
                    <option value="Employee Bonuses">Employee Bonuses</option>
                    <option value="Other Expenses">Other Expenses</option>
                  </>
                )}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <input
                type="text"
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                placeholder="Enter transaction description"
                required
              />
            </div>

            {/* Amount and Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount (TND) *
                </label>
                <input
                  type="number"
                  name="amount"
                  step="0.001"
                  min="0.001"
                  value={formData.amount}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  placeholder="0.000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  required
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Method
              </label>
              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="cash">Cash</option>
                <option value="virement-bancaire">Virement Bancaire</option>
                <option value="kembyela">Kembyela</option>
                <option value="check">Check</option>
                <option value="credit-card">Credit Card</option>
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                name="notes"
                rows={4}
                value={formData.notes}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500 resize-none"
                placeholder="Additional notes (optional)"
              />
            </div>

            {/* Preview Section */}
            {formData.description && formData.amount && (
              <div className="bg-bam-navy-50 rounded-xl p-4 border border-bam-navy-200">
                <h4 className="text-sm font-semibold text-bam-navy-800 mb-2">Preview:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-bam-navy-700">
                  <div>
                    <strong>Type:</strong> {formData.type === 'income' ? 'Income' : 'Expense'}
                  </div>
                  <div>
                    <strong>Category:</strong> {formData.category || 'Not selected'}
                  </div>
                  <div>
                    <strong>Amount:</strong> {formData.amount ? `${parseFloat(formData.amount).toFixed(3)} TND` : '0.000 TND'}
                  </div>
                  <div>
                    <strong>Date:</strong> {formData.date ? new Date(formData.date).toLocaleDateString('en-GB') : 'Not selected'}
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-bam-orange-600 text-white px-8 py-3 rounded-lg hover:bg-bam-orange-700 transition-colors font-medium disabled:opacity-50"
              >
                {saving ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Updating...</span>
                  </div>
                ) : (
                  'Update Transaction'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EditTransaction;
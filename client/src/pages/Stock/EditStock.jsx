import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { stockService } from '../../services/stockService';

const EditStock = () => {
  const { id } = useParams(); // Get the stock ID from URL
  const navigate = useNavigate();
  const location = useLocation();
  
  const [formData, setFormData] = useState({
    type: '',
    category: '',
    quantity: '',
    unit: '',
    price: '',
    minQuantity: '',
    description: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Wood categories
  const woodCategories = [
    'Normal',
    'Frêne (Ash)',
    'Blinz',
    'Red Wood',
    'Chêne (Oak)',
    'Hêtre (Beech)',
    'Pin (Pine)',
    'Sapin (Fir)',
    'Cedre (Cedar)',
    'Acajou (Mahogany)',
    'Teck (Teak)',
    'Bambou (Bamboo)'
  ];

  // MDF categories
  const mdfCategories = [
    'MDF Standard',
    'MDF Hydrofuge (Water-resistant)',
    'MDF Ignifuge (Fire-resistant)',
    'MDF Haute Densité',
    'MDF Ultra-léger',
    'MDF Mélaminé',
    'MDF Laqué',
    'MDF Brut'
  ];

  useEffect(() => {
    fetchStock();
  }, [id]);

  const fetchStock = async () => {
    try {
      // First try to use the stock data passed via location state
      if (location.state?.stock) {
        const stock = location.state.stock;
        setFormData({
          type: extractTypeFromName(stock.name) || '',
          category: stock.category || '',
          quantity: stock.quantity || '',
          unit: stock.unit || '',
          price: stock.price || '',
          minQuantity: stock.minQuantity || stock.minStock || 0,
          description: stock.description || ''
        });
        setLoading(false);
      } else {
        // If no state data, fetch from API
        const stock = await stockService.getStockById(id);
        setFormData({
          type: extractTypeFromName(stock.name) || '',
          category: stock.category || '',
          quantity: stock.quantity || '',
          unit: stock.unit || '',
          price: stock.price || '',
          minQuantity: stock.minQuantity || stock.minStock || 0,
          description: stock.description || ''
        });
        setLoading(false);
      }
    } catch (error) {
      console.error('Error fetching stock:', error);
      alert('Error loading stock item');
      navigate('/stock');
    }
  };

  // Helper function to extract type from the auto-generated name
  const extractTypeFromName = (name) => {
    if (!name) return '';
    if (name.toLowerCase().startsWith('wood')) return 'wood';
    if (name.toLowerCase().startsWith('mdf')) return 'mdf';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Create the update data
      const updateData = {
        ...formData,
        name: `${formData.type} - ${formData.category}` // Regenerate name
      };
      
      await stockService.updateStock(id, updateData);
      alert('Stock item updated successfully!');
      navigate('/stock');
    } catch (error) {
      console.error('Error updating stock:', error);
      alert('Error updating stock item: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Reset category when type changes
    if (name === 'type') {
      setFormData({
        ...formData,
        [name]: value,
        category: '' // Reset category when type changes
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleCancel = () => {
    if (window.confirm('Are you sure you want to cancel? Any unsaved changes will be lost.')) {
      navigate('/stock');
    }
  };

  // Get available categories based on selected type
  const getAvailableCategories = () => {
    switch (formData.type) {
      case 'wood':
        return woodCategories;
      case 'mdf':
        return mdfCategories;
      default:
        return [];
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Edit Stock Item</h1>
            <p className="text-gray-600 mt-1">Update stock item information</p>
          </div>
          <button
            onClick={handleCancel}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors font-medium"
          >
            Back to Stock
          </button>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Type Selection */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Type *
                </label>
                <select
                  name="type"
                  required
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                >
                  <option value="">Select Type</option>
                  <option value="wood">Wood</option>
                  <option value="mdf">MDF</option>
                </select>
              </div>

              {/* Category Selection */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Category *
                </label>
                <select
                  name="category"
                  required
                  value={formData.category}
                  onChange={handleChange}
                  disabled={!formData.type}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">
                    {formData.type ? 'Select Category' : 'Please select type first'}
                  </option>
                  {getAvailableCategories().map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Quantity *
                </label>
                <input
                  type="number"
                  name="quantity"
                  required
                  min="0"
                  step="0.01"
                  value={formData.quantity}
                  onChange={handleChange}
                  placeholder="Enter quantity"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>

              {/* Unit */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Unit *
                </label>
                <select
                  name="unit"
                  required
                  value={formData.unit}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                >
                  <option value="">Select Unit</option>
                  <option value="pieces">Pieces</option>
                  <option value="sheets">Sheets</option>
                  <option value="boards">Boards</option>
                  <option value="planks">Planks</option>
                  <option value="meters">Meters</option>
                  <option value="m²">Square Meters (m²)</option>
                  <option value="m³">Cubic Meters (m³)</option>
                  <option value="kg">Kilograms</option>
                </select>
              </div>

              {/* Price per Unit */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Price per Unit (TND) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="price"
                  required
                  min="0"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>

              {/* Minimum Quantity (Optional for editing) */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Minimum Stock Level
                  <span className="text-gray-500 font-normal ml-1">(Optional)</span>
                </label>
                <input
                  type="number"
                  name="minQuantity"
                  min="0"
                  step="0.01"
                  value={formData.minQuantity}
                  onChange={handleChange}
                  placeholder="0"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
              </div>
            </div>

            {/* Description (Full Width) */}
            <div>
              <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                Description
                <span className="text-gray-500 font-normal ml-1">(Optional)</span>
              </label>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter product description, specifications, or notes..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900 resize-none"
              />
            </div>

            {/* Preview Section */}
            {formData.type && formData.category && (
              <div className="bg-bam-navy-50 rounded-xl p-4 border border-bam-navy-200">
                <h4 className="text-sm font-semibold text-bam-navy-800 mb-2">Preview:</h4>
                <p className="text-sm text-bam-navy-700">
                  <strong>Item Name:</strong> {formData.type} - {formData.category}
                </p>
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
                  'Update Stock Item'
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
              <strong>Wood Types:</strong> Traditional carpentry wood materials including various species for different applications.
            </div>
            <div>
              <strong>MDF Types:</strong> Medium-density fiberboard in various specifications for modern carpentry needs.
            </div>
            <div className="md:col-span-2 mt-2 pt-2 border-t border-bam-orange-300">
              <strong>Note:</strong> The item name will be automatically updated as "Type - Category" when you save changes.
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EditStock;

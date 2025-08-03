import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { stockService } from '../../services/stockService';

const EditStock = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [formData, setFormData] = useState({
    type: '',
    category: '',
    quantity: '',
    unit: '',
    totalPrice: '',
    minQuantity: '',
    description: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Wood categories
  const woodCategories = [
    'swide',
    'freine',
    'chaine',
    'blinz',
    'hereko'
  ];

  // MDF categories
  const mdfCategories = [
    'brute',
    'stratifier',
    'high glosse',
    'ultra gloss',
    'swide',
    'freine',
    'chaine',
    'blinz',
    'hereko'
  ];

  // Others categories
  const othersCategories = [
    'equipement'
  ];

  // Get unit based on type
  const getUnitByType = (type) => {
    switch (type) {
      case 'wood':
      case 'others':
        return 'pieces';
      case 'mdf':
        return 'planks';
      default:
        return '';
    }
  };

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
          totalPrice: (stock.totalValue || 0).toFixed(2),
          minQuantity: stock.minQuantity || 0,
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
          totalPrice: ((stock.quantity || 0) * (stock.price || 0)).toFixed(2),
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
    if (name.toLowerCase().startsWith('others')) return 'others';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Calculate price per unit from total price
      const quantity = parseFloat(formData.quantity);
      const totalPrice = parseFloat(formData.totalPrice);
      const pricePerUnit = totalPrice / quantity;
      
      // Create the update data
      const updateData = {
        type: formData.type,
        category: formData.category,
        quantity: quantity,
        unit: formData.unit,
        totalValue: totalPrice,
        pricePerUnit: pricePerUnit,
        minQuantity: parseFloat(formData.minQuantity) || 0,
        description: formData.description || '',
        name: `${formData.type} - ${formData.category}`
      };
      
      await stockService.updateStock(id, updateData);
      alert(
        `Stock item updated successfully!\n\n` +
        `Item: ${formData.type} - ${formData.category}\n` +
        `Quantity: ${formData.quantity} ${formData.unit}\n` +
        `Price per unit: ${pricePerUnit.toFixed(3)} TND\n` +
        `Total Value: ${totalPrice.toFixed(2)} TND`
      );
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
    
    // Reset category and set unit when type changes
    if (name === 'type') {
      const unit = getUnitByType(value);
      setFormData({
        ...formData,
        [name]: value,
        category: '', // Reset category when type changes
        unit: unit // Auto-set unit based on type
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
      case 'others':
        return othersCategories;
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
                  <option value="others">Others</option>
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

              {/* Unit (Auto-set based on type) */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Unit *
                </label>
                <input
                  type="text"
                  name="unit"
                  required
                  value={formData.unit}
                  readOnly
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-100 text-bam-navy-900 cursor-not-allowed opacity-75"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Unit is automatically set based on type: Wood/Others = pieces, MDF = planks
                </p>
              </div>

              {/* Total Price */}
              <div>
                <label className="block text-sm font-semibold text-bam-navy-800 mb-2">
                  Total Price (TND) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  name="totalPrice"
                  required
                  min="0"
                  value={formData.totalPrice}
                  onChange={handleChange}
                  placeholder="0.00"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-bam-orange-500 focus:ring-4 focus:ring-bam-orange-100 transition-all duration-200 bg-gray-50 focus:bg-white text-bam-navy-900"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter the total value for all {formData.quantity || 'X'} {formData.unit || 'units'}
                  {formData.quantity && formData.totalPrice && (
                    <span className="block text-bam-orange-600 font-medium mt-1">
                      Price per unit: {(parseFloat(formData.totalPrice) / parseFloat(formData.quantity)).toFixed(3)} TND
                    </span>
                  )}
                </p>
              </div>

              {/* Minimum Stock Level */}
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
                <div className="space-y-1 text-sm text-bam-navy-700">
                  <p><strong>Item Name:</strong> {formData.type} - {formData.category}</p>
                  {formData.quantity && formData.totalPrice && (
                    <>
                      <p><strong>Quantity:</strong> {formData.quantity} {formData.unit}</p>
                      <p><strong>Total Value:</strong> {parseFloat(formData.totalPrice).toFixed(2)} TND</p>
                      <p><strong>Price per unit:</strong> {(parseFloat(formData.totalPrice) / parseFloat(formData.quantity)).toFixed(3)} TND</p>
                    </>
                  )}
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
                  'Update Stock Item'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Information Panel */}
        <div className="bg-bam-orange-50 rounded-xl p-6 border border-bam-orange-200">
          <h3 className="text-lg font-semibold text-bam-orange-800 mb-3">Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-bam-orange-700">
            <div>
              <strong>Wood Types:</strong> Traditional carpentry wood materials (swide, freine, chaine, blinz, hereko).
              <br /><strong>Unit:</strong> pieces
            </div>
            <div>
              <strong>MDF Types:</strong> Medium-density fiberboard in various finishes (brute, stratifier, high glosse, ultra gloss, swide, freine, chaine, blinz, hereko).
              <br /><strong>Unit:</strong> planks
            </div>
            <div>
              <strong>Others:</strong> Equipment and other materials for carpentry work.
              <br /><strong>Unit:</strong> pieces
            </div>
            <div className="md:col-span-3 mt-2 pt-2 border-t border-bam-orange-300">
              <strong>Edit Logic:</strong> Enter the total value, and we'll automatically calculate the price per unit for inventory tracking. Units are automatically assigned based on material type.
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EditStock;

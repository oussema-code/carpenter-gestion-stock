import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { stockService } from '../../services/stockService';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  FunnelIcon,
  ExclamationTriangleIcon,
  PencilIcon,
  TrashIcon,
  CubeIcon,
  MinusIcon
} from '@heroicons/react/24/outline';

const StockList = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all'); // ADD THIS LINE
  const navigate = useNavigate();

  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async () => {
    try {
      const response = await stockService.getAllStocks();
      // Handle both array and object responses
      const stockData = response.stockItems || response || [];
      setStocks(stockData);
    } catch (error) {
      console.error('Error fetching stocks:', error);
      setStocks([]);
    } finally {
      setLoading(false);
    }
  };

  // Update the handleEdit function to properly navigate with the stock ID
  const handleEdit = (stock) => {
    navigate(`/stock/edit/${stock.id}`, { state: { stock } }); // Use stock.id instead of stock._id
  };

  const handleDelete = async (stock) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await stockService.deleteStock(stock.id); // Use stock.id instead of stock._id
        fetchStocks();
        alert('Stock item deleted successfully!');
      } catch (error) {
        console.error('Error deleting stock:', error);
        alert('Error deleting stock item');
      }
    }
  };

  const getStockStatus = (stock) => {
    if (stock.quantity <= 0) return { status: 'Out of Stock', color: 'bg-red-100 text-red-800' };
    if (stock.quantity <= stock.minStock) return { status: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' };
    return { status: 'In Stock', color: 'bg-green-100 text-green-800' };
  };

  const filteredStocks = stocks.filter(stock => {
    const matchesSearch = stock.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         stock.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         stock.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || stock.category === categoryFilter;
    
    // Add type filter logic
    const matchesType = typeFilter === 'all' || stock.type === typeFilter;
    
    const stockStatus = getStockStatus(stock).status;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'low' && stockStatus === 'Low Stock') ||
                         (statusFilter === 'out' && stockStatus === 'Out of Stock') ||
                         (statusFilter === 'in' && stockStatus === 'In Stock');
    
    return matchesSearch && matchesCategory && matchesType && matchesStatus;
  });

  const categories = [...new Set(stocks.map(stock => stock.category).filter(Boolean))];
  const types = [...new Set(stocks.map(stock => stock.type).filter(Boolean))]; // ADD THIS LINE
  const lowStockCount = stocks.filter(stock => stock.quantity <= stock.minStock).length;
  const outOfStockCount = stocks.filter(stock => stock.quantity <= 0).length;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bam-orange-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  // Add this button component for stock reduction
  const StockActionButton = ({ stock, onReduce }) => {
    const [showModal, setShowModal] = useState(false);
    const [quantity, setQuantity] = useState('');
    const [reason, setReason] = useState('');

    const handleReduce = async () => {
      if (!quantity || parseFloat(quantity) <= 0) {
        alert('Please enter a valid quantity');
        return;
      }

      try {
        await onReduce(stock.id, parseFloat(quantity), reason); // Use stock.id instead of stock._id
        setShowModal(false);
        setQuantity('');
        setReason('');
      } catch (error) {
        console.error('Error reducing stock:', error);
        alert('Error reducing stock: ' + error.message);
      }
    };

    return (
      <>
        <button
          onClick={() => setShowModal(true)}
          className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-blue-50 transition-colors"
          title="Use Stock"
          disabled={stock.quantity <= 0}
        >
          <MinusIcon className="w-4 h-4" />
        </button>

        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-96">
              <h3 className="text-lg font-semibold mb-4">Reduce Stock: {stock.name}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Available: {stock.quantity} {stock.unit}
                  </label>
                  <input
                    type="number"
                    placeholder="Quantity to use"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    max={stock.quantity}
                    min="0.01"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    placeholder="Reason for usage (optional)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReduce}
                    className="px-4 py-2 bg-bam-orange-500 text-white rounded-lg hover:bg-bam-orange-600"
                  >
                    Use Stock
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  };

  // Add this function to your StockList component
  const handleReduceStock = async (stockId, quantity, reason) => {
    try {
      const stock = stocks.find(s => s.id === stockId); // Use id instead of _id
      const usageCost = quantity * (stock?.price || 0);
      
      await stockService.reduceStock(stockId, { quantity, reason });
      fetchStocks(); // Refresh the list
      
      // Show confirmation with transaction info
      alert(
        `Stock reduced successfully!\n\n` +
        `Item: ${stock?.name}\n` +
        `Used: ${quantity} ${stock?.unit}\n` +
        `Usage Cost: ${usageCost.toFixed(2)} TND\n\n` +
        `✅ Usage expense recorded in transactions`
      );
    } catch (error) {
      throw error;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Stock Management</h1>
            <p className="text-gray-600 mt-1">Manage your inventory and track stock levels</p>
          </div>
          <button 
            onClick={() => navigate('/stock/add')}
            className="bg-bam-orange-500 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-600 transition-colors font-medium flex items-center space-x-2 shadow-md"
          >
            <PlusIcon className="w-5 h-5" />
            <span>Add New Item</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Items</p>
                <p className="text-2xl font-bold text-bam-navy-900">{stocks.length}</p>
              </div>
              <div className="w-12 h-12 bg-bam-orange-100 rounded-lg flex items-center justify-center">
                <CubeIcon className="w-6 h-6 text-bam-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Low Stock Alerts</p>
                <p className="text-2xl font-bold text-yellow-600">{lowStockCount}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Out of Stock</p>
                <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Categories</p>
                <p className="text-2xl font-bold text-bam-navy-600">{categories.length}</p>
              </div>
              <div className="w-12 h-12 bg-bam-navy-100 rounded-lg flex items-center justify-center">
                <FunnelIcon className="w-6 h-6 text-bam-navy-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name, category, or description..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                />
              </div>
            </div>

            {/* Type Filter - ADD THIS SECTION */}
            <div className="w-full lg:w-48">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Types</option>
                {types.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Category Filter */}
            <div className="w-full lg:w-48">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="w-full lg:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Status</option>
                <option value="in">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stock Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Item
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Value
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredStocks.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <CubeIcon className="w-12 h-12 text-gray-400 mb-4" />
                        <p className="text-gray-500 text-lg font-medium">No stock items found</p>
                        <p className="text-gray-400 mt-1">Try adjusting your search or filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredStocks.map((stock) => {
                    const status = getStockStatus(stock);
                    
                    return (
                      <tr key={stock.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              stock.type === 'wood' ? 'bg-amber-100' : 'bg-blue-100'
                            }`}>
                              {stock.type === 'wood' ? (
                                <CubeIcon className="w-5 h-5 text-amber-600" />
                              ) : (
                                <CubeIcon className="w-5 h-5 text-blue-600" />
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{stock.name}</div>
                              <div className="text-sm text-gray-500">ID: {stock.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            stock.type === 'wood' 
                              ? 'bg-amber-100 text-amber-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {stock.type === 'wood' ? 'Wood' : 'MDF'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                            {stock.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            <div className="font-semibold">
                              {stock.quantity} {stock.unit}
                            </div>
                            <div className="text-xs text-gray-500">
                              Min: {stock.minQuantity || 0} {stock.unit}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="font-semibold text-bam-navy-900">
                            {(stock.totalValue || 0).toFixed(2)} TND
                            <div className="text-xs text-gray-500">
                              Total Value
                            </div>
                          </div>
                          {stock.pricePerUnit && (
                            <div className="text-xs text-gray-500">
                              Per unit: {stock.pricePerUnit.toFixed(3)} TND
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${status.color}`}>
                            {status.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <StockActionButton stock={stock} onReduce={handleReduceStock} />
                            <button
                              onClick={() => handleEdit(stock)}
                              className="text-bam-orange-600 hover:text-bam-orange-900 p-1 rounded-full hover:bg-bam-orange-50 transition-colors"
                              title="Edit"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(stock)}
                              className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-50 transition-colors"
                              title="Delete"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Results Summary */}
        {filteredStocks.length > 0 && (
          <div className="text-sm text-gray-500 text-center">
            Showing {filteredStocks.length} of {stocks.length} items
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StockList;

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { stockService } from '../../services/stockService';

const StockDetails = ({ stockId }) => {
  const [stock, setStock] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStock();
  }, [stockId]);

  const fetchStock = async () => {
    try {
      const data = await stockService.getStockById(stockId);
      setStock(data);
    } catch (error) {
      console.error('Error fetching stock:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">Loading...</div>
        </div>
      </DashboardLayout>
    );
  }

  if (!stock) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900">Stock item not found</h2>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">{stock.name}</h1>
          <div className="space-x-3">
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              Edit
            </button>
            <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">
              Delete
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Product Information</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Category</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.category}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Current Quantity</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.quantity} {stock.unit}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Price per Unit</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.price} TND</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Minimum Stock Level</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.minStock} {stock.unit}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Supplier</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.supplier || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    stock.quantity <= stock.minStock 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {stock.quantity <= stock.minStock ? 'Low Stock' : 'In Stock'}
                  </span>
                </dd>
              </div>
            </dl>
            
            {stock.description && (
              <div className="mt-6">
                <dt className="text-sm font-medium text-gray-500">Description</dt>
                <dd className="mt-1 text-sm text-gray-900">{stock.description}</dd>
              </div>
            )}
          </div>

          {/* Stock Actions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                Add Stock
              </button>
              <button className="w-full bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700">
                Remove Stock
              </button>
              <button className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                View History
              </button>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b">
              <div>
                <span className="font-medium">Stock Added</span>
                <span className="text-sm text-gray-500 ml-2">+50 units</span>
              </div>
              <span className="text-sm text-gray-500">2 days ago</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b">
              <div>
                <span className="font-medium">Stock Used</span>
                <span className="text-sm text-gray-500 ml-2">-25 units</span>
              </div>
              <span className="text-sm text-gray-500">5 days ago</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StockDetails;

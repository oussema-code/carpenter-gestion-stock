import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { statsService } from '../../services/statsService';
import { formatCurrency } from '../../utils/formatCurrency';

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('month');

  useEffect(() => {
    fetchStats();
  }, [timeRange]);

  const fetchStats = async () => {
    try {
      const data = await statsService.getStatistics(timeRange);
      setStats(data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Statistics & Analytics</h1>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
        </div>

        {stats && (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-sm font-medium text-gray-500">Revenue</h3>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(stats.revenue)}</p>
                <p className="text-sm text-gray-500">
                  {stats.revenueChange > 0 ? '+' : ''}{stats.revenueChange}% from last {timeRange}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-sm font-medium text-gray-500">Orders</h3>
                <p className="text-2xl font-bold text-blue-600">{stats.orders}</p>
                <p className="text-sm text-gray-500">
                  {stats.ordersChange > 0 ? '+' : ''}{stats.ordersChange}% from last {timeRange}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-sm font-medium text-gray-500">New Clients</h3>
                <p className="text-2xl font-bold text-purple-600">{stats.newClients}</p>
                <p className="text-sm text-gray-500">
                  {stats.clientsChange > 0 ? '+' : ''}{stats.clientsChange}% from last {timeRange}
                </p>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-sm font-medium text-gray-500">Profit Margin</h3>
                <p className="text-2xl font-bold text-orange-600">{stats.profitMargin}%</p>
                <p className="text-sm text-gray-500">
                  {stats.marginChange > 0 ? '+' : ''}{stats.marginChange}% from last {timeRange}
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Chart */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Revenue Trend</h2>
                <div className="h-64 bg-gray-100 rounded flex items-center justify-center">
                  <p className="text-gray-500">Chart would be rendered here with a library like Chart.js or Recharts</p>
                </div>
              </div>

              {/* Top Products */}
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Top Selling Products</h2>
                <div className="space-y-3">
                  {stats.topProducts.map((product, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-gray-500">{product.category}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{product.quantity} sold</p>
                        <p className="text-sm text-gray-500">{formatCurrency(product.revenue)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Stock Analysis */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Stock Analysis</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-600">{stats.totalStockItems}</p>
                  <p className="text-gray-500">Total Items</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-600">{stats.lowStockItems}</p>
                  <p className="text-gray-500">Low Stock Alerts</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-600">{formatCurrency(stats.stockValue)}</p>
                  <p className="text-gray-500">Total Stock Value</p>
                </div>
              </div>
            </div>

            {/* Employee Performance */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Employee Performance</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Employee</th>
                      <th className="text-right py-2">Sales</th>
                      <th className="text-right py-2">Revenue</th>
                      <th className="text-right py-2">Performance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.employeePerformance.map((employee, index) => (
                      <tr key={index} className="border-b">
                        <td className="py-2">{employee.name}</td>
                        <td className="text-right py-2">{employee.sales}</td>
                        <td className="text-right py-2">{formatCurrency(employee.revenue)}</td>
                        <td className="text-right py-2">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            employee.performance >= 90 
                              ? 'bg-green-100 text-green-800'
                              : employee.performance >= 70
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {employee.performance}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Financial Summary</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-medium mb-3">Income Sources</h3>
                  <div className="space-y-2">
                    {stats.incomeBreakdown.map((source, index) => (
                      <div key={index} className="flex justify-between">
                        <span>{source.name}</span>
                        <span className="font-medium">{formatCurrency(source.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-medium mb-3">Expense Categories</h3>
                  <div className="space-y-2">
                    {stats.expenseBreakdown.map((expense, index) => (
                      <div key={index} className="flex justify-between">
                        <span>{expense.name}</span>
                        <span className="font-medium text-red-600">{formatCurrency(expense.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Statistics;

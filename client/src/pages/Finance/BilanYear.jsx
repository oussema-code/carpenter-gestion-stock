import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import  financeService  from '../../services/financeService';
import { formatTND } from '../../utils/formatCurrency';
import { 
  CalendarIcon,
  ArrowTrendingUpIcon, // Changed from TrendingUpIcon
  ArrowTrendingDownIcon, // This one was correct
  ChartBarIcon,
  DocumentChartBarIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';

const BilanYear = () => {
  const [bilanData, setBilanData] = useState(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchBilanData();
  }, [selectedYear]);

  const fetchBilanData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching bilan data for year:', selectedYear); // Debug log
      
      const data = await financeService.getYearlyBilan(selectedYear);
      console.log('Received bilan data:', data); // Debug log
      
      setBilanData(data);
    } catch (error) {
      console.error('Error fetching bilan data:', error);
      setError(error.message || 'Failed to fetch financial report');
    } finally {
      setLoading(false);
    }
  };
  

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 10 }, (_, i) => currentYear - i);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const exportToExcel = async () => {
    try {
      await financeService.exportYearlyReport(selectedYear);
      alert('Report exported successfully!');
    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Error exporting report');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bam-orange-500"></div>
          <span className="ml-4 text-lg">Loading financial report...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={fetchBilanData}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900 flex items-center">
              <DocumentChartBarIcon className="w-8 h-8 mr-3 text-bam-orange-500" />
              Annual Financial Report
            </h1>
            <p className="text-gray-600 mt-1">Comprehensive yearly financial overview</p>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="rounded-xl border-gray-300 shadow-sm focus:border-bam-orange-500 focus:ring-bam-orange-500 px-4 py-2"
            >
              {years.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            <button
              onClick={exportToExcel}
              className="bg-green-500 text-white px-4 py-2 rounded-xl hover:bg-green-600 transition-colors flex items-center"
            >
              <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
              Export
            </button>
          </div>
        </div>

        {bilanData ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Total Revenue</h3>
                    <p className="text-2xl font-bold text-green-600">
                      {formatTND(bilanData.summary?.totalIncome || 0)}
                    </p>
                    <div className="flex items-center mt-2">
                      <ArrowTrendingUpIcon className="w-4 h-4 text-green-500 mr-1" /> {/* Updated */}
                      <span className="text-sm text-green-600">Income</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <ArrowTrendingUpIcon className="w-6 h-6 text-green-600" /> {/* Updated */}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Total Expenses</h3>
                    <p className="text-2xl font-bold text-red-600">
                      {formatTND(bilanData.summary?.totalExpenses || 0)}
                    </p>
                    <div className="flex items-center mt-2">
                      <ArrowTrendingDownIcon className="w-4 h-4 text-red-500 mr-1" /> {/* Updated */}
                      <span className="text-sm text-red-600">Expenses</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                    <ArrowTrendingDownIcon className="w-6 h-6 text-red-600" /> {/* Updated */}
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Net Profit</h3>
                    <p className={`text-2xl font-bold ${(bilanData.summary?.netProfit || 0) >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                      {formatTND(bilanData.summary?.netProfit || 0)}
                    </p>
                    <div className="flex items-center mt-2">
                      <ChartBarIcon className="w-4 h-4 text-blue-500 mr-1" />
                      <span className="text-sm text-blue-600">Profit</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <ChartBarIcon className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Profit Margin</h3>
                    <p className="text-2xl font-bold text-purple-600">
                      {bilanData.summary?.profitMargin ? `${bilanData.summary.profitMargin.toFixed(1)}%` : '0.0%'}
                    </p>
                    <div className="flex items-center mt-2">
                      <CalendarIcon className="w-4 h-4 text-purple-500 mr-1" />
                      <span className="text-sm text-purple-600">Margin</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <CalendarIcon className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Breakdown */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-bam-navy-900">Monthly Breakdown</h2>
                <p className="text-gray-600 text-sm mt-1">Detailed monthly financial performance for {selectedYear}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Month</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Revenue</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Expenses</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Profit</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Margin %</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {bilanData.monthlyData && bilanData.monthlyData.length > 0 ? (
                      bilanData.monthlyData.map((monthData, index) => {
                        const profitMargin = monthData.income > 0 ? ((monthData.profit / monthData.income) * 100) : 0;
                        return (
                          <tr key={index} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <CalendarIcon className="w-4 h-4 text-gray-400 mr-2" />
                                <span className="text-sm font-medium text-gray-900">
                                  {monthNames[monthData.month - 1]}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <span className="text-sm font-medium text-green-600">
                                {formatTND(monthData.income || 0)}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <span className="text-sm font-medium text-red-600">
                                {formatTND(monthData.expenses || 0)}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <span className={`text-sm font-medium ${(monthData.profit || 0) >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                {formatTND(monthData.profit || 0)}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right">
                              <span className={`text-sm font-medium ${profitMargin >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                                {profitMargin.toFixed(1)}%
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center">
                            <DocumentChartBarIcon className="w-16 h-16 text-gray-300 mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No financial data found</h3>
                            <p className="text-gray-500">No transactions recorded for {selectedYear}</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Expense Categories */}
            {bilanData.expenseCategories && bilanData.expenseCategories.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h2 className="text-xl font-semibold text-bam-navy-900">Expense Categories</h2>
                  <p className="text-gray-600 text-sm mt-1">Breakdown of expenses by category</p>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {bilanData.expenseCategories.map((category, index) => {
                      const percentage = bilanData.summary?.totalExpenses > 0 
                        ? ((category.amount / bilanData.summary.totalExpenses) * 100) 
                        : 0;
                      return (
                        <div key={index} className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium text-gray-900">{category.name || category._id}</span>
                            <span className="text-sm text-gray-500">{percentage.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-lg font-bold text-red-600">
                              {formatTND(category.amount || category.total)}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                            <div 
                              className="bg-red-500 h-2 rounded-full transition-all duration-300" 
                              style={{ width: `${Math.min(percentage, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Additional Insights */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Best Performing Month */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-bam-navy-900 mb-4">Best Performing Month</h3>
                {bilanData.monthlyData && (() => {
                  const bestMonth = bilanData.monthlyData.reduce((best, current) => 
                    (current.profit || 0) > (best.profit || 0) ? current : best
                  );
                  return (
                    <div className="text-center">
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <ArrowTrendingUpIcon className="w-8 h-8 text-green-600" /> {/* Updated */}
                      </div>
                      <h4 className="text-xl font-bold text-green-600">{monthNames[bestMonth.month - 1]}</h4>
                      <p className="text-2xl font-bold text-bam-navy-900 mt-2">{formatTND(bestMonth.profit || 0)}</p>
                      <p className="text-sm text-gray-600">Profit generated</p>
                    </div>
                  );
                })()}
              </div>

              {/* Worst Performing Month - already correct */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-bam-navy-900 mb-4">Needs Attention</h3>
                {bilanData.monthlyData && (() => {
                  const worstMonth = bilanData.monthlyData.reduce((worst, current) => 
                    (current.profit || 0) < (worst.profit || 0) ? current : worst
                  );
                  return (
                    <div className="text-center">
                      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                        <ArrowTrendingDownIcon className="w-8 h-8 text-red-600" />
                      </div>
                      <h4 className="text-xl font-bold text-red-600">{monthNames[worstMonth.month - 1]}</h4>
                      <p className="text-2xl font-bold text-bam-navy-900 mt-2">{formatTND(worstMonth.profit || 0)}</p>
                      <p className="text-sm text-gray-600">Lowest performance</p>
                    </div>
                  );
                })()}
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center border border-gray-100">
            <DocumentChartBarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Data Available</h3>
            <p className="text-gray-500">Financial data for {selectedYear} is not available yet.</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default BilanYear;

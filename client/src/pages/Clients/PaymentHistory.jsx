import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { clientService } from '../../services/clientService';
import { 
  ClockIcon, 
  ArrowLeftIcon,
  CurrencyDollarIcon,
  UserIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

const PaymentHistory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [client, setClient] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchClientAndHistory();
  }, [id]);

  const fetchClientAndHistory = async () => {
    try {
      setLoading(true);
      
      // Fetch client details
      const clientResponse = await clientService.getClient(id);
      setClient(clientResponse);
      
      // Fetch payment history
      const historyResponse = await clientService.getPaymentHistory(id);
      setPaymentHistory(historyResponse.paymentHistory || []);
      
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error.message || 'Failed to fetch data');
      setPaymentHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const getClientDisplayName = (client) => {
    if (!client) return '';
    if (client.type === 'individual') {
      return `${client.firstName || ''} ${client.lastName || ''}`.trim();
    } else {
      return client.companyName || `${client.firstName} ${client.lastName}` || 'Company';
    }
  };

  const getAmountOwed = (client) => {
    if (!client) return 0;
    const balance = client.currentBalance || 0;
    return balance < 0 ? Math.abs(balance) : 0;
  };

  const formatPaymentMethod = (method) => {
    const methodMap = {
      'virement-bancaire': 'Virement Bancaire',
      'kembyela': 'Kembyela',
      'credit-card': 'Credit Card',
      'check': 'Check',
      'cash': 'Cash'
    };
    return methodMap[method] || method;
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

  if (error) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Data</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate('/clients')}
            className="bg-bam-orange-600 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-700 transition-colors"
          >
            Back to Clients
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const displayName = getClientDisplayName(client);
  const currentBalance = getAmountOwed(client);
  const totalPaid = paymentHistory.reduce((sum, payment) => sum + (payment.amount || 0), 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/clients')}
              className="text-gray-600 hover:text-gray-800 p-2 rounded-full hover:bg-gray-100 transition-colors"
              title="Back to Clients"
            >
              <ArrowLeftIcon className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-bam-navy-900">Payment History</h1>
              <p className="text-gray-600 mt-1">View all payment records for this client</p>
            </div>
          </div>
        </div>

        {/* Client Info Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                client?.type === 'company' ? 'bg-blue-100' : 'bg-bam-orange-100'
              }`}>
                {client?.type === 'company' ? (
                  <BuildingOfficeIcon className="w-8 h-8 text-blue-600" />
                ) : (
                  <UserIcon className="w-8 h-8 text-bam-orange-600" />
                )}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-bam-navy-900">{displayName}</h2>
                <p className="text-gray-600">ID: {client?.clientId}</p>
                <p className="text-sm text-gray-500">
                  {client?.type === 'company' ? 'Company' : 'Individual'} • {client?.city || 'No location'}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-sm text-gray-600">Current Balance</p>
              <p className={`text-2xl font-bold ${
                currentBalance > 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                {currentBalance > 0 ? `${currentBalance.toFixed(2)} TND Owed` : 'Fully Paid'}
              </p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Payments</p>
                <p className="text-2xl font-bold text-bam-navy-900">{paymentHistory.length}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <ClockIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Amount Paid</p>
                <p className="text-2xl font-bold text-green-600">{totalPaid.toFixed(2)} TND</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Last Payment</p>
                <p className="text-lg font-bold text-bam-navy-900">
                  {paymentHistory.length > 0 
                    ? new Date(paymentHistory[0].date).toLocaleDateString('en-GB')
                    : 'No payments'
                  }
                </p>
              </div>
              <div className="w-12 h-12 bg-bam-orange-100 rounded-lg flex items-center justify-center">
                <ClockIcon className="w-6 h-6 text-bam-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Payment History Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h3 className="text-lg font-semibold text-bam-navy-900">Payment Records</h3>
          </div>

          {paymentHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Method
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Notes
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Recorded By
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paymentHistory.map((payment, index) => (
                    <tr key={payment.id || index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(payment.date).toLocaleDateString('en-GB')}
                        <div className="text-xs text-gray-500">
                          {new Date(payment.date).toLocaleTimeString('en-GB', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-lg font-semibold text-green-600">
                          +{payment.amount?.toFixed(2)} TND
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-3 py-1 text-sm font-semibold rounded-full bg-blue-100 text-blue-800">
                          {formatPaymentMethod(payment.method)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 max-w-xs">
                        <div className="truncate" title={payment.notes}>
                          {payment.notes || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        User #{payment.recordedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <ClockIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Payment History</h3>
              <p className="text-gray-500">This client hasn't made any payments yet</p>
            </div>
          )}
        </div>

        {/* Back Button */}
        <div className="flex justify-center">
          <button
            onClick={() => navigate('/clients')}
            className="bg-bam-orange-600 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-700 transition-colors font-medium flex items-center space-x-2"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span>Back to Client List</span>
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PaymentHistory;
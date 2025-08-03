import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { clientService } from '../../services/clientService';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  UsersIcon,
  BuildingOfficeIcon,
  PencilIcon,
  TrashIcon,
  PhoneIcon,
  EnvelopeIcon,
  CurrencyDollarIcon,
  MinusIcon,
  PlusCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const ClientList = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const navigate = useNavigate(); // ✅ This is defined here

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await clientService.getAllClients();
      const clientData = response.clients || response || [];
      setClients(clientData);
    } catch (error) {
      console.error('Error fetching clients:', error);
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  // ✅ All handler functions should be inside the component:
  const handleViewPaymentHistory = (client) => {
    navigate(`/clients/${client.id}/payment-history`);
  };

  const handleEdit = (client) => {
    navigate(`/clients/edit/${client.id}`);
  };

  const handleDelete = async (client) => {
    if (window.confirm(`Are you sure you want to delete ${getClientDisplayName(client)}?`)) {
      try {
        await clientService.deleteClient(client.id);
        fetchClients();
        alert('Client deleted successfully!');
      } catch (error) {
        console.error('Error deleting client:', error);
        alert('Error deleting client');
      }
    }
  };

  const getClientDisplayName = (client) => {
    if (client.type === 'individual') {
      return `${client.firstName || ''} ${client.lastName || ''}`.trim();
    } else {
      return client.companyName || client.firstName + ' ' + client.lastName || 'Company';
    }
  };

  const getClientStatus = (client) => {
    switch (client.status) {
      case 'active':
        return { status: 'Active', color: 'bg-green-100 text-green-800' };
      case 'inactive':
        return { status: 'Inactive', color: 'bg-gray-100 text-gray-800' };
      case 'blacklisted':
        return { status: 'Blacklisted', color: 'bg-red-100 text-red-800' };
      default:
        return { status: 'Unknown', color: 'bg-gray-100 text-gray-800' };
    }
  };

  // Get amount owed (negative balance means they owe money)
  const getAmountOwed = (client) => {
  const balance = client.currentBalance || 0; // Fixed: Use client.currentBalance directly instead of client.financialInfo?.currentBalance
  return balance < 0 ? Math.abs(balance) : 0;
};

  // Get payment status based on amount owed
  const getPaymentStatus = (client) => {
    const amountOwed = getAmountOwed(client);
    if (amountOwed === 0) {
      return { status: 'Paid', color: 'bg-green-100 text-green-800' };
    } else if (amountOwed > 0) {
      return { status: `Owes ${amountOwed.toFixed(2)} TND`, color: 'bg-red-100 text-red-800' }; // Fixed: Changed MAD to TND
    }
    return { status: 'No debt', color: 'bg-gray-100 text-gray-800' };
  };

  const filteredClients = clients.filter(client => {
    const displayName = getClientDisplayName(client).toLowerCase();
    const phone = client.phone?.toLowerCase() || '';
    
    const matchesSearch = displayName.includes(searchTerm.toLowerCase()) ||
                         phone.includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'all' || client.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || client.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const individualClients = clients.filter(c => c.type === 'individual').length;
  const companyClients = clients.filter(c => c.type === 'company').length;
  const activeClients = clients.filter(c => c.status === 'active').length;
  const totalOwed = clients.reduce((sum, client) => sum + getAmountOwed(client), 0);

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
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-bam-navy-900">Client Management</h1>
            <p className="text-gray-600 mt-1">Manage your clients and track payments</p>
          </div>
          <button 
            onClick={() => navigate('/clients/add')}
            className="bg-bam-orange-500 text-white px-6 py-3 rounded-lg hover:bg-bam-orange-600 transition-colors font-medium flex items-center space-x-2 shadow-md"
          >
            <PlusIcon className="w-5 h-5" />
            <span>Add New Client</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Clients</p>
                <p className="text-2xl font-bold text-bam-navy-900">{clients.length}</p>
              </div>
              <div className="w-12 h-12 bg-bam-orange-100 rounded-lg flex items-center justify-center">
                <UsersIcon className="w-6 h-6 text-bam-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Individual Clients</p>
                <p className="text-2xl font-bold text-bam-navy-600">{individualClients}</p>
              </div>
              <div className="w-12 h-12 bg-bam-navy-100 rounded-lg flex items-center justify-center">
                <UsersIcon className="w-6 h-6 text-bam-navy-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Company Clients</p>
                <p className="text-2xl font-bold text-blue-600">{companyClients}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <BuildingOfficeIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Owed</p>
                <p className="text-2xl font-bold text-red-600">{totalOwed.toFixed(2)} TND</p> {/* Changed MAD to TND */}
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <CurrencyDollarIcon className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                />
              </div>
            </div>

            <div className="w-full lg:w-48">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Types</option>
                <option value="individual">Individual</option>
                <option value="company">Company</option>
              </select>
            </div>

            <div className="w-full lg:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blacklisted">Blacklisted</option>
              </select>
            </div>
          </div>
        </div>

        {/* Clients Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount Owed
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
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <UsersIcon className="w-12 h-12 text-gray-400 mb-4" />
                        <p className="text-gray-500 text-lg font-medium">No clients found</p>
                        <p className="text-gray-400 mt-1">Try adjusting your search or filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => {
                    const status = getClientStatus(client);
                    const displayName = getClientDisplayName(client);
                    const amountOwed = getAmountOwed(client);
                    const paymentStatus = getPaymentStatus(client);
                    
                    return (
                      <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                              client.type === 'company' ? 'bg-blue-100' : 'bg-bam-orange-100'
                            }`}>
                              {client.type === 'company' ? (
                                <BuildingOfficeIcon className="w-5 h-5 text-blue-600" />
                              ) : (
                                <UsersIcon className="w-5 h-5 text-bam-orange-600" />
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{displayName}</div>
                              <div className="text-sm text-gray-500">
                                ID: {client.clientId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            client.type === 'company' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-bam-orange-100 text-bam-orange-800'
                          }`}>
                            {client.type === 'company' ? 'Company' : 'Individual'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="space-y-1">
                            <div className="flex items-center text-sm text-gray-500">
                              <PhoneIcon className="w-4 h-4 text-gray-400 mr-2" />
                              {client.phone || 'No phone'} {/* Fixed: Use client.phone directly */}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div>
                            {client.city || 'No location'} {/* Fixed: Use client.city directly */}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <span className={`text-sm font-semibold ${
                              amountOwed > 0 ? 'text-red-600' : 'text-green-600'
                            }`}>
                              {amountOwed > 0 ? `${amountOwed.toFixed(2)} TND` : 'Paid'} {/* Changed MAD to TND */}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${status.color}`}>
                            {status.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            {/* Payment button (only if client owes money) */}
                            {amountOwed > 0 && (
                              <PaymentButton client={client} onPayment={fetchClients} />
                            )}
                            
                            {/* Payment History button */}
                            <button
                              onClick={() => handleViewPaymentHistory(client)}
                              className="text-blue-600 hover:text-blue-900 p-1 rounded-full hover:bg-blue-50 transition-colors"
                              title="View Payment History"
                            >
                              <ClockIcon className="w-4 h-4" />
                            </button>
                            
                            {/* Edit button */}
                            <button
                              onClick={() => handleEdit(client)}
                              className="text-bam-orange-600 hover:text-bam-orange-900 p-1 rounded-full hover:bg-bam-orange-50 transition-colors"
                              title="Edit"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                            
                            {/* Delete button */}
                            <button
                              onClick={() => handleDelete(client)}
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
        {filteredClients.length > 0 && (
          <div className="text-sm text-gray-500 text-center">
            Showing {filteredClients.length} of {clients.length} clients
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// Payment Component
const PaymentButton = ({ client, onPayment }) => {
  const [showModal, setShowModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const getAmountOwed = (client) => {
    const balance = client.currentBalance || 0; // Fixed: Use client.currentBalance directly instead of client.financialInfo?.currentBalance
    return balance < 0 ? Math.abs(balance) : 0;
  };

  const handlePayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      alert('Please enter a valid payment amount');
      return;
    }

    const amount = parseFloat(paymentAmount);
    const amountOwed = getAmountOwed(client);

    if (amount > amountOwed) {
      alert(`Payment amount cannot exceed the amount owed (${amountOwed.toFixed(2)} TND)`); // Fixed: Changed MAD to TND
      return;
    }

    setLoading(true);
    try {
      // Use the new recordPayment method
      const result = await clientService.recordPayment(client.id, {
        amount,
        paymentMethod,
        notes
      });

      setShowModal(false);
      setPaymentAmount('');
      setPaymentMethod('cash');
      setNotes('');
      onPayment(); // Refresh the client list
      
      if (result.paymentDetails.fullyPaid) {
        alert(`Payment of ${amount.toFixed(2)} TND recorded successfully!\nClient debt is now fully paid!`);
      } else {
        alert(`Payment of ${amount.toFixed(2)} TND recorded successfully!\nRemaining balance: ${result.paymentDetails.remainingBalance.toFixed(2)} TND`); // Fixed: Use remainingBalance instead of remainingDebt
      }
    } catch (error) {
      console.error('Error processing payment:', error);
      alert('Error processing payment: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const amountOwed = getAmountOwed(client);
  const displayName = client.type === 'individual' 
    ? `${client.firstName || ''} ${client.lastName || ''}`.trim() // Fixed: Use client.firstName/lastName directly
    : client.companyName || `${client.firstName} ${client.lastName}` || 'Company';

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="text-green-600 hover:text-green-900 p-1 rounded-full hover:bg-green-50 transition-colors"
        title="Record Payment"
      >
        <CurrencyDollarIcon className="w-4 h-4" />
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Record Payment</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600">Client: <strong>{displayName}</strong></p>
                <p className="text-sm text-gray-600">
                  Amount Owed: <strong className="text-red-600">{amountOwed.toFixed(2)} TND</strong> {/* Changed MAD to TND */}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Amount (TND) * {/* Changed from MAD to TND */}
                </label>
                <input
                  type="number"
                  placeholder="Enter payment amount"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  max={amountOwed}
                  min="0.01"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                >
                  <option value="cash">Cash</option>
                  <option value="virement-bancaire">Virement Bancaire</option>
                  <option value="kembyela">Kembyela</option>
                  <option value="check">Check</option>
                  <option value="credit-card">Credit Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows="2"
                  placeholder="Add payment notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  onClick={handlePayment}
                  disabled={loading}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  {loading ? 'Processing...' : 'Record Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ClientList;

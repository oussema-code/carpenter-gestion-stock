import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { factureService } from '../../services/factureService';
import { formatTND } from '../../utils/formatCurrency';
import { 
  PlusIcon, 
  DocumentTextIcon,
  
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  CheckIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const Facture = () => {
  const [facturesList, setFacturesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedFacture, setSelectedFacture] = useState(null);

  useEffect(() => {
    fetchFactures();
  }, []);

  const fetchFactures = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('Fetching factures...'); // Debug log
      const response = await factureService.getAllFactures();
      console.log('Factures response:', response); // Debug log
      setFacturesList(response.factures || []);
    } catch (error) {
      console.error('Error fetching factures:', error);
      setError(error.message || 'Failed to fetch factures');
      setFacturesList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedFacture(null);
    setShowForm(true);
  };

  const handleEdit = (facture) => {
    setSelectedFacture(facture);
    setShowForm(true);
  };

  const handleDelete = async (facture) => {
    if (window.confirm('Are you sure you want to delete this facture?')) {
      try {
        await factureService.deleteFacture(facture.id);
        fetchFactures();
        alert('Facture deleted successfully!');
      } catch (error) {
        console.error('Error deleting facture:', error);
        alert('Error deleting facture');
      }
    }
  };

  const handleStatusUpdate = async (factureId, newStatus) => {
    try {
      await factureService.updateFactureStatus(factureId, newStatus);
      fetchFactures();
      alert('Facture status updated successfully!');
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating facture status');
    }
  };

  const handleExport = async (facture) => {
    try {
      await factureService.exportFactureToExcel(facture.id);
      alert('Facture exported successfully!');
    } catch (error) {
      console.error('Error exporting facture:', error);
      alert('Error exporting facture');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-4 h-4" />;
      case 'paid':
        return <CheckIcon className="w-4 h-4" />;
      case 'overdue':
        return <ExclamationTriangleIcon className="w-4 h-4" />;
      case 'cancelled':
        return <XMarkIcon className="w-4 h-4" />;
      default:
        return <ClockIcon className="w-4 h-4" />;
    }
  };

  const totalFactures = facturesList.length;
  const pendingFactures = facturesList.filter(f => f.status === 'pending').length;
  const paidFactures = facturesList.filter(f => f.status === 'paid').length;
  const overdueFactures = facturesList.filter(f => f.status === 'overdue').length;
const totalValue = facturesList.reduce((sum, facture) => sum + (facture.totalTTC || 0), 0);

  // Error state rendering
  if (error) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={fetchFactures}
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-bam-orange-500"></div>
          <span className="ml-4">Loading factures...</span>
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
            <h1 className="text-3xl font-bold text-bam-navy-900">Facture Management</h1>
            <p className="text-gray-600 mt-1">Create and manage invoices for clients</p>
          </div>
          <button 
            onClick={handleCreate}
            className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:from-green-600 hover:to-green-700 focus:outline-none focus:ring-4 focus:ring-green-200 transform hover:scale-105 transition-all duration-200"
          >
            <PlusIcon className="w-5 h-5 inline mr-2" />
            Create New Facture
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Factures</p>
                <p className="text-2xl font-bold text-bam-navy-900">{totalFactures}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <DocumentTextIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingFactures}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <ClockIcon className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Paid</p>
                <p className="text-2xl font-bold text-green-600">{paidFactures}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{overdueFactures}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Value</p>
                <p className="text-2xl font-bold text-blue-600">{formatTND(totalValue)}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <DocumentTextIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Factures Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Facture ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date Created
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Due Date
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total TTC
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {facturesList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center">
                        <DocumentTextIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No factures found</h3>
                        <p className="text-gray-500">Create your first facture to get started</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  facturesList.map((facture) => (
                    <tr key={facture.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-bam-navy-900">
                          {facture.factureId}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {facture.clientInfo?.name || facture.client_name || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {facture.clientInfo?.address || facture.client_address || 'N/A'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {facture.createdAt ? new Date(facture.createdAt).toLocaleDateString('en-GB') :
                         facture.dateCreated ? new Date(facture.dateCreated).toLocaleDateString('en-GB') : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {facture.dueDate ? new Date(facture.dueDate).toLocaleDateString('en-GB') : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatTND(facture.totalTTC || 0)}  {/* Changed from facture.totals?.totalTTC */}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(facture.status)}`}>
                          {getStatusIcon(facture.status)}
                          {facture.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(facture)}
                          className="text-bam-navy-600 hover:text-bam-navy-500 mr-2"
                        >
                          <PencilIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(facture)}
                          className="text-red-600 hover:text-red-500"
                        >
                          <TrashIcon className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleExport(facture)}
                          className="text-green-600 hover:text-green-500 ml-2"
                        >
                          <DocumentArrowDownIcon className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Form Modal */}
        {showForm && (
          <FactureForm 
            facture={selectedFacture}
            onClose={() => setShowForm(false)} 
            onSave={() => {
              setShowForm(false);
              fetchFactures();
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

// Facture Form Component (Same as Devis but for Factures)
const FactureForm = ({ facture, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    factureId: '',
    clientInfo: {
      name: '',
      address: ''
      // REMOVED: phone: '', email: ''
    },
    dueDate: '',
    paymentTerms: 'Net 30 days',
    items: [{ 
      designation: '', 
      quantity: 1, 
      unitPriceHT: 0, 
      tvaRate: 0 
    }],
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (facture) {
      setFormData({
        factureId: facture.factureId || '',
        clientInfo: {
          name: facture.clientInfo?.name || facture.client_name || '',
          address: facture.clientInfo?.address || facture.client_address || ''
          // REMOVED: phone and email
        },
        dueDate: facture.dueDate ? new Date(facture.dueDate).toISOString().split('T')[0] : '',
        paymentTerms: facture.paymentTerms || 'Net 30 days',
        items: facture.items && facture.items.length > 0 ? facture.items : [{ 
          designation: '', 
          quantity: 1, 
          unitPriceHT: 0, 
          tvaRate: 0 
        }],
        notes: facture.notes || ''
      });
    }
  }, [facture]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate facture number
      if (!formData.factureId || !formData.factureId.trim()) {
        alert('Please enter a facture number');
        setLoading(false);
        return;
      }

      // Validate client information
      if (!formData.clientInfo.name || !formData.clientInfo.name.trim()) {
        alert('Please enter client name');
        setLoading(false);
        return;
      }

      if (!formData.clientInfo.address || !formData.clientInfo.address.trim()) {
        alert('Please enter client address');
        setLoading(false);
        return;
      }

      // Transform nested clientInfo to flat structure for backend (SAME AS DEVIS)
      const factureData = {
        factureId: formData.factureId.trim(),
        // Flatten client info to match backend expectations
        client_name: formData.clientInfo.name.trim(),
        client_address: formData.clientInfo.address.trim(),
        // REMOVED: client_phone and client_email
        dueDate: formData.dueDate,
        paymentTerms: formData.paymentTerms || 'Net 30 days',
        items: formData.items.map(item => ({
          designation: item.designation,
          quantity: parseFloat(item.quantity) || 1,
          unitPriceHT: parseFloat(item.unitPriceHT) || 0,
          tvaRate: parseFloat(item.tvaRate) || 0,
          totalHT: (parseFloat(item.quantity) || 1) * (parseFloat(item.unitPriceHT) || 0),
          totalTVA: (parseFloat(item.quantity) || 1) * (parseFloat(item.unitPriceHT) || 0) * (parseFloat(item.tvaRate) || 0) / 100,
          totalTTC: (parseFloat(item.quantity) || 1) * (parseFloat(item.unitPriceHT) || 0) * (1 + (parseFloat(item.tvaRate) || 0) / 100)
        })),
        notes: formData.notes || ''
      };

      // Calculate totals
      const totalHT = factureData.items.reduce((sum, item) => sum + item.totalHT, 0);
      const totalTVA = factureData.items.reduce((sum, item) => sum + item.totalTVA, 0);
      const fodec = totalHT * 0.01; // 1% FODEC
      const netPayableHT = totalHT + fodec;
      const droitTimbre = 1.0; // Fixed droit de timbre
      const finalTotalTTC = netPayableHT + totalTVA + droitTimbre;

      factureData.totalHT = totalHT;
      factureData.totalTVA = totalTVA;
      factureData.totalTTC = finalTotalTTC;
      factureData.droitTimbre = droitTimbre;
      factureData.fodec = fodec;

      console.log('Sending facture data:', factureData); // Debug log

      if (facture) {
        await factureService.updateFacture(facture.id, factureData);
        alert('Facture updated successfully!');
      } else {
        await factureService.createFacture(factureData);
        alert('Facture created successfully!');
      }
      onSave();
    } catch (error) {
      console.error('Error saving facture:', error);
      if (error.response?.data?.message) {
        alert('Error: ' + error.response.data.message);
      } else {
        alert('Error saving facture: ' + (error.message || 'Unknown error'));
      }
    } finally {
      setLoading(false);
    }
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { 
        designation: '', 
        quantity: 1, 
        unitPriceHT: 0, 
        tvaRate: 19 
      }]
    });
  };

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    if (field === 'tvaRate') {
      newItems[index][field] = isNaN(parseFloat(value)) ? 0 : parseFloat(value);
    } else {
      newItems[index][field] = value;
    }
    setFormData({ ...formData, items: newItems });
  };

  // Calculate totals
  const calculateTotals = () => {
    return formData.items.reduce((totals, item) => {
      const totalHT = item.quantity * item.unitPriceHT;
      const totalTVA = totalHT * (item.tvaRate / 100);
      const totalTTC = totalHT + totalTVA;

      return {
        totalHT: totals.totalHT + totalHT,
        totalTVA: totals.totalTVA + totalTVA,
        totalTTC: totals.totalTTC + totalTTC
      };
    }, { totalHT: 0, totalTVA: 0, totalTTC: 0 });
  };

  const totals = calculateTotals();
  const subtotalHT = totals.totalHT;
  const fodec = subtotalHT * 0.01; // 1% FODEC
  const totalHT = subtotalHT + fodec;
  const droitTimbre = 1.0; // Fixed 1 TND
  const finalTotalTTC = totalHT + droitTimbre + totals.totalTVA;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-6xl max-h-screen overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center rounded-t-xl">
          <div>
            <h2 className="text-2xl font-bold text-bam-navy-900">
              {facture ? 'Edit Facture' : 'Create New Facture'}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              {facture ? 'Update facture information' : 'Fill in the details below'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Facture Information Section */}
          <div className="bg-green-50 rounded-xl p-6 border border-green-200">
            <h3 className="text-lg font-semibold text-green-900 mb-4">Facture Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Facture Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.factureId}
                  onChange={(e) => setFormData({ ...formData, factureId: e.target.value.trim() })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500"
                  placeholder="Enter facture number (e.g., FAC-2024-001)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter a unique facture number (letters, numbers, hyphens, and underscores allowed)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due Date *
                </label>
                <input
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Terms
                </label>
                <select
                  value={formData.paymentTerms}
                  onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500"
                >
                  <option value="Net 15 days">Net 15 days</option>
                  <option value="Net 30 days">Net 30 days</option>
                  <option value="Net 45 days">Net 45 days</option>
                  <option value="Net 60 days">Net 60 days</option>
                  <option value="Cash on delivery">Cash on delivery</option>
                  <option value="Payment on receipt">Payment on receipt</option>
                </select>
              </div>
            </div>
          </div>

          {/* Client Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-bam-navy-900 mb-4">Company Information</h3>
              <div className="space-y-3 text-sm">
                <div><strong>Company:</strong> BAM - Société de Menuiserie</div>
                <div><strong>Address:</strong> Tunis, Tunisia</div>
                <div><strong>Phone:</strong> +216 98920969/56100055</div>
                <div><strong>Email:</strong> ste.menuiserie.bam@gmail.com</div>
                <div><strong>T.V.A:</strong> 1734057 FAM 000</div>
                <div><strong>RIB BIAT:</strong> 08046020011000322540</div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-bam-navy-900">Client Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.clientInfo.name}
                  onChange={(e) => setFormData({
                    ...formData,
                    clientInfo: { ...formData.clientInfo, name: e.target.value }
                  })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500"
                  placeholder="Enter client name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client Address *
                </label>
                <input
                  type="text"
                  required
                  value={formData.clientInfo.address}
                  onChange={(e) => setFormData({
                    ...formData,
                    clientInfo: { ...formData.clientInfo, address: e.target.value }
                  })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500"
                  placeholder="Enter client address"
                />
              </div>
            </div>
          </div>

          {/* Items Section */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-bam-navy-900">Items</h3>
              <button
                type="button"
                onClick={addItem}
                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
              >
                Add Item
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border border-gray-300 rounded-lg">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-b">
                      Désignation *
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-b">
                      Qté *
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-b">
                      P.U.H.T *
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-b">
                      TVA %
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase border-b">
                      Total H.T
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase border-b">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {formData.items.map((item, index) => {
                    console.log(`[CLIENT DEBUG] Facture Item ${index} tvaRate before select: type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
                    const totalHT = (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPriceHT) || 0);
                    return (
                      <tr key={index} className="border-b">
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            required
                            value={item.designation}
                            onChange={(e) => updateItem(index, 'designation', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-200 focus:border-green-500"
                            placeholder="Item description"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            required
                            min="0.01"
                            step="0.01"
                            value={item.quantity}
                            onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-200 focus:border-green-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.001"
                            value={item.unitPriceHT}
                            onChange={(e) => updateItem(index, 'unitPriceHT', parseFloat(e.target.value) || 0)}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-200 focus:border-green-500"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            required
                            min="0"
                            step="0.01"
                            value={item.tvaRate}
                            onChange={(e) => updateItem(index, 'tvaRate', parseFloat(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-200 focus:border-green-500"
                          />
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {totalHT.toFixed(3)} TND
                        </td>
                        <td className="px-4 py-3 text-center">
                          {formData.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="text-red-600 hover:text-red-900 p-1 rounded-full hover:bg-red-50 transition-colors"
                              title="Remove item"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
            <h3 className="text-lg font-semibold text-bam-navy-900 mb-4">Summary</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal H.T:</span>
                  <span>{subtotalHT.toFixed(3)} TND</span>
                </div>
                <div className="flex justify-between">
                  <span>FODEC (1%):</span>
                  <span>{fodec.toFixed(3)} TND</span>
                </div>
                <div className="flex justify-between">
                  <span>Net à payer H.T:</span>
                  <span>{totalHT.toFixed(3)} TND</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Droit de timbre:</span>
                  <span>{droitTimbre.toFixed(3)} TND</span>
                </div>
                <div className="flex justify-between">
                  <span>Total TVA:</span>
                  <span>{totals.totalTVA.toFixed(3)} TND</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>TOTAL T.T.C:</span>
                  <span>{finalTotalTTC.toFixed(3)} TND</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes Section */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              rows={4}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-200 focus:border-green-500 resize-none"
              placeholder="Additional notes or conditions..."
            />
          </div>

          {/* Action Buttons */}
          <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 -mx-6 -mb-6">
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{facture ? 'Updating...' : 'Creating...'}</span>
                  </div>
                ) : (
                  facture ? 'Update Facture' : 'Create Facture'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Facture;

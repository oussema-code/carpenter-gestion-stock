import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { devisService } from '../../services/devisService';
import { formatTND } from '../../utils/formatCurrency';
import { 
  PlusIcon, 
  DocumentTextIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  CheckIcon,
  ClockIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';

const Devis = () => {
  const [devisList, setDevisList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedDevis, setSelectedDevis] = useState(null);

  useEffect(() => {
    fetchDevis();
  }, []);

  const fetchDevis = async () => {
    try {
      setLoading(true);
      const response = await devisService.getAllDevis();
      console.log('Raw API response:', response); // Debug log
      
      const devisList = response.devis || [];
      console.log('Processed devis list:', devisList); // Debug log
      
      // Log each devis to see structure
      devisList.forEach((devis, index) => {
        console.log(`Devis ${index}:`, {
          id: devis.id,
          devisId: devis.devisId,
          totalTTC: devis.totalTTC,
          totals: devis.totals,
          clientInfo: devis.clientInfo,
          client_name: devis.client_name
        });
      });
      
      setDevisList(devisList);
    } catch (error) {
      console.error('Error fetching devis:', error);
      setDevisList([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedDevis(null);
    setShowForm(true);
  };

  const handleEdit = (devis) => {
    setSelectedDevis(devis);
    setShowForm(true);
  };

  const handleDelete = async (devis) => {
    if (window.confirm('Are you sure you want to delete this devis?')) {
      try {
        await devisService.deleteDevis(devis.id);
        fetchDevis();
        alert('Devis deleted successfully!');
      } catch (error) {
        console.error('Error deleting devis:', error);
        alert('Error deleting devis');
      }
    }
  };

  const handleStatusUpdate = async (devis, newStatus) => {
    try {
      console.log('Updating status for devis:', devis); // Debug log
      // Fix: Use 'id' instead of '_id' for SQLite
      const devisId = devis.id || devis._id;
      console.log('Using devis ID:', devisId); // Debug log
      
      await devisService.updateDevisStatus(devisId, newStatus);
      fetchDevis();
      alert('Devis status updated successfully!');
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Error updating devis status: ' + (error.message || 'Unknown error'));
    }
  };

  const handleExport = async (devis) => {
    try {
      console.log('Exporting devis:', devis); // Debug log
      // Fix: Use 'id' instead of '_id' for SQLite
      const devisId = devis.id || devis._id;
      console.log('Using devis ID:', devisId); // Debug log
      
      await devisService.exportDevisToExcel(devisId);
      alert('Devis exported successfully!');
    } catch (error) {
      console.error('Error exporting devis:', error);
      alert('Error exporting devis: ' + (error.message || 'Unknown error'));
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-4 h-4" />;
      case 'accepted':
        return <CheckIcon className="w-4 h-4" />;
      case 'rejected':
        return <XMarkIcon className="w-4 h-4" />;
      default:
        return <ClockIcon className="w-4 h-4" />;
    }
  };

  // Calculate stats with better fallback logic
  const totalDevis = devisList.length;
  const pendingDevis = devisList.filter(d => d.status === 'pending').length;
  const acceptedDevis = devisList.filter(d => d.status === 'accepted').length;

  // Fix: Handle both nested and flat structures for total calculation
  const totalValue = devisList.reduce((sum, devis) => {
    // Try multiple possible locations for totalTTC
    const totalTTC = devis.totals?.totalTTC || devis.totalTTC || 0;
    console.log(`Devis ${devis.devisId}: totalTTC = ${totalTTC}`); // Debug log
    return sum + totalTTC;
  }, 0);

  console.log('Total value calculated:', totalValue); // Debug log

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
            <h1 className="text-3xl font-bold text-bam-navy-900">Devis Management</h1>
            <p className="text-gray-600 mt-1">Create and manage quotes for clients</p>
          </div>
          <button 
            onClick={handleCreate}
            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:from-blue-600 hover:to-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200 transform hover:scale-105 transition-all duration-200"
          >
            <PlusIcon className="w-5 h-5 inline mr-2" />
            Create New Devis
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Devis</p>
                <p className="text-2xl font-bold text-bam-navy-900">{totalDevis}</p>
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
                <p className="text-2xl font-bold text-yellow-600">{pendingDevis}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <ClockIcon className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Accepted</p>
                <p className="text-2xl font-bold text-green-600">{acceptedDevis}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckIcon className="w-6 h-6 text-green-600" />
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

        {/* Devis Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Devis ID
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date Created
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Valid Until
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
                {devisList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-16 text-center">
                      <div className="flex flex-col items-center">
                        <DocumentTextIcon className="w-16 h-16 text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">No devis found</h3>
                        <p className="text-gray-500">Create your first devis to get started</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  devisList.map((devis) => (
                    <tr key={devis.id || devis._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-bam-navy-900">
                          {devis.devisId}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {/* Fix: Handle both nested and flat structures */}
                            {devis.clientInfo?.name || devis.client_name || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {devis.clientInfo?.phone || devis.client_phone || 'N/A'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {/* Fix: Handle date formatting */}
                        {devis.dateCreated ? new Date(devis.dateCreated).toLocaleDateString('en-GB') : 
                         devis.createdAt ? new Date(devis.createdAt).toLocaleDateString('en-GB') : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {devis.validUntil ? new Date(devis.validUntil).toLocaleDateString('en-GB') : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-lg font-bold text-bam-navy-900">
                          {/* Fix: Handle both nested and flat structures */}
                          {formatTND(devis.totals?.totalTTC || devis.totalTTC || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(devis.status)}`}>
                          {getStatusIcon(devis.status)}
                          <span className="ml-1 capitalize">{devis.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleExport(devis)}
                            className="text-green-600 hover:text-green-900 p-2 rounded-full hover:bg-green-50 transition-colors"
                            title="Export to Excel"
                          >
                            <DocumentArrowDownIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(devis)}
                            className="text-bam-orange-600 hover:text-bam-orange-900 p-2 rounded-full hover:bg-bam-orange-50 transition-colors"
                            title="Edit"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          {devis.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(devis, 'accepted')}
                                className="text-green-600 hover:text-green-900 p-2 rounded-full hover:bg-green-50 transition-colors"
                                title="Accept"
                              >
                                <CheckIcon className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(devis, 'rejected')}
                                className="text-red-600 hover:text-red-900 p-2 rounded-full hover:bg-red-50 transition-colors"
                                title="Reject"
                              >
                                <XMarkIcon className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleDelete(devis)}
                            className="text-red-600 hover:text-red-900 p-2 rounded-full hover:bg-red-50 transition-colors"
                            title="Delete"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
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
          <DevisForm 
            devis={selectedDevis}
            onClose={() => setShowForm(false)} 
            onSave={() => {
              setShowForm(false);
              fetchDevis();
            }}
          />
        )
        }
      </div>
    </DashboardLayout>
  );
};

// Devis Form Component
const DevisForm = ({ devis, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    devisId: '',
    clientInfo: {
      name: '',
      address: ''
      // REMOVED: phone: '', email: ''  
    },
    validUntil: '',
    items: [{ 
      designation: '', 
      quantity: 1, 
      unitPriceHT: 0, 
      tvaRate: 0 
    }],
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  // Update around line 400-420:
  useEffect(() => {
    if (devis) {
      setFormData({
        devisId: devis.devisId || '',
        clientInfo: {
          // Handle both nested and flat structures from backend
          name: devis.clientInfo?.name || devis.client_name || '',
          address: devis.clientInfo?.address || devis.client_address || ''
          // REMOVED: phone and email fields
        },
        validUntil: devis.validUntil ? new Date(devis.validUntil).toISOString().split('T')[0] : '',
        items: devis.items && devis.items.length > 0 ? devis.items : [{ 
          designation: '', 
          quantity: 1, 
          unitPriceHT: 0, 
          tvaRate: 0 
        }],
        notes: devis.notes || devis.projectDescription || ''
      });
    }
  }, [devis]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate devis number
      if (!formData.devisId || !formData.devisId.trim()) {
        alert('Please enter a devis number');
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

      // Transform nested clientInfo to flat structure for backend
      const devisData = {
        devisId: formData.devisId.trim(),
        // Flatten client info to match backend expectations
        client_name: formData.clientInfo.name.trim(),
        client_address: formData.clientInfo.address.trim(),
        // REMOVED: client_phone and client_email
        validUntil: formData.validUntil,
        projectTitle: formData.clientInfo.name.trim() ,
        projectDescription: formData.notes || '',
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
      const totalHT = devisData.items.reduce((sum, item) => sum + item.totalHT, 0);
      const totalTVA = devisData.items.reduce((sum, item) => sum + item.totalTVA, 0);
      const fodec = totalHT * 0.01; // 1% FODEC
      const netPayableHT = totalHT + fodec;
      const droitTimbre = 1.0; // Fixed droit de timbre
      const finalTotalTTC = netPayableHT + totalTVA + droitTimbre;

      devisData.totalHT = totalHT;
      devisData.totalTVA = totalTVA;
      devisData.totalTTC = finalTotalTTC; // This should be the correct total
      devisData.droitTimbre = droitTimbre;
      devisData.fodec = fodec;

      console.log('Calculated totals:', {
        totalHT,
        totalTVA,
        finalTotalTTC,
        fodec,
        droitTimbre
      }); // Debug log

      if (devis) {
        const devisId = devis.id || devis._id;
        console.log('Updating devis with ID:', devisId); // Debug log
        await devisService.updateDevis(devisId, devisData);
        alert('Devis updated successfully!');
      } else {
        await devisService.createDevis(devisData);
        alert('Devis created successfully!');
      }
      onSave();
    } catch (error) {
      console.error('Error saving devis:', error);
      if (error.response?.data?.message) {
        alert('Error: ' + error.response.data.message);
      } else {
        alert('Error saving devis: ' + (error.message || 'Unknown error'));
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
        subtotalHT: totals.subtotalHT + totalHT,
        totalTVA: totals.totalTVA + totalTVA,
        totalTTC: totals.totalTTC + totalTTC
      };
    }, { subtotalHT: 0, totalTVA: 0, totalTTC: 0 });
  };

  const totals = calculateTotals();
  // Calculate FODEC and Droit de Timbre
  const fodec = totals.subtotalHT * 0.01; // 1% FODEC
  const totalHT = totals.subtotalHT + fodec;
  const droitTimbre = 1.0; // Fixed 1 TND
  const finalTotalTTC = totalHT + droitTimbre + totals.totalTVA;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-6xl max-h-screen overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center rounded-t-xl">
          <div>
            <h2 className="text-2xl font-bold text-bam-navy-900">
              {devis ? 'Edit Devis' : 'Create New Devis'}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              {devis ? 'Update devis information' : 'Fill in the details below'}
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
          {/* Devis Information Section */}
          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-900 mb-4">Devis Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Devis Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.devisId}
                  onChange={(e) => setFormData({ ...formData, devisId: e.target.value.trim() })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                  placeholder="Enter devis number (e.g., DEV-2024-001)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter a unique devis number (letters, numbers, hyphens, and underscores allowed)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valid Until *
                </label>
                <input
                  type="date"
                  required
                  value={formData.validUntil}
                  onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
                  min={new Date().toISOString().split('T')[0]}
                />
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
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
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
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
                className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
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
                    console.log(`[CLIENT DEBUG] Devis Item ${index} tvaRate before select: type=${typeof item.tvaRate}, value=${item.tvaRate}`); // Debug log
                    const totalHT = (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPriceHT) || 0);
                    return (
                      <tr key={index} className="border-b">
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            required
                            value={item.designation}
                            onChange={(e) => updateItem(index, 'designation', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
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
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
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
                            className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-200 focus:border-blue-500"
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
                  <span>{totals.subtotalHT.toFixed(3)} TND</span>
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
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-200 focus:border-blue-500 resize-none"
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
                className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{devis ? 'Updating...' : 'Creating...'}</span>
                  </div>
                ) : (
                  devis ? 'Update Devis' : 'Create Devis'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Devis;

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { employeeService } from '../../services/employeeService';
import { 
  PlusIcon, 
  MagnifyingGlassIcon,
  UserIcon,
  PencilIcon,
  TrashIcon,
  PhoneIcon,
  CurrencyDollarIcon,
  GiftIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

const EmployeeList = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showBonusModal, setShowBonusModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [bonusData, setBonusData] = useState({
    amount: '',
    year: new Date().getFullYear(),
    reason: 'Annual bonus'
  });
  const [bonusLoading, setBonusLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await employeeService.getAllEmployees();
      const employeeData = response.employees || response || [];
      setEmployees(employeeData);
    } catch (error) {
      console.error('Error fetching employees:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (employee) => {
    navigate(`/employees/edit/${employee._id}`, { state: { employee } });
  };

  const handleDelete = async (employee) => {
    if (window.confirm(`Are you sure you want to delete ${getEmployeeDisplayName(employee)}?`)) {
      try {
        await employeeService.deleteEmployee(employee._id);
        fetchEmployees();
        alert('Employee deleted successfully!');
      } catch (error) {
        console.error('Error deleting employee:', error);
        alert('Error deleting employee');
      }
    }
  };

  const handleGiveBonus = (employee) => {
    setSelectedEmployee(employee);
    setBonusData({
      amount: '',
      year: new Date().getFullYear(),
      reason: 'Annual bonus'
    });
    setShowBonusModal(true);
  };

  const submitBonus = async () => {
    if (!bonusData.amount || parseFloat(bonusData.amount) <= 0) {
      alert('Please enter a valid bonus amount');
      return;
    }

    setBonusLoading(true);
    try {
      await employeeService.giveBonus(selectedEmployee._id, bonusData);
      alert('Bonus given successfully!');
      setShowBonusModal(false);
      fetchEmployees();
    } catch (error) {
      console.error('Error giving bonus:', error);
      alert('Error giving bonus: ' + (error.message || 'Unknown error'));
    } finally {
      setBonusLoading(false);
    }
  };

  const getEmployeeDisplayName = (employee) => {
    return `${employee.personalInfo?.firstName || ''} ${employee.personalInfo?.lastName || ''}`.trim();
  };

  const getEmployeeStatus = (employee) => {
    switch (employee.status) {
      case 'active':
        return { status: 'Active', color: 'bg-green-100 text-green-800' };
      case 'inactive':
        return { status: 'Inactive', color: 'bg-yellow-100 text-yellow-800' };
      case 'terminated':
        return { status: 'Terminated', color: 'bg-red-100 text-red-800' };
      default:
        return { status: 'Unknown', color: 'bg-gray-100 text-gray-800' };
    }
  };

  const getTotalBonuses = (employee) => {
    return employee.bonuses?.reduce((sum, bonus) => sum + bonus.amount, 0) || 0;
  };

  const filteredEmployees = employees.filter(employee => {
    const displayName = getEmployeeDisplayName(employee).toLowerCase();
    const phone = employee.contactInfo?.phone?.toLowerCase() || '';
    
    const matchesSearch = displayName.includes(searchTerm.toLowerCase()) ||
                         phone.includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || employee.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  // Calculate stats
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(emp => emp.status === 'active').length;
  const totalSalaries = employees.reduce((sum, emp) => sum + (emp.jobInfo?.monthlySalary || 0), 0);
  const totalBonusesPaid = employees.reduce((sum, emp) => sum + getTotalBonuses(emp), 0);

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
            <h1 className="text-3xl font-bold text-bam-navy-900">Employee Management</h1>
            <p className="text-gray-600 mt-1">Manage your team members</p>
          </div>
          <button
            onClick={() => navigate('/employees/add')}
            className="bg-gradient-to-r from-bam-orange-500 to-bam-orange-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:from-bam-orange-600 hover:to-bam-orange-700 focus:outline-none focus:ring-4 focus:ring-bam-orange-200 transform hover:scale-105 transition-all duration-200"
          >
            <PlusIcon className="w-5 h-5 inline mr-2" />
            Add Employee
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Employees</p>
                <p className="text-2xl font-bold text-bam-navy-900">{totalEmployees}</p>
              </div>
              <div className="w-12 h-12 bg-bam-orange-100 rounded-lg flex items-center justify-center">
                <UserIcon className="w-6 h-6 text-bam-orange-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Employees</p>
                <p className="text-2xl font-bold text-green-600">{activeEmployees}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <UserIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Payroll</p>
                <p className="text-2xl font-bold text-blue-600">{totalSalaries.toFixed(2)} TND</p> {/* Changed MAD to TND */}
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <CurrencyDollarIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Bonuses</p>
                <p className="text-2xl font-bold text-purple-600">{totalBonusesPaid.toFixed(2)} TND</p> {/* Changed MAD to TND */}
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <GiftIcon className="w-6 h-6 text-purple-600" />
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Employees Table */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Monthly Salary
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Bonuses
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hire Date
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
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <UserIcon className="w-12 h-12 text-gray-400 mb-4" />
                        <p className="text-gray-500 text-lg font-medium">No employees found</p>
                        <p className="text-gray-400 mt-1">Try adjusting your search or filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((employee) => {
                    const status = getEmployeeStatus(employee);
                    const displayName = getEmployeeDisplayName(employee);
                    const totalBonuses = getTotalBonuses(employee);
                    
                    return (
                      <tr key={employee._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-bam-orange-100 rounded-full flex items-center justify-center">
                              <UserIcon className="w-5 h-5 text-bam-orange-600" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{displayName}</div>
                              <div className="text-sm text-gray-500">
                                ID: {employee.employeeId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-500">
                            <PhoneIcon className="w-4 h-4 text-gray-400 mr-2" />
                            {employee.contactInfo?.phone || 'No phone'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="flex items-center">
                            <CurrencyDollarIcon className="w-4 h-4 text-gray-400 mr-1" />
                            {employee.jobInfo?.monthlySalary?.toFixed(2) || '0.00'} TND {/* Changed MAD to TND */}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="flex items-center">
                            <GiftIcon className="w-4 h-4 text-purple-400 mr-1" />
                            {totalBonuses.toFixed(2)} TND {/* Changed MAD to TND */}
                            {employee.bonuses?.length > 0 && (
                              <span className="ml-2 text-xs text-gray-500">
                                ({employee.bonuses.length} bonus{employee.bonuses.length > 1 ? 'es' : ''})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex items-center">
                            <CalendarIcon className="w-4 h-4 text-gray-400 mr-1" />
                            {employee.jobInfo?.hireDate ? new Date(employee.jobInfo.hireDate).toLocaleDateString() : 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${status.color}`}>
                            {status.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            {employee.status === 'active' && (
                              <button
                                onClick={() => handleGiveBonus(employee)}
                                className="text-purple-600 hover:text-purple-900 p-1 rounded-full hover:bg-purple-50 transition-colors"
                                title="Give Bonus"
                              >
                                <GiftIcon className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleEdit(employee)}
                              className="text-bam-orange-600 hover:text-bam-orange-900 p-1 rounded-full hover:bg-bam-orange-50 transition-colors"
                              title="Edit"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(employee)}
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
        {filteredEmployees.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-4 border border-gray-100">
            <p className="text-sm text-gray-600">
              Showing <span className="font-semibold">{filteredEmployees.length}</span> of{' '}
              <span className="font-semibold">{employees.length}</span> employees
            </p>
          </div>
        )}

        {/* Bonus Modal */}
        {showBonusModal && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
            <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Give Bonus to {getEmployeeDisplayName(selectedEmployee)}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">Employee: <strong>{getEmployeeDisplayName(selectedEmployee)}</strong></p>
                  <p className="text-sm text-gray-600">
                    Monthly Salary: <strong>{selectedEmployee.jobInfo?.monthlySalary?.toFixed(2) || '0.00'} TND</strong> {/* Changed MAD to TND */}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bonus Amount (TND) *
                  </label>
                  <input
                    type="number"
                    placeholder="Enter bonus amount"
                    value={bonusData.amount}
                    onChange={(e) => setBonusData({...bonusData, amount: e.target.value})}
                    min="0.01"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Year *
                  </label>
                  <input
                    type="number"
                    value={bonusData.year}
                    onChange={(e) => setBonusData({...bonusData, year: parseInt(e.target.value)})}
                    min="2020"
                    max={new Date().getFullYear() + 1}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Reason
                  </label>
                  <input
                    type="text"
                    placeholder="Reason for bonus"
                    value={bonusData.reason}
                    onChange={(e) => setBonusData({...bonusData, reason: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bam-orange-200 focus:border-bam-orange-500"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowBonusModal(false)}
                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                    disabled={bonusLoading}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitBonus}
                    disabled={bonusLoading}
                    className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50"
                  >
                    {bonusLoading ? 'Processing...' : 'Give Bonus'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default EmployeeList;

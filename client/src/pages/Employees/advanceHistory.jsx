import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardLayout from '../../layouts/DashboardLayout';
import { employeeService } from '../../services/employeeService';
import { 
  ArrowLeftIcon,
  BanknotesIcon,
  CalendarIcon,
  UserIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const AdvanceHistory = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAdvanceHistory();
    fetchEmployeeDetails();
  }, [id]);

  const fetchEmployeeDetails = async () => {
    try {
      const employeeData = await employeeService.getEmployee(id);
      setEmployee(employeeData);
    } catch (error) {
      console.error('Error fetching employee:', error);
      setError('Failed to load employee details');
    }
  };

  const fetchAdvanceHistory = async () => {
    try {
      const advanceData = await employeeService.getAdvanceHistory(id);
      setAdvances(advanceData || []);
    } catch (error) {
      console.error('Error fetching advance history:', error);
      setError('Failed to load advance history');
    } finally {
      setLoading(false);
    }
  };

  const getEmployeeDisplayName = (employee) => {
    if (!employee) return 'Loading...';
    const firstName = employee.personalInfo?.firstName || employee.firstName || '';
    const lastName = employee.personalInfo?.lastName || employee.lastName || '';
    return `${firstName} ${lastName}`.trim();
  };

  const getMonthName = (monthNumber) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[monthNumber - 1] || '';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const groupAdvancesByMonth = (advances) => {
    const grouped = {};
    advances.forEach(advance => {
      const key = `${advance.year}-${advance.month.toString().padStart(2, '0')}`;
      if (!grouped[key]) {
        grouped[key] = {
          month: advance.month,
          year: advance.year,
          advances: []
        };
      }
      grouped[key].advances.push(advance);
    });
    
    // Sort by year and month descending
    return Object.values(grouped).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
  };

  const getTotalAdvanceForMonth = (advances) => {
    return advances.reduce((sum, advance) => sum + advance.amount, 0);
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
          <div className="text-red-600 text-xl mb-4">⚠️ Error</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => navigate('/employees')}
            className="bg-bam-orange-500 text-white px-4 py-2 rounded hover:bg-bam-orange-600"
          >
            Back to Employees
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const groupedAdvances = groupAdvancesByMonth(advances);
  const totalAdvances = advances.reduce((sum, advance) => sum + advance.amount, 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/employees')}
              className="flex items-center text-bam-orange-600 hover:text-bam-orange-700 font-medium"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Back to Employees
            </button>
            <div>
              <h1 className="text-3xl font-bold text-bam-navy-900">Advance History</h1>
              <p className="text-gray-600 mt-1">
                {getEmployeeDisplayName(employee)} - All advance payments
              </p>
            </div>
          </div>
        </div>

        {/* Employee Info Card */}
        {employee && (
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-bam-orange-100 rounded-full flex items-center justify-center">
                <UserIcon className="w-8 h-8 text-bam-orange-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-bam-navy-900">
                  {getEmployeeDisplayName(employee)}
                </h3>
                <p className="text-gray-600">ID: {employee.employeeId}</p>
                <p className="text-gray-600">
                  Monthly Salary: {(employee.jobInfo?.monthlySalary || employee.monthlySalary || 0).toFixed(2)} TND
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Total Advances</p>
                <p className="text-2xl font-bold text-orange-600">{totalAdvances.toFixed(2)} TND</p>
                <p className="text-sm text-gray-500">{advances.length} advance{advances.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
          </div>
        )}

        {/* Advances by Month */}
        {groupedAdvances.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-12 border border-gray-100 text-center">
            <BanknotesIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Advances Found</h3>
            <p className="text-gray-500">
              This employee has not received any advances yet.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedAdvances.map((monthGroup, index) => {
              const monthTotal = getTotalAdvanceForMonth(monthGroup.advances);
              
              return (
                <div key={index} className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                  {/* Month Header */}
                  <div className="bg-orange-50 px-6 py-4 border-b border-orange-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <CalendarIcon className="w-5 h-5 text-orange-600" />
                        <h3 className="text-lg font-semibold text-orange-800">
                          {getMonthName(monthGroup.month)} {monthGroup.year}
                        </h3>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-orange-600">Month Total</p>
                        <p className="text-xl font-bold text-orange-800">
                          {monthTotal.toFixed(2)} TND
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Advances List */}
                  <div className="divide-y divide-gray-200">
                    {monthGroup.advances.map((advance, advanceIndex) => (
                      <div key={advanceIndex} className="px-6 py-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                              <BanknotesIcon className="w-5 h-5 text-orange-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">
                                {advance.amount.toFixed(2)} TND
                              </p>
                              <p className="text-sm text-gray-500">{advance.reason}</p>
                              <div className="flex items-center text-xs text-gray-400 mt-1">
                                <ClockIcon className="w-4 h-4 mr-1" />
                                {formatDate(advance.dateGiven)}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Completed
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Summary Card */}
        {advances.length > 0 && (
          <div className="bg-bam-navy-50 rounded-xl shadow-lg p-6 border border-bam-navy-100">
            <h3 className="text-lg font-semibold text-bam-navy-900 mb-4">Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{advances.length}</p>
                <p className="text-sm text-gray-600">Total Advances</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{totalAdvances.toFixed(2)} TND</p>
                <p className="text-sm text-gray-600">Total Amount</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">
                  {groupedAdvances.length}
                </p>
                <p className="text-sm text-gray-600">Months with Advances</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdvanceHistory;
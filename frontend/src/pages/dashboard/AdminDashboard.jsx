import { useState } from 'react';
import {
  FiUsers,
  FiCalendar,
  FiDollarSign,
  FiActivity,
  FiTrendingUp,
  FiUserCheck,
  FiAlertCircle,
  FiEdit2,
  FiTrash2,
  FiCreditCard,
} from 'react-icons/fi';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { dashboardService } from '../../services/dashboardService';
import { toast } from 'react-toastify';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

const StatsCard = ({ title, value, icon: Icon, color, trend }) => (
  <div className="card-hover card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        {trend && (
          <p className={`text-xs mt-1 ${trend > 0 ? 'text-success-600' : 'text-danger-600'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
          </p>
        )}
      </div>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

const AdminDashboard = ({ data, refreshData }) => {
  const [users, setUsers] = useState([]);
  const [showUsersModal, setShowUsersModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [planModal, setPlanModal] = useState(false);

  const overview = data?.overview || {};
  const subscriptions = data?.subscriptions || {};
  const usage = data?.usage || {};
  const trends = data?.trends || {};
  const quickStats = data?.quickStats || {};

  const handleUpdateSubscription = async (userId, plan) => {
    try {
      await dashboardService.updateSubscription(userId, plan);
      toast.success('Subscription updated successfully');
      setPlanModal(false);
      refreshData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update subscription');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to deactivate this user?')) {
      try {
        await dashboardService.deleteUser(userId);
        toast.success('User deactivated successfully');
        refreshData();
      } catch (error) {
        toast.error(error.response?.data?.message || 'Failed to delete user');
      }
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await dashboardService.getAllUsers();
      setUsers(response.data.data.users);
      setShowUsersModal(true);
    } catch (error) {
      toast.error('Failed to fetch users');
    }
  };

  const subscriptionData = subscriptions.distribution
    ? Object.entries(subscriptions.distribution).map(([name, count]) => ({ name, count }))
    : [];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">System overview and management</p>
        </div>
        <button onClick={fetchUsers} className="btn-primary">
          <FiUsers className="w-5 h-5 mr-2" />
          Manage Users
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Users"
          value={overview.totalUsers || 0}
          icon={FiUsers}
          color="bg-primary-500"
          trend={12}
        />
        <StatsCard
          title="Doctors"
          value={overview.totalDoctors || 0}
          icon={FiUserCheck}
          color="bg-medical-teal"
          trend={8}
        />
        <StatsCard
          title="Patients"
          value={overview.totalPatients || 0}
          icon={FiActivity}
          color="bg-medical-purple"
          trend={15}
        />
        <StatsCard
          title="Revenue (Month)"
          value={`$${overview.totalRevenue?.toFixed(2) || '0.00'}`}
          icon={FiDollarSign}
          color="bg-success-500"
          trend={quickStats.growthRate || 0}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subscription Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Subscription Distribution</h3>
          <div className="h-64">
            {subscriptionData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subscriptionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, count }) => `${name}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {subscriptionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No subscription data
              </div>
            )}
          </div>
        </div>

        {/* Usage Stats */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">System Usage (30 days)</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <FiCalendar className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <p className="font-medium">Total Appointments</p>
                  <p className="text-sm text-gray-500">Last 30 days</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{overview.totalAppointments || 0}</p>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-medical-purple bg-opacity-20 rounded-full flex items-center justify-center">
                  <FiActivity className="w-5 h-5 text-medical-purple" />
                </div>
                <div>
                  <p className="font-medium">AI Diagnoses</p>
                  <p className="text-sm text-gray-500">Last 30 days</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{usage.totalDiagnoses || 0}</p>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-success-100 rounded-full flex items-center justify-center">
                  <FiTrendingUp className="w-5 h-5 text-success-600" />
                </div>
                <div>
                  <p className="font-medium">Completion Rate</p>
                  <p className="text-sm text-gray-500">Appointment success</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900">{quickStats.occupancyRate || 0}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Trend */}
      {trends.monthly?.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiTrendingUp className="text-primary-600" />
            Monthly Trends (Last 6 Months)
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="appointments"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  name="Appointments"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#22c55e"
                  strokeWidth={2}
                  name="Revenue"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Recent Doctors */}
      {data?.recentDoctors?.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Recent Doctors</h3>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Specialization</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.recentDoctors.map((doctor) => (
                  <tr key={doctor._id}>
                    <td className="font-medium">{doctor.name}</td>
                    <td>{doctor.specialization || 'N/A'}</td>
                    <td>{doctor.email}</td>
                    <td>{new Date(doctor.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedUser(doctor);
                            setPlanModal(true);
                          }}
                          className="p-1 hover:bg-gray-100 rounded"
                        >
                          <FiCreditCard className="w-4 h-4 text-primary-600" />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(doctor._id)}
                          className="p-1 hover:bg-danger-50 rounded"
                        >
                          <FiTrash2 className="w-4 h-4 text-danger-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subscription Plan Modal */}
      {planModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold">Update Subscription</h2>
              <p className="text-sm text-gray-500">{selectedUser.name}</p>
            </div>
            <div className="p-6 space-y-3">
              {['free', 'pro', 'enterprise'].map((plan) => (
                <button
                  key={plan}
                  onClick={() => handleUpdateSubscription(selectedUser._id, plan)}
                  className={`w-full p-4 rounded-lg border-2 text-left capitalize transition-all ${
                    selectedUser.subscriptionPlan === plan
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <p className="font-semibold">{plan} Plan</p>
                  <p className="text-sm text-gray-500">
                    {plan === 'free' && 'Basic features, 50 patients limit'}
                    {plan === 'pro' && 'Unlimited patients, AI features'}
                    {plan === 'enterprise' && 'All features, priority support'}
                  </p>
                </button>
              ))}
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button onClick={() => setPlanModal(false)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Management Modal */}
      {showUsersModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-semibold">User Management</h2>
              <button onClick={() => setShowUsersModal(false)} className="p-2 hover:bg-gray-100 rounded">
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Role</th>
                      <th>Email</th>
                      <th>Plan</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td className="font-medium">{user.name}</td>
                        <td>
                          <span className="badge badge-primary capitalize">{user.role}</span>
                        </td>
                        <td>{user.email}</td>
                        <td>
                          <span className="badge badge-success capitalize">{user.subscriptionPlan}</span>
                        </td>
                        <td>
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setPlanModal(true);
                                setShowUsersModal(false);
                              }}
                              className="p-1 hover:bg-gray-100 rounded"
                            >
                              <FiCreditCard className="w-4 h-4 text-primary-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user._id)}
                              className="p-1 hover:bg-danger-50 rounded"
                            >
                              <FiTrash2 className="w-4 h-4 text-danger-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

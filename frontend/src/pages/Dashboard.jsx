import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { dashboardService } from '../../services/dashboardService';
import { toast } from 'react-toastify';

// Role-specific dashboard components
import AdminDashboard from './AdminDashboard';
import DoctorDashboard from './DoctorDashboard';
import ReceptionistDashboard from './ReceptionistDashboard';
import PatientDashboard from './PatientDashboard';

const Dashboard = () => {
  const { user, hasRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, [user?.role]);

  const fetchDashboardData = async () => {
    if (!user?.role) return;

    try {
      setLoading(true);
      const response = await dashboardService.getDashboardData(user.role);
      setDashboardData(response.data.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // Render role-specific dashboard
  if (hasRole('admin')) {
    return <AdminDashboard data={dashboardData} refreshData={fetchDashboardData} />;
  }

  if (hasRole('doctor')) {
    return <DoctorDashboard data={dashboardData} refreshData={fetchDashboardData} />;
  }

  if (hasRole('receptionist')) {
    return <ReceptionistDashboard data={dashboardData} refreshData={fetchDashboardData} />;
  }

  if (hasRole('patient')) {
    return <PatientDashboard data={dashboardData} refreshData={fetchDashboardData} />;
  }

  return (
    <div className="card text-center py-12">
      <h2 className="text-xl font-semibold text-gray-900">No Dashboard Available</h2>
      <p className="text-gray-500 mt-2">Your role does not have an associated dashboard.</p>
    </div>
  );
};

export default Dashboard;

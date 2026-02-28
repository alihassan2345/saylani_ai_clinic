import { useState, useEffect } from 'react';
import { analyticsService } from '../../services/analyticsService';
import { FiBarChart2, FiTrendingUp, FiUsers, FiActivity } from 'react-icons/fi';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { toast } from 'react-toastify';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6'];

const Analytics = () => {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('30');
  const [trends, setTrends] = useState({
    appointments: [],
    patients: [],
    prescriptions: [],
  });
  const [demographics, setDemographics] = useState(null);
  const [diseaseStats, setDiseaseStats] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [apptTrends, patientTrends, rxTrends, demoRes, diseaseRes] = await Promise.all([
        analyticsService.getTrends('appointments', { period }),
        analyticsService.getTrends('patients', { period }),
        analyticsService.getTrends('prescriptions', { period }),
        analyticsService.getDemographics(),
        analyticsService.getDiseaseStats({ period }),
      ]);

      setTrends({
        appointments: apptTrends.data.data.trends,
        patients: patientTrends.data.data.trends,
        prescriptions: rxTrends.data.data.trends,
      });
      setDemographics(demoRes.data.data);
      setDiseaseStats(diseaseRes.data.data);
    } catch (error) {
      toast.error('Failed to fetch analytics data');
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

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Insights and trends for your clinic</p>
        </div>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="input w-40"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last year</option>
        </select>
      </div>

      {/* Appointment Trends */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FiTrendingUp className="text-primary-600" />
          Appointment Trends
        </h2>
        <div className="h-80">
          {trends.appointments.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends.appointments}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#3b82f6"
                  fillOpacity={1}
                  fill="url(#colorCount)"
                  name="Total Appointments"
                />
                <Line type="monotone" dataKey="completed" stroke="#22c55e" name="Completed" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No data available
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Patient Demographics - Gender */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiUsers className="text-medical-teal" />
            Patient Gender Distribution
          </h2>
          <div className="h-64">
            {demographics?.genderDistribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={demographics.genderDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ _id, count }) => `${_id}: ${count}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {demographics.genderDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>

        {/* Patient Demographics - Age Groups */}
        <div className="card">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiActivity className="text-medical-purple" />
            Patient Age Groups
          </h2>
          <div className="h-64">
            {demographics?.ageGroups?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={demographics.ageGroups}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8b5cf6" name="Patients" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-500">
                No data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Common Diagnoses */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FiBarChart2 className="text-warning-500" />
          Common Diagnoses (Last {period} days)
        </h2>
        <div className="h-64">
          {diseaseStats?.commonDiagnoses?.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={diseaseStats.commonDiagnoses} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="_id" type="category" tick={{ fontSize: 12 }} width={150} />
                <Tooltip />
                <Bar dataKey="count" fill="#f59e0b" name="Cases" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              No diagnosis data available
            </div>
          )}
        </div>
      </div>

      {/* Common Symptoms */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-4">Common Symptoms Reported</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {diseaseStats?.commonSymptoms?.slice(0, 10).map((symptom, index) => (
            <div key={index} className="p-3 bg-gray-50 rounded-lg text-center">
              <p className="font-medium text-gray-900 truncate">{symptom._id}</p>
              <p className="text-sm text-gray-500">{symptom.count} cases</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Analytics;

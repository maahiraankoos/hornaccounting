import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import axios from '../lib/axios';
import { 
  PlaneTakeoff, 
  Users, 
  UserCircle, 
  DollarSign,
  TrendingUp,
  Wallet,
  AlertCircle
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { toast } from 'sonner';

export const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        axios.get('/dashboard/stats'),
        axios.get('/bookings')
      ]);
      
      setStats(statsRes.data);
      setRecentBookings(bookingsRes.data.slice(0, 5));

      if (user?.role === 'admin') {
        const monthlyRes = await axios.get('/reports/monthly');
        setMonthlyData(monthlyRes.data.slice(-6));
      }
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0077C0]"></div>
        </div>
      </Layout>
    );
  }

  const adminMetrics = [
    {
      label: 'Total Bookings',
      value: stats?.total_bookings || 0,
      icon: PlaneTakeoff,
      color: 'from-[#0077C0] to-[#00609C]',
      bgColor: 'bg-blue-50',
      testId: 'total-bookings-metric'
    },
    {
      label: 'Total Customers',
      value: stats?.total_customers || 0,
      icon: UserCircle,
      color: 'from-[#00A99D] to-[#008B80]',
      bgColor: 'bg-teal-50',
      testId: 'total-customers-metric'
    },
    {
      label: 'Active Agents',
      value: stats?.total_agents || 0,
      icon: Users,
      color: 'from-[#009C5E] to-[#007A48]',
      bgColor: 'bg-green-50',
      testId: 'total-agents-metric'
    },
    {
      label: 'Total Revenue',
      value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
      icon: TrendingUp,
      color: 'from-[#0077C0] to-[#00A99D]',
      bgColor: 'bg-blue-50',
      testId: 'total-revenue-metric'
    },
    {
      label: 'Total Expenses',
      value: `$${(stats?.total_expenses || 0).toLocaleString()}`,
      icon: Wallet,
      color: 'from-orange-500 to-orange-600',
      bgColor: 'bg-orange-50',
      testId: 'total-expenses-metric'
    },
    {
      label: 'Pending Commissions',
      value: `$${(stats?.pending_commissions || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
      testId: 'pending-commissions-metric'
    },
  ];

  const agentMetrics = [
    {
      label: 'My Bookings',
      value: stats?.total_bookings || 0,
      icon: PlaneTakeoff,
      color: 'from-[#0077C0] to-[#00609C]',
      bgColor: 'bg-blue-50',
      testId: 'my-bookings-metric'
    },
    {
      label: 'Total Revenue Generated',
      value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
      icon: TrendingUp,
      color: 'from-[#00A99D] to-[#008B80]',
      bgColor: 'bg-teal-50',
      testId: 'revenue-generated-metric'
    },
    {
      label: 'Total Commission',
      value: `$${(stats?.total_commission || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'from-[#009C5E] to-[#007A48]',
      bgColor: 'bg-green-50',
      testId: 'total-commission-metric'
    },
    {
      label: 'Pending Commission',
      value: `$${(stats?.pending_commission || 0).toLocaleString()}`,
      icon: AlertCircle,
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
      testId: 'pending-commission-metric'
    },
  ];

  const metrics = user?.role === 'admin' ? adminMetrics : agentMetrics;

  return (
    <Layout>
      <div data-testid="dashboard-page">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Welcome back, {user?.name}!
          </h1>
          <p className="text-slate-600 mt-2">Here's what's happening with your travel business today.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {metrics.map((metric, index) => (
            <div
              key={index}
              data-testid={metric.testId}
              className="metric-card bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover-lift relative overflow-hidden group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 mb-1">{metric.label}</p>
                  <p className="text-3xl font-bold text-slate-900">{metric.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${metric.bgColor}`}>
                  <metric.icon className="w-6 h-6 text-slate-700" />
                </div>
              </div>
              <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${metric.color}`}></div>
            </div>
          ))}
        </div>

        {user?.role === 'admin' && monthlyData.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-slate-900 mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Monthly Performance
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Bar dataKey="bookings" fill="#0077C0" name="Bookings" />
                <Bar dataKey="revenue" fill="#00A99D" name="Revenue ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Recent Bookings
            </h2>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Destination</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.length > 0 ? (
                  recentBookings.map((booking) => (
                    <tr key={booking.booking_id}>
                      <td className="font-medium">{booking.customer_name}</td>
                      <td className="capitalize">{booking.booking_type}</td>
                      <td>{booking.destination}</td>
                      <td>{new Date(booking.start_date).toLocaleDateString()}</td>
                      <td className="font-semibold text-[#00A99D]">${booking.total_amount.toLocaleString()}</td>
                      <td>
                        <span className={`status-badge ${
                          booking.status === 'confirmed' ? 'bg-green-50 text-green-700 border-green-200' :
                          booking.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                          booking.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                          'bg-blue-50 text-blue-700 border-blue-200'
                        } border px-3 py-1 rounded-full text-xs font-medium capitalize`}>
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-500">
                      No bookings yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
};
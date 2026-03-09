import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import axios from '../lib/axios';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, DollarSign, PlaneTakeoff } from 'lucide-react';
import { toast } from 'sonner';

export const Reports = () => {
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [monthlyRes, bookingsRes] = await Promise.all([
        axios.get('/reports/monthly'),
        axios.get('/bookings')
      ]);
      setMonthlyData(monthlyRes.data);
      setBookings(bookingsRes.data);
    } catch (error) {
      toast.error('Failed to load reports');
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

  const bookingsByType = [
    { name: 'Flights', value: bookings.filter(b => b.booking_type === 'flight').length, color: '#0077C0' },
    { name: 'Hotels', value: bookings.filter(b => b.booking_type === 'hotel').length, color: '#00A99D' },
    { name: 'Packages', value: bookings.filter(b => b.booking_type === 'package').length, color: '#009C5E' },
    { name: 'Visas', value: bookings.filter(b => b.booking_type === 'visa').length, color: '#64748B' },
  ];

  const revenueByType = [
    { name: 'Flights', value: bookings.filter(b => b.booking_type === 'flight').reduce((sum, b) => sum + b.total_amount, 0) },
    { name: 'Hotels', value: bookings.filter(b => b.booking_type === 'hotel').reduce((sum, b) => sum + b.total_amount, 0) },
    { name: 'Packages', value: bookings.filter(b => b.booking_type === 'package').reduce((sum, b) => sum + b.total_amount, 0) },
    { name: 'Visas', value: bookings.filter(b => b.booking_type === 'visa').reduce((sum, b) => sum + b.total_amount, 0) },
  ];

  return (
    <Layout>
      <div data-testid="reports-page">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Reports & Analytics
          </h1>
          <p className="text-slate-600 mt-2">Comprehensive business insights and performance metrics</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Monthly Revenue Trend
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#0077C0" strokeWidth={3} name="Revenue ($)" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Monthly Bookings Trend
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Bar dataKey="bookings" fill="#00A99D" name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Bookings by Type
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={bookingsByType}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {bookingsByType.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Revenue by Service Type
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueByType}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#009C5E" name="Revenue ($)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Quick Stats
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <PlaneTakeoff className="w-5 h-5 text-[#0077C0]" />
                <p className="text-sm font-medium text-slate-600">Total Bookings</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">{bookings.length}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-[#00A99D]" />
                <p className="text-sm font-medium text-slate-600">Total Revenue</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                ${bookings.reduce((sum, b) => sum + b.total_amount, 0).toLocaleString()}
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-[#009C5E]" />
                <p className="text-sm font-medium text-slate-600">Avg Booking Value</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                ${bookings.length > 0 ? (bookings.reduce((sum, b) => sum + b.total_amount, 0) / bookings.length).toFixed(0) : 0}
              </p>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5 text-slate-600" />
                <p className="text-sm font-medium text-slate-600">Confirmed</p>
              </div>
              <p className="text-2xl font-bold text-slate-900">
                {bookings.filter(b => b.status === 'confirmed').length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};
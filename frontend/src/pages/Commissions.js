import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import axios from '../lib/axios';
import { DollarSign, Check, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

export const Commissions = () => {
  const { user } = useAuth();
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, paid: 0 });

  useEffect(() => {
    fetchCommissions();
  }, []);

  const fetchCommissions = async () => {
    try {
      const response = await axios.get('/commissions');
      const data = response.data;
      setCommissions(data);
      
      const total = data.reduce((sum, c) => sum + c.amount, 0);
      const pending = data.filter(c => c.status === 'pending').reduce((sum, c) => sum + c.amount, 0);
      const paid = data.filter(c => c.status === 'paid').reduce((sum, c) => sum + c.amount, 0);
      
      setStats({ total, pending, paid });
    } catch (error) {
      toast.error('Failed to load commissions');
    } finally {
      setLoading(false);
    }
  };

  const handlePayCommission = async (commissionId) => {
    if (!window.confirm('Mark this commission as paid?')) return;
    
    try {
      await axios.put(`/commissions/${commissionId}/pay`);
      toast.success('Commission marked as paid');
      fetchCommissions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to pay commission');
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

  return (
    <Layout>
      <div data-testid="commissions-page">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Commission Tracking
          </h1>
          <p className="text-slate-600 mt-2">{user?.role === 'admin' ? 'Manage agent commissions' : 'Your commission earnings'}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Total Commissions</p>
              <DollarSign className="w-5 h-5 text-[#0077C0]" />
            </div>
            <p className="text-3xl font-bold text-slate-900">${stats.total.toLocaleString()}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Pending</p>
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <p className="text-3xl font-bold text-yellow-600">${stats.pending.toLocaleString()}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Paid</p>
              <Check className="w-5 h-5 text-green-600" />
            </div>
            <p className="text-3xl font-bold text-green-600">${stats.paid.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Commission ID</th>
                  <th>Booking ID</th>
                  <th>Agent</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Paid Date</th>
                  {user?.role === 'admin' && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {commissions.length > 0 ? (
                  commissions.map((commission) => (
                    <tr key={commission.commission_id}>
                      <td className="font-mono text-xs">{commission.commission_id.slice(0, 8)}</td>
                      <td className="font-mono text-xs">{commission.booking_id.slice(0, 8)}</td>
                      <td className="font-medium">{commission.agent_name}</td>
                      <td className="font-bold text-[#009C5E]">${commission.amount.toFixed(2)}</td>
                      <td>
                        <span className={`status-badge ${
                          commission.status === 'paid'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                        } border px-3 py-1 rounded-full text-xs font-medium capitalize`}>
                          {commission.status}
                        </span>
                      </td>
                      <td>{new Date(commission.created_at).toLocaleDateString()}</td>
                      <td>{commission.paid_date ? new Date(commission.paid_date).toLocaleDateString() : '-'}</td>
                      {user?.role === 'admin' && (
                        <td>
                          {commission.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={() => handlePayCommission(commission.commission_id)}
                              data-testid={`pay-commission-${commission.commission_id}`}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Mark Paid
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={user?.role === 'admin' ? "8" : "7"} className="text-center py-8 text-slate-500">
                      No commissions found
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
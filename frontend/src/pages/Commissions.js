import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import axios from '../lib/axios';
import { DollarSign, Check, Clock, XCircle, Edit2, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

export const Commissions = () => {
  const { user } = useAuth();
  const [commissions, setCommissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, paid: 0, cancelled: 0 });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCommission, setEditingCommission] = useState(null);
  const [formData, setFormData] = useState({
    amount: '',
    agent_name: ''
  });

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
      const cancelled = data.filter(c => c.status === 'cancelled').reduce((sum, c) => sum + c.amount, 0);
      
      setStats({ total, pending, paid, cancelled });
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

  const handleCancelCommission = async (commissionId) => {
    if (!window.confirm('Are you sure you want to cancel this commission?')) return;
    
    try {
      await axios.put(`/commissions/${commissionId}/cancel`);
      toast.success('Commission cancelled successfully');
      fetchCommissions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to cancel commission');
    }
  };

  const handleEditCommission = (commission) => {
    setEditingCommission(commission);
    setFormData({
      amount: commission.amount.toString(),
      agent_name: commission.agent_name
    });
    setShowEditModal(true);
  };

  const handleUpdateCommission = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`/commissions/${editingCommission.commission_id}`, {
        amount: parseFloat(formData.amount),
        agent_name: formData.agent_name
      });
      toast.success('Commission updated successfully');
      setShowEditModal(false);
      setEditingCommission(null);
      fetchCommissions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update commission');
    }
  };

  const handleDeleteCommission = async (commissionId) => {
    if (!window.confirm('Are you sure you want to delete this commission? This action cannot be undone.')) return;
    
    try {
      await axios.delete(`/commissions/${commissionId}`);
      toast.success('Commission deleted successfully');
      fetchCommissions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete commission');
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

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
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

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Cancelled</p>
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-red-600">${stats.cancelled.toLocaleString()}</p>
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
                  {user?.role === 'admin' && <th>Actions</th>}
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
                            : commission.status === 'cancelled'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                        } border px-3 py-1 rounded-full text-xs font-medium capitalize`}>
                          {commission.status}
                        </span>
                      </td>
                      <td>{new Date(commission.created_at).toLocaleDateString()}</td>
                      <td>{commission.paid_date ? new Date(commission.paid_date).toLocaleDateString() : '-'}</td>
                      {user?.role === 'admin' && (
                        <td>
                          <div className="flex gap-2">
                            {commission.status === 'pending' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handlePayCommission(commission.commission_id)}
                                  data-testid={`pay-commission-${commission.commission_id}`}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <Check className="w-4 h-4 mr-1" />
                                  Pay
                                </Button>
                                <button
                                  onClick={() => handleEditCommission(commission)}
                                  data-testid={`edit-commission-${commission.commission_id}`}
                                  className="p-2 text-[#0077C0] hover:bg-blue-50 rounded"
                                  title="Edit commission"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleCancelCommission(commission.commission_id)}
                                  data-testid={`cancel-commission-${commission.commission_id}`}
                                  className="p-2 text-orange-600 hover:bg-orange-50 rounded"
                                  title="Cancel commission"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleDeleteCommission(commission.commission_id)}
                              data-testid={`delete-commission-${commission.commission_id}`}
                              className="p-2 text-red-600 hover:bg-red-50 rounded"
                              title="Delete commission"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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

        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Commission</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateCommission} data-testid="edit-commission-form" className="space-y-4">
              <div>
                <Label>Agent Name *</Label>
                <Input
                  value={formData.agent_name}
                  onChange={(e) => setFormData({...formData, agent_name: e.target.value})}
                  data-testid="edit-agent-name-input"
                  required
                />
              </div>
              <div>
                <Label>Amount ($) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({...formData, amount: e.target.value})}
                  data-testid="edit-amount-input"
                  required
                />
              </div>
              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="update-commission-button" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
                  Update Commission
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

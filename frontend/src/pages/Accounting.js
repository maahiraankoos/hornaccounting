import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import axios from '../lib/axios';
import { Plus, TrendingUp, TrendingDown, Wallet, DollarSign, Edit2, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';

export const Accounting = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [stats, setStats] = useState({ revenue: 0, expenses: 0, commissions: 0, profit: 0 });
  const [formData, setFormData] = useState({
    transaction_type: 'expense',
    category: '',
    amount: '',
    description: ''
  });

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await axios.get('/transactions');
      const data = response.data;
      setTransactions(data);
      
      const revenue = data.filter(t => t.transaction_type === 'revenue').reduce((sum, t) => sum + t.amount, 0);
      const expenses = data.filter(t => t.transaction_type === 'expense').reduce((sum, t) => sum + t.amount, 0);
      const commissions = data.filter(t => t.transaction_type === 'commission').reduce((sum, t) => sum + t.amount, 0);
      
      setStats({ revenue, expenses, commissions, profit: revenue - expenses - commissions });
    } catch (error) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransaction = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post('/transactions', {
        ...formData,
        amount: parseFloat(formData.amount)
      });
      toast.success('Transaction created successfully');
      setShowCreateModal(false);
      setFormData({ transaction_type: 'expense', category: '', amount: '', description: '' });
      fetchTransactions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create transaction');
    }
  };

  const handleEditTransaction = (transaction) => {
    setEditingTransaction(transaction);
    setFormData({
      transaction_type: transaction.transaction_type,
      category: transaction.category,
      amount: transaction.amount.toString(),
      description: transaction.description
    });
    setShowEditModal(true);
  };

  const handleUpdateTransaction = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`/transactions/${editingTransaction.transaction_id}`, {
        transaction_type: formData.transaction_type,
        category: formData.category,
        amount: parseFloat(formData.amount),
        description: formData.description
      });
      toast.success('Transaction updated successfully');
      setShowEditModal(false);
      setEditingTransaction(null);
      fetchTransactions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update transaction');
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    if (!window.confirm('Are you sure you want to delete this transaction? This action cannot be undone.')) return;
    
    try {
      await axios.delete(`/transactions/${transactionId}`);
      toast.success('Transaction deleted successfully');
      fetchTransactions();
    } catch (error) {
      toast.error('Failed to delete transaction');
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
      <div data-testid="accounting-page">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Accounting System
            </h1>
            <p className="text-slate-600 mt-2">Track revenue, expenses, and profitability</p>
          </div>
          <Button
            onClick={() => {
              setFormData({ transaction_type: 'expense', category: '', amount: '', description: '' });
              setShowCreateModal(true);
            }}
            data-testid="create-transaction-button"
            className="bg-[#0077C0] hover:bg-[#00609C] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Transaction
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Total Revenue</p>
              <TrendingUp className="w-5 h-5 text-[#00A99D]" />
            </div>
            <p className="text-3xl font-bold text-[#00A99D]">${stats.revenue.toLocaleString()}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Total Expenses</p>
              <TrendingDown className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-3xl font-bold text-red-600">${stats.expenses.toLocaleString()}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Commissions Paid</p>
              <DollarSign className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-3xl font-bold text-orange-600">${stats.commissions.toLocaleString()}</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-600">Net Profit</p>
              <Wallet className="w-5 h-5 text-[#009C5E]" />
            </div>
            <p className={`text-3xl font-bold ${
              stats.profit >= 0 ? 'text-[#009C5E]' : 'text-red-600'
            }`}>
              ${stats.profit.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
              All Transactions
            </h2>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length > 0 ? (
                  transactions.map((transaction) => (
                    <tr key={transaction.transaction_id}>
                      <td className="font-mono text-xs">{transaction.transaction_id.slice(0, 8)}</td>
                      <td>
                        <span className={`status-badge ${
                          transaction.transaction_type === 'revenue'
                            ? 'bg-green-50 text-green-700 border-green-200'
                            : transaction.transaction_type === 'expense'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-orange-50 text-orange-700 border-orange-200'
                        } border px-3 py-1 rounded-full text-xs font-medium capitalize`}>
                          {transaction.transaction_type}
                        </span>
                      </td>
                      <td className="capitalize">{transaction.category.replace('_', ' ')}</td>
                      <td className="max-w-xs truncate">{transaction.description}</td>
                      <td className={`font-bold ${
                        transaction.transaction_type === 'revenue'
                          ? 'text-[#00A99D]'
                          : 'text-red-600'
                      }`}>
                        {transaction.transaction_type === 'revenue' ? '+' : '-'}${transaction.amount.toLocaleString()}
                      </td>
                      <td>{new Date(transaction.created_at).toLocaleDateString()}</td>
                      <td>
                        <div className="flex gap-2">
                          {transaction.transaction_type !== 'commission' && (
                            <button
                              onClick={() => handleEditTransaction(transaction)}
                              data-testid={`edit-transaction-${transaction.transaction_id}`}
                              className="p-2 text-[#0077C0] hover:bg-blue-50 rounded"
                              title="Edit transaction"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteTransaction(transaction.transaction_id)}
                            data-testid={`delete-transaction-${transaction.transaction_id}`}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                            title="Delete transaction"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="text-center py-8 text-slate-500">
                      No transactions found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateTransaction} data-testid="create-transaction-form" className="space-y-4">
              <div>
                <Label>Transaction Type *</Label>
                <Select value={formData.transaction_type} onValueChange={(value) => setFormData({...formData, transaction_type: value})}>
                  <SelectTrigger data-testid="type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Category *</Label>
                <Input
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  data-testid="category-input"
                  placeholder="e.g., Office Rent, Marketing, etc."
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
                  data-testid="amount-input"
                  required
                />
              </div>

              <div>
                <Label>Description *</Label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  data-testid="description-input"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
                  rows="3"
                  placeholder="Transaction details..."
                  required
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="submit-transaction-button" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
                  Add Transaction
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Transaction</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateTransaction} data-testid="edit-transaction-form" className="space-y-4">
              <div>
                <Label>Transaction Type *</Label>
                <Select value={formData.transaction_type} onValueChange={(value) => setFormData({...formData, transaction_type: value})}>
                  <SelectTrigger data-testid="edit-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="revenue">Revenue</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Category *</Label>
                <Input
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  data-testid="edit-category-input"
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

              <div>
                <Label>Description *</Label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  data-testid="edit-description-input"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
                  rows="3"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="update-transaction-button" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
                  Update Transaction
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import axios from '../lib/axios';
import { Plus, Search, Plane, Hotel, FileText, Briefcase, Edit2, Trash2, Receipt, DollarSign } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export const Bookings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [paymentBooking, setPaymentBooking] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [formData, setFormData] = useState({
    customer_id: '',
    booking_type: 'flight',
    destination: '',
    start_date: '',
    end_date: '',
    travelers: 1,
    total_amount: '',
    paid_amount: '',
    commission_amount: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    let filtered = bookings;
    
    if (filterType !== 'all') {
      filtered = filtered.filter(b => b.booking_type === filterType);
    }
    
    if (searchTerm) {
      filtered = filtered.filter(b => 
        b.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.booking_id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredBookings(filtered);
  }, [searchTerm, filterType, bookings]);

  const fetchData = async () => {
    try {
      const [bookingsRes, customersRes] = await Promise.all([
        axios.get('/bookings'),
        axios.get('/customers')
      ]);
      setBookings(bookingsRes.data);
      setCustomers(customersRes.data);
      setFilteredBookings(bookingsRes.data);
    } catch (error) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post('/bookings', {
        ...formData,
        total_amount: parseFloat(formData.total_amount),
        paid_amount: parseFloat(formData.paid_amount) || 0,
        commission_amount: parseFloat(formData.commission_amount) || 0,
        travelers: parseInt(formData.travelers)
      });
      
      toast.success('Booking created successfully! Email sent to customer.');
      setShowCreateModal(false);
      setFormData({
        customer_id: '',
        booking_type: 'flight',
        destination: '',
        start_date: '',
        end_date: '',
        travelers: 1,
        total_amount: '',
        paid_amount: '',
        commission_amount: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create booking');
    }
  };

  const handleEditBooking = (booking) => {
    setEditingBooking(booking);
    setFormData({
      destination: booking.destination,
      start_date: booking.start_date,
      end_date: booking.end_date || '',
      travelers: booking.travelers,
      total_amount: booking.total_amount.toString(),
      notes: booking.notes || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`/bookings/${editingBooking.booking_id}`, {
        destination: formData.destination,
        start_date: formData.start_date,
        end_date: formData.end_date,
        travelers: parseInt(formData.travelers),
        total_amount: parseFloat(formData.total_amount),
        notes: formData.notes
      });
      
      toast.success('Booking updated successfully');
      setShowEditModal(false);
      setEditingBooking(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update booking');
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to delete this booking?')) return;
    
    try {
      await axios.delete(`/bookings/${bookingId}`);
      toast.success('Booking deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete booking');
    }
  };

  const handleStatusChange = async (bookingId, newStatus) => {
    try {
      await axios.put(`/bookings/${bookingId}/status`, { status: newStatus });
      toast.success(`Booking status updated to ${newStatus}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update booking status');
    }
  };

  const handlePaymentUpdate = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`/bookings/${paymentBooking.booking_id}/payment`, {
        paid_amount: parseFloat(paymentAmount)
      });
      toast.success('Payment updated successfully');
      setShowPaymentModal(false);
      setPaymentBooking(null);
      setPaymentAmount('');
      fetchData();
    } catch (error) {
      toast.error('Failed to update payment');
    }
  };

  const handlePrintReceipt = (bookingId) => {
    navigate(`/receipt/${bookingId}`);
  };

  const openPaymentModal = (booking) => {
    setPaymentBooking(booking);
    setPaymentAmount(booking.paid_amount.toString());
    setShowPaymentModal(true);
  };

  const getBookingTypeIcon = (type) => {
    switch(type) {
      case 'flight': return <Plane className="w-4 h-4" />;
      case 'hotel': return <Hotel className="w-4 h-4" />;
      case 'visa': return <FileText className="w-4 h-4" />;
      case 'package': return <Briefcase className="w-4 h-4" />;
      default: return null;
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
      <div data-testid="bookings-page">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Bookings Management
            </h1>
            <p className="text-slate-600 mt-2">Manage all travel bookings</p>
          </div>
          <Button
            onClick={() => setShowCreateModal(true)}
            data-testid="create-booking-button"
            className="bg-[#0077C0] hover:bg-[#00609C] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Booking
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search by customer, destination, or booking ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="search-bookings-input"
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              {['all', 'flight', 'hotel', 'visa', 'package'].map(type => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  data-testid={`filter-${type}-button`}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filterType === type
                      ? 'bg-[#0077C0] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Destination</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length > 0 ? (
                  filteredBookings.map((booking) => (
                    <tr key={booking.booking_id}>
                      <td className="font-mono text-xs">{booking.booking_id.slice(0, 8)}</td>
                      <td className="font-medium">{booking.customer_name}</td>
                      <td>
                        <div className="flex items-center gap-2 capitalize">
                          {getBookingTypeIcon(booking.booking_type)}
                          {booking.booking_type}
                        </div>
                      </td>
                      <td>{booking.destination}</td>
                      <td>{new Date(booking.start_date).toLocaleDateString()}</td>
                      <td className="font-semibold text-[#00A99D]">${booking.total_amount.toLocaleString()}</td>
                      <td>
                        <div className="space-y-1">
                          <span className={`status-badge ${
                            booking.payment_status === 'paid' ? 'bg-green-50 text-green-700 border-green-200' :
                            booking.payment_status === 'partial' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                            'bg-red-50 text-red-700 border-red-200'
                          } border px-3 py-1 rounded-full text-xs font-medium capitalize`}>
                            {booking.payment_status}
                          </span>
                          <div className="text-xs text-slate-600">
                            ${(booking.paid_amount || 0).toFixed(2)} / ${booking.total_amount.toFixed(2)}
                          </div>
                        </div>
                      </td>
                      <td>
                        <Select 
                          value={booking.status} 
                          onValueChange={(value) => handleStatusChange(booking.booking_id, value)}
                        >
                          <SelectTrigger className={`w-32 border-0 font-medium text-xs ${
                            booking.status === 'confirmed' ? 'bg-green-50 text-green-700' :
                            booking.status === 'pending' ? 'bg-yellow-50 text-yellow-700' :
                            booking.status === 'cancelled' ? 'bg-red-50 text-red-700' :
                            'bg-blue-50 text-blue-700'
                          }`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handlePrintReceipt(booking.booking_id)}
                            data-testid={`receipt-booking-${booking.booking_id}`}
                            className="p-2 text-purple-600 hover:bg-purple-50 rounded"
                            title="Print receipt"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openPaymentModal(booking)}
                            data-testid={`payment-booking-${booking.booking_id}`}
                            className="p-2 text-green-600 hover:bg-green-50 rounded"
                            title="Update payment"
                          >
                            <DollarSign className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditBooking(booking)}
                            data-testid={`edit-booking-${booking.booking_id}`}
                            className="p-2 text-[#0077C0] hover:bg-blue-50 rounded"
                            title="Edit booking"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBooking(booking.booking_id)}
                            data-testid={`delete-booking-${booking.booking_id}`}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                            title="Delete booking"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="10" className="text-center py-8 text-slate-500">
                      No bookings found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Booking</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateBooking} data-testid="create-booking-form" className="space-y-4">
              <div>
                <Label>Customer *</Label>
                <Select value={formData.customer_id} onValueChange={(value) => setFormData({...formData, customer_id: value})}>
                  <SelectTrigger data-testid="customer-select">
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map(customer => (
                      <SelectItem key={customer.customer_id} value={customer.customer_id}>
                        {customer.name} ({customer.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Booking Type *</Label>
                  <Select value={formData.booking_type} onValueChange={(value) => setFormData({...formData, booking_type: value})}>
                    <SelectTrigger data-testid="booking-type-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flight">Flight</SelectItem>
                      <SelectItem value="hotel">Hotel</SelectItem>
                      <SelectItem value="visa">Visa</SelectItem>
                      <SelectItem value="package">Package</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Travelers *</Label>
                  <Input
                    type="number"
                    min="1"
                    value={formData.travelers}
                    onChange={(e) => setFormData({...formData, travelers: e.target.value})}
                    data-testid="travelers-input"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Destination *</Label>
                <Input
                  value={formData.destination}
                  onChange={(e) => setFormData({...formData, destination: e.target.value})}
                  data-testid="destination-input"
                  placeholder="e.g., Paris, France"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Start Date *</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                    data-testid="start-date-input"
                    required
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                    data-testid="end-date-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Total Amount ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.total_amount}
                    onChange={(e) => setFormData({...formData, total_amount: e.target.value})}
                    data-testid="amount-input"
                    required
                  />
                </div>
                <div>
                  <Label>Paid Amount ($)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.paid_amount}
                    onChange={(e) => setFormData({...formData, paid_amount: e.target.value})}
                    data-testid="paid-amount-input"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <Label>Commission Amount ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.commission_amount}
                  onChange={(e) => setFormData({...formData, commission_amount: e.target.value})}
                  data-testid="commission-amount-input"
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500 mt-1">Enter the commission amount in dollars for this booking</p>
              </div>

              <div>
                <Label>Notes</Label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  data-testid="notes-input"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
                  rows="3"
                  placeholder="Additional booking details..."
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="submit-booking-button" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
                  Create Booking
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Booking</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateBooking} data-testid="edit-booking-form" className="space-y-4">
              <div>
                <Label>Destination *</Label>
                <Input
                  value={formData.destination}
                  onChange={(e) => setFormData({...formData, destination: e.target.value})}
                  data-testid="edit-destination-input"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Start Date *</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                    data-testid="edit-start-date-input"
                    required
                  />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                    data-testid="edit-end-date-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Travelers *</Label>
                  <Input
                    type="number"
                    min="1"
                    value={formData.travelers}
                    onChange={(e) => setFormData({...formData, travelers: e.target.value})}
                    data-testid="edit-travelers-input"
                    required
                  />
                </div>
                <div>
                  <Label>Total Amount ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.total_amount}
                    onChange={(e) => setFormData({...formData, total_amount: e.target.value})}
                    data-testid="edit-amount-input"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Notes</Label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  data-testid="edit-notes-input"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
                  rows="3"
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" data-testid="update-booking-button" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
                  Update Booking
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update Payment</DialogTitle>
            </DialogHeader>
            {paymentBooking && (
              <form onSubmit={handlePaymentUpdate} className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-lg space-y-2">
                  <p className="text-sm"><span className="font-semibold">Booking:</span> {paymentBooking.booking_id.slice(0, 8)}</p>
                  <p className="text-sm"><span className="font-semibold">Customer:</span> {paymentBooking.customer_name}</p>
                  <p className="text-sm"><span className="font-semibold">Total Amount:</span> ${paymentBooking.total_amount.toFixed(2)}</p>
                  <p className="text-sm"><span className="font-semibold">Current Payment Status:</span> 
                    <span className={`ml-2 px-2 py-1 rounded text-xs ${
                      paymentBooking.payment_status === 'paid' ? 'bg-green-100 text-green-800' :
                      paymentBooking.payment_status === 'partial' ? 'bg-orange-100 text-orange-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {paymentBooking.payment_status}
                    </span>
                  </p>
                </div>

                <div>
                  <Label>Amount Paid ($) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max={paymentBooking.total_amount}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    data-testid="payment-amount-input"
                    required
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Balance: ${(paymentBooking.total_amount - parseFloat(paymentAmount || 0)).toFixed(2)}
                  </p>
                </div>

                <div className="flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setShowPaymentModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-green-600 hover:bg-green-700 text-white">
                    Update Payment
                  </Button>
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

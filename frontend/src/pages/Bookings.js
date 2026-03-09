import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import axios from '../lib/axios';
import { Plus, Search, Filter, Plane, Hotel, FileText, Briefcase } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';

export const Bookings = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [formData, setFormData] = useState({
    customer_id: '',
    booking_type: 'flight',
    destination: '',
    start_date: '',
    end_date: '',
    travelers: 1,
    total_amount: '',
    commission_rate: '10',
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
        commission_rate: parseFloat(formData.commission_rate),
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
        commission_rate: '10',
        notes: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create booking');
    }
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
                  <th>Travelers</th>
                  <th>Amount</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th>Agent</th>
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
                      <td>{booking.travelers}</td>
                      <td className="font-semibold text-[#00A99D]">${booking.total_amount.toLocaleString()}</td>
                      <td className="font-semibold text-[#009C5E]">${booking.commission_amount.toFixed(2)}</td>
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
                      <td>{booking.agent_name}</td>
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
                  <Label>Commission Rate (%) *</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={formData.commission_rate}
                    onChange={(e) => setFormData({...formData, commission_rate: e.target.value})}
                    data-testid="commission-rate-input"
                    required
                  />
                </div>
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
      </div>
    </Layout>
  );
};
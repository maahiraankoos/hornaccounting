import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import axios from '../lib/axios';
import { Plus, Search, Edit2, Trash2, Send, MapPin, Calendar, DollarSign } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';

export const Itineraries = () => {
  const [itineraries, setItineraries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filteredItineraries, setFilteredItineraries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItinerary, setEditingItinerary] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    customer_id: '',
    title: '',
    destination: '',
    duration_days: 3,
    suggested_price: '',
    description: '',
    daily_activities: { '1': [''], '2': [''], '3': [''] }
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFilteredItineraries(itineraries.filter(i => 
        i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        i.destination.toLowerCase().includes(searchTerm.toLowerCase()) ||
        i.customer_name.toLowerCase().includes(searchTerm.toLowerCase())
      ));
    } else {
      setFilteredItineraries(itineraries);
    }
  }, [searchTerm, itineraries]);

  const fetchData = async () => {
    try {
      const [itinerariesRes, customersRes] = await Promise.all([
        axios.get('/itineraries'),
        axios.get('/customers')
      ]);
      setItineraries(itinerariesRes.data);
      setCustomers(customersRes.data);
      setFilteredItineraries(itinerariesRes.data);
    } catch (error) {
      toast.error('Failed to load itineraries');
    } finally {
      setLoading(false);
    }
  };

  const updateDayCount = (days) => {
    const newActivities = {};
    for (let i = 1; i <= days; i++) {
      newActivities[i] = formData.daily_activities[i] || [''];
    }
    setFormData({ ...formData, duration_days: days, daily_activities: newActivities });
  };

  const addActivity = (day) => {
    const newActivities = { ...formData.daily_activities };
    newActivities[day] = [...(newActivities[day] || []), ''];
    setFormData({ ...formData, daily_activities: newActivities });
  };

  const updateActivity = (day, index, value) => {
    const newActivities = { ...formData.daily_activities };
    newActivities[day][index] = value;
    setFormData({ ...formData, daily_activities: newActivities });
  };

  const removeActivity = (day, index) => {
    const newActivities = { ...formData.daily_activities };
    newActivities[day].splice(index, 1);
    if (newActivities[day].length === 0) {
      newActivities[day] = [''];
    }
    setFormData({ ...formData, daily_activities: newActivities });
  };

  const handleCreateItinerary = async (e) => {
    e.preventDefault();
    
    try {
      await axios.post('/itineraries', {
        ...formData,
        duration_days: parseInt(formData.duration_days),
        suggested_price: parseFloat(formData.suggested_price)
      });
      toast.success('Itinerary created successfully');
      setShowCreateModal(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create itinerary');
    }
  };

  const handleEditItinerary = (itinerary) => {
    setEditingItinerary(itinerary);
    setFormData({
      title: itinerary.title,
      destination: itinerary.destination,
      duration_days: itinerary.duration_days,
      suggested_price: itinerary.suggested_price.toString(),
      description: itinerary.description || '',
      daily_activities: itinerary.daily_activities
    });
    setShowEditModal(true);
  };

  const handleUpdateItinerary = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`/itineraries/${editingItinerary.itinerary_id}`, {
        title: formData.title,
        destination: formData.destination,
        duration_days: parseInt(formData.duration_days),
        suggested_price: parseFloat(formData.suggested_price),
        description: formData.description,
        daily_activities: formData.daily_activities
      });
      toast.success('Itinerary updated successfully');
      setShowEditModal(false);
      setEditingItinerary(null);
      fetchData();
    } catch (error) {
      toast.error('Failed to update itinerary');
    }
  };

  const handleDeleteItinerary = async (itineraryId) => {
    if (!window.confirm('Are you sure you want to delete this itinerary?')) return;
    
    try {
      await axios.delete(`/itineraries/${itineraryId}`);
      toast.success('Itinerary deleted successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete itinerary');
    }
  };

  const handleSendItinerary = async (itineraryId, customerEmail) => {
    if (!window.confirm(`Send this itinerary to ${customerEmail}?`)) return;
    
    try {
      await axios.post(`/itineraries/${itineraryId}/send`);
      toast.success('Itinerary sent successfully');
      fetchData();
    } catch (error) {
      toast.error('Failed to send itinerary');
    }
  };

  const resetForm = () => {
    setFormData({
      customer_id: '',
      title: '',
      destination: '',
      duration_days: 3,
      suggested_price: '',
      description: '',
      daily_activities: { '1': [''], '2': [''], '3': [''] }
    });
  };

  const ItineraryForm = ({ onSubmit, submitText }) => (
    <form onSubmit={onSubmit} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
      {!editingItinerary && (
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
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Title *</Label>
          <Input
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            placeholder="e.g., Ultimate Japan Adventure"
            required
          />
        </div>
        <div>
          <Label>Destination *</Label>
          <Input
            value={formData.destination}
            onChange={(e) => setFormData({...formData, destination: e.target.value})}
            placeholder="e.g., Tokyo, Japan"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Duration (Days) *</Label>
          <Input
            type="number"
            min="1"
            max="30"
            value={formData.duration_days}
            onChange={(e) => updateDayCount(parseInt(e.target.value))}
            required
          />
        </div>
        <div>
          <Label>Suggested Price ($) *</Label>
          <Input
            type="number"
            step="0.01"
            min="0"
            value={formData.suggested_price}
            onChange={(e) => setFormData({...formData, suggested_price: e.target.value})}
            placeholder="0.00"
            required
          />
        </div>
      </div>

      <div>
        <Label>Description</Label>
        <textarea
          value={formData.description}
          onChange={(e) => setFormData({...formData, description: e.target.value})}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
          rows="2"
          placeholder="Brief overview of the trip..."
        />
      </div>

      <div>
        <h3 className="font-semibold text-slate-900 mb-3">Daily Activities</h3>
        {Object.keys(formData.daily_activities).sort((a, b) => parseInt(a) - parseInt(b)).map(day => (
          <div key={day} className="mb-4 p-4 bg-slate-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-[#0077C0]">Day {day}</h4>
              <Button
                type="button"
                size="sm"
                onClick={() => addActivity(day)}
                className="text-xs"
              >
                + Add Activity
              </Button>
            </div>
            {formData.daily_activities[day].map((activity, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={activity}
                  onChange={(e) => updateActivity(day, index, e.target.value)}
                  placeholder="e.g., Visit Tokyo Tower at 9 AM"
                  className="flex-1"
                />
                {formData.daily_activities[day].length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeActivity(day, index)}
                    className="text-red-600"
                  >
                    ×
                  </Button>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div className="flex gap-3 justify-end pt-4 border-t">
        <Button type="button" variant="outline" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
        }}>
          Cancel
        </Button>
        <Button type="submit" className="bg-[#0077C0] hover:bg-[#00609C] text-white">
          {submitText}
        </Button>
      </div>
    </form>
  );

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
      <div data-testid="itineraries-page">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Itineraries
            </h1>
            <p className="text-slate-600 mt-2">Create and manage custom travel itineraries</p>
          </div>
          <Button
            onClick={() => {
              resetForm();
              setShowCreateModal(true);
            }}
            data-testid="create-itinerary-button"
            className="bg-[#0077C0] hover:bg-[#00609C] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Itinerary
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search by title, destination, or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="search-itineraries-input"
              className="pl-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItineraries.map((itinerary) => (
            <div
              key={itinerary.itinerary_id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover-lift"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-slate-900 mb-1">{itinerary.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MapPin className="w-4 h-4" />
                    {itinerary.destination}
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  itinerary.status === 'sent' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                  itinerary.status === 'accepted' ? 'bg-green-50 text-green-700 border border-green-200' :
                  itinerary.status === 'rejected' ? 'bg-red-50 text-red-700 border border-red-200' :
                  'bg-slate-50 text-slate-700 border border-slate-200'
                }`}>
                  {itinerary.status}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Calendar className="w-4 h-4" />
                  {itinerary.duration_days} days
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-[#00A99D]" />
                  <span className="text-lg font-bold text-[#00A99D]">${itinerary.suggested_price.toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-600">Customer: {itinerary.customer_name}</p>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-200">
                <button
                  onClick={() => handleSendItinerary(itinerary.itinerary_id, itinerary.customer_email)}
                  data-testid={`send-itinerary-${itinerary.itinerary_id}`}
                  className="flex-1 py-2 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                  title="Send to customer"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
                <button
                  onClick={() => handleEditItinerary(itinerary)}
                  data-testid={`edit-itinerary-${itinerary.itinerary_id}`}
                  className="p-2 text-[#0077C0] hover:bg-blue-50 rounded"
                  title="Edit itinerary"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteItinerary(itinerary.itinerary_id)}
                  data-testid={`delete-itinerary-${itinerary.itinerary_id}`}
                  className="p-2 text-red-600 hover:bg-red-50 rounded"
                  title="Delete itinerary"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredItineraries.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
            <p className="text-slate-500">No itineraries found. Create your first itinerary to get started!</p>
          </div>
        )}

        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Create New Itinerary</DialogTitle>
            </DialogHeader>
            <ItineraryForm onSubmit={handleCreateItinerary} submitText="Create Itinerary" />
          </DialogContent>
        </Dialog>

        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Edit Itinerary</DialogTitle>
            </DialogHeader>
            <ItineraryForm onSubmit={handleUpdateItinerary} submitText="Update Itinerary" />
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
};

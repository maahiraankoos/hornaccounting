import React, { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import axios from '../lib/axios';
import { Save, Upload, Building2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

export const Settings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    company_name: '',
    company_address: '',
    company_phone: '',
    company_email: '',
    company_logo: '',
    tax_rate: 0,
    currency: 'AUD'
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get('/settings');
      setFormData(response.data);
    } catch (error) {
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      await axios.put('/settings', formData);
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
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
      <div data-testid="settings-page">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Website Settings
          </h1>
          <p className="text-slate-600 mt-2">Manage company information and branding</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 max-w-3xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-4 pb-6 border-b border-slate-200">
              <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#0077C0] to-[#00A99D] flex items-center justify-center">
                <Building2 className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Company Information</h2>
                <p className="text-sm text-slate-600">This information will appear on invoices and receipts</p>
              </div>
            </div>

            <div>
              <Label>Company Name *</Label>
              <Input
                value={formData.company_name}
                onChange={(e) => setFormData({...formData, company_name: e.target.value})}
                data-testid="company-name-input"
                placeholder="Horn Travel"
                required
              />
            </div>

            <div>
              <Label>Company Address *</Label>
              <textarea
                value={formData.company_address}
                onChange={(e) => setFormData({...formData, company_address: e.target.value})}
                data-testid="company-address-input"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0077C0]"
                rows="3"
                placeholder="123 Travel Street, Sydney NSW 2000, Australia"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Phone Number *</Label>
                <Input
                  type="tel"
                  value={formData.company_phone}
                  onChange={(e) => setFormData({...formData, company_phone: e.target.value})}
                  data-testid="company-phone-input"
                  placeholder="+61 2 1234 5678"
                  required
                />
              </div>
              <div>
                <Label>Email *</Label>
                <Input
                  type="email"
                  value={formData.company_email}
                  onChange={(e) => setFormData({...formData, company_email: e.target.value})}
                  data-testid="company-email-input"
                  placeholder="info@horntravel.com.au"
                  required
                />
              </div>
            </div>

            <div>
              <Label>Company Logo URL</Label>
              <div className="flex gap-2">
                <Input
                  type="url"
                  value={formData.company_logo}
                  onChange={(e) => setFormData({...formData, company_logo: e.target.value})}
                  data-testid="company-logo-input"
                  placeholder="https://example.com/logo.png"
                />
                <Button type="button" variant="outline" className="shrink-0">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload
                </Button>
              </div>
              <p className="text-xs text-slate-500 mt-1">Enter a URL to your company logo image</p>
              {formData.company_logo && (
                <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-600 mb-2">Logo Preview:</p>
                  <img 
                    src={formData.company_logo} 
                    alt="Company Logo" 
                    className="h-16 object-contain"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Tax Rate (%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={formData.tax_rate}
                  onChange={(e) => setFormData({...formData, tax_rate: parseFloat(e.target.value) || 0})}
                  data-testid="tax-rate-input"
                  placeholder="10"
                />
              </div>
              <div>
                <Label>Currency</Label>
                <Input
                  value={formData.currency}
                  onChange={(e) => setFormData({...formData, currency: e.target.value})}
                  data-testid="currency-input"
                  placeholder="AUD"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <Button 
                type="submit" 
                disabled={saving}
                data-testid="save-settings-button"
                className="bg-[#0077C0] hover:bg-[#00609C] text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};

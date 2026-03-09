import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../lib/axios';
import { Printer, ArrowLeft, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';

export const Receipt = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [receiptData, setReceiptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef();

  useEffect(() => {
    fetchReceiptData();
  }, [bookingId]);

  const fetchReceiptData = async () => {
    try {
      const response = await axios.get(`/bookings/${bookingId}/receipt`);
      setReceiptData(response.data);
    } catch (error) {
      toast.error('Failed to load receipt');
      navigate('/bookings');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0077C0]"></div>
      </div>
    );
  }

  if (!receiptData) return null;

  const { booking, customer, settings, receipt_number } = receiptData;
  const balance = booking.total_amount - booking.paid_amount;

  const getPaymentStatusBadge = () => {
    if (booking.payment_status === 'paid') {
      return (
        <div className="flex items-center gap-2 text-green-700 bg-green-50 px-4 py-2 rounded-lg border border-green-200">
          <CheckCircle className="w-5 h-5" />
          <span className="font-semibold">PAID IN FULL</span>
        </div>
      );
    } else if (booking.payment_status === 'partial') {
      return (
        <div className="flex items-center gap-2 text-orange-700 bg-orange-50 px-4 py-2 rounded-lg border border-orange-200">
          <Clock className="w-5 h-5" />
          <span className="font-semibold">PARTIALLY PAID</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-2 text-red-700 bg-red-50 px-4 py-2 rounded-lg border border-red-200">
          <AlertCircle className="w-5 h-5" />
          <span className="font-semibold">UNPAID</span>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="max-w-4xl mx-auto px-4">
        <div className="no-print mb-4 flex gap-3">
          <Button
            onClick={() => navigate('/bookings')}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Bookings
          </Button>
          <Button
            onClick={handlePrint}
            className="bg-[#0077C0] hover:bg-[#00609C] text-white flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </Button>
        </div>

        <div id="printable-receipt" ref={printRef} className="bg-white rounded-xl shadow-lg p-12">
          {/* Header */}
          <div className="flex justify-between items-start mb-8 pb-8 border-b-2 border-slate-200">
            <div>
              {settings.company_logo ? (
                <img src={settings.company_logo} alt={settings.company_name} className="h-16 mb-4" />
              ) : (
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#0077C0] to-[#00A99D] flex items-center justify-center">
                    <span className="text-white text-xl font-bold">HT</span>
                  </div>
                  <h1 className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {settings.company_name}
                  </h1>
                </div>
              )}
              <div className="text-sm text-slate-600 space-y-1">
                {settings.company_address && (
                  <p className="whitespace-pre-line">{settings.company_address}</p>
                )}
                {settings.company_phone && <p>Phone: {settings.company_phone}</p>}
                {settings.company_email && <p>Email: {settings.company_email}</p>}
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">RECEIPT</h2>
              <p className="text-sm text-slate-600">Receipt #: <span className="font-mono font-semibold">{receipt_number}</span></p>
              <p className="text-sm text-slate-600">Date: {new Date(booking.created_at).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Customer & Booking Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase mb-3">Bill To</h3>
              <div className="text-slate-900">
                <p className="font-semibold text-lg">{customer.name}</p>
                <p className="text-sm">{customer.email}</p>
                <p className="text-sm">{customer.phone}</p>
                {customer.address && <p className="text-sm mt-1">{customer.address}</p>}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-500 uppercase mb-3">Booking Details</h3>
              <div className="text-slate-900 text-sm space-y-1">
                <p><span className="font-semibold">Booking ID:</span> {booking.booking_id.slice(0, 8).toUpperCase()}</p>
                <p><span className="font-semibold">Type:</span> {booking.booking_type.toUpperCase()}</p>
                <p><span className="font-semibold">Destination:</span> {booking.destination}</p>
                <p><span className="font-semibold">Travel Date:</span> {new Date(booking.start_date).toLocaleDateString()}</p>
                <p><span className="font-semibold">Travelers:</span> {booking.travelers}</p>
                <p><span className="font-semibold">Agent:</span> {booking.agent_name}</p>
              </div>
            </div>
          </div>

          {/* Payment Status Banner */}
          <div className="mb-8 flex justify-center">
            {getPaymentStatusBadge()}
          </div>

          {/* Invoice Items */}
          <div className="mb-8">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-slate-200">
                  <th className="text-left py-3 px-2 text-sm font-semibold text-slate-700">Description</th>
                  <th className="text-right py-3 px-2 text-sm font-semibold text-slate-700">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-4 px-2">
                    <p className="font-medium">{booking.booking_type.toUpperCase()} Booking - {booking.destination}</p>
                    <p className="text-sm text-slate-600">
                      {new Date(booking.start_date).toLocaleDateString()} 
                      {booking.end_date && ` - ${new Date(booking.end_date).toLocaleDateString()}`}
                    </p>
                    <p className="text-sm text-slate-600">{booking.travelers} traveler(s)</p>
                  </td>
                  <td className="py-4 px-2 text-right font-semibold">${booking.total_amount.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end mb-8">
            <div className="w-80">
              <div className="space-y-2">
                <div className="flex justify-between py-2">
                  <span className="font-medium">Subtotal:</span>
                  <span className="font-semibold">${booking.total_amount.toFixed(2)}</span>
                </div>
                {settings.tax_rate > 0 && (
                  <div className="flex justify-between py-2 text-sm">
                    <span>Tax ({settings.tax_rate}%):</span>
                    <span>${(booking.total_amount * settings.tax_rate / 100).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between py-3 border-t-2 border-slate-200 text-lg">
                  <span className="font-bold">Total Amount:</span>
                  <span className="font-bold text-[#0077C0]">${booking.total_amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-2 bg-green-50 px-3 rounded">
                  <span className="font-medium text-green-800">Amount Paid:</span>
                  <span className="font-semibold text-green-800">-${booking.paid_amount.toFixed(2)}</span>
                </div>
                <div className={`flex justify-between py-3 border-t-2 border-slate-200 text-xl px-3 rounded ${
                  balance > 0 ? 'bg-red-50' : 'bg-green-50'
                }`}>
                  <span className="font-bold">Balance Due:</span>
                  <span className={`font-bold ${balance > 0 ? 'text-red-700' : 'text-green-700'}`}>
                    ${balance.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          {booking.notes && (
            <div className="mb-8 p-4 bg-slate-50 rounded-lg">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">Notes:</h3>
              <p className="text-sm text-slate-600">{booking.notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="pt-8 border-t border-slate-200 text-center text-sm text-slate-600">
            <p className="mb-2">Thank you for choosing {settings.company_name}!</p>
            <p>For any queries, please contact us at {settings.company_email} or {settings.company_phone}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

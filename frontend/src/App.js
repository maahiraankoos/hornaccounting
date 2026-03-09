import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PrivateRoute } from './components/PrivateRoute';
import { Toaster } from './components/ui/sonner';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Bookings } from './pages/Bookings';
import { Agents } from './pages/Agents';
import { Customers } from './pages/Customers';
import { Commissions } from './pages/Commissions';
import { Accounting } from './pages/Accounting';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Receipt } from './pages/Receipt';
import { Itineraries } from './pages/Itineraries';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/bookings"
              element={
                <PrivateRoute>
                  <Bookings />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/agents"
              element={
                <PrivateRoute adminOnly>
                  <Agents />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/customers"
              element={
                <PrivateRoute>
                  <Customers />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/commissions"
              element={
                <PrivateRoute>
                  <Commissions />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/accounting"
              element={
                <PrivateRoute adminOnly>
                  <Accounting />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/reports"
              element={
                <PrivateRoute adminOnly>
                  <Reports />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/settings"
              element={
                <PrivateRoute adminOnly>
                  <Settings />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/itineraries"
              element={
                <PrivateRoute>
                  <Itineraries />
                </PrivateRoute>
              }
            />
            
            <Route
              path="/receipt/:bookingId"
              element={
                <PrivateRoute>
                  <Receipt />
                </PrivateRoute>
              }
            />
            
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          <Toaster position="top-right" richColors />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
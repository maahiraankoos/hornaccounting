import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlaneTakeoff, 
  Users, 
  UserCircle, 
  Wallet, 
  BarChart3, 
  LogOut,
  DollarSign,
  Settings as SettingsIcon,
  Map
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/bookings', icon: PlaneTakeoff, label: 'Bookings' },
    { to: '/itineraries', icon: Map, label: 'Itineraries' },
    { to: '/agents', icon: Users, label: 'Agents' },
    { to: '/customers', icon: UserCircle, label: 'Customers' },
    { to: '/commissions', icon: DollarSign, label: 'Commissions' },
    { to: '/accounting', icon: Wallet, label: 'Accounting' },
    { to: '/reports', icon: BarChart3, label: 'Reports' },
    { to: '/settings', icon: SettingsIcon, label: 'Settings' },
  ];

  const agentLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/bookings', icon: PlaneTakeoff, label: 'My Bookings' },
    { to: '/itineraries', icon: Map, label: 'Itineraries' },
    { to: '/customers', icon: UserCircle, label: 'Customers' },
    { to: '/commissions', icon: DollarSign, label: 'My Commissions' },
  ];

  const links = user?.role === 'admin' ? adminLinks : agentLinks;

  return (
    <div className="w-64 fixed inset-y-0 z-50 flex flex-col bg-slate-900 text-white">
      <div className="p-6 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#0077C0] to-[#00A99D] flex items-center justify-center">
            <PlaneTakeoff className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Horn Travel</h1>
            <p className="text-xs text-slate-400">Management System</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            data-testid={`nav-${link.label.toLowerCase().replace(' ', '-')}`}
            className={({ isActive }) =>
              `sidebar-link flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                isActive ? 'active' : ''
              }`
            }
          >
            <link.icon className="w-5 h-5" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-700">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00A99D] to-[#009C5E] flex items-center justify-center text-sm font-bold">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">{user?.name}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          data-testid="logout-button"
          className="sidebar-link flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium w-full text-red-400 hover:bg-red-950"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </div>
    </div>
  );
};
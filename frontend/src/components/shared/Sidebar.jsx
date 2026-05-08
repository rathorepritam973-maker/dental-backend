/**
 * Sidebar Navigation
 * Role-aware navigation with active state
 */

import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊', roles: ['admin', 'doctor', 'receptionist'] },
  { to: '/patients', label: 'Patients', icon: '👥', roles: ['admin', 'doctor', 'receptionist'] },
  { to: '/appointments', label: 'Appointments', icon: '📅', roles: ['admin', 'doctor', 'receptionist'] },
  { to: '/records', label: 'Medical Records', icon: '📋', roles: ['admin', 'doctor'] },
  { to: '/billing', label: 'Billing', icon: '💳', roles: ['admin', 'receptionist'] },
  { to: '/users', label: 'Staff Management', icon: '⚙️', roles: ['admin'] },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  const visibleItems = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className={`fixed left-0 top-0 h-full bg-gradient-to-b from-teal-700 to-teal-800 text-white z-50 transition-all duration-300 flex flex-col ${collapsed ? 'w-16' : 'w-64'}`}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white">
            <path d="M12 2C8.5 2 5.5 4 5.5 7c0 1.5.5 2.5 1 3.5L5 22h14l-1.5-11.5c.5-1 1-2 1-3.5C18.5 4 15.5 2 12 2z"/>
          </svg>
        </div>
        {!collapsed && (
          <div>
            <div className="font-serif text-base font-semibold leading-tight">Sapra Dental</div>
            <div className="text-white/50 text-xs">EMR System</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(c => !c)}
          className="ml-auto text-white/50 hover:text-white transition-colors"
        >
          {collapsed ? '→' : '←'}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {visibleItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium group
              ${isActive
                ? 'bg-white/20 text-white shadow-sm'
                : 'text-white/60 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="text-lg flex-shrink-0">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User Profile */}
      <div className="border-t border-white/10 p-3">
        <div className={`flex items-center gap-3 px-2 py-2 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-teal-800 text-sm">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">
                {user?.role === 'doctor' ? `Dr. ${user?.name}` : user?.name}
              </div>
              <div className="text-white/50 text-xs capitalize">{user?.role}</div>
            </div>
          )}
        </div>
        <button
          onClick={handleLogout}
          className={`w-full mt-2 flex items-center gap-2 px-3 py-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition-all text-sm ${collapsed ? 'justify-center' : ''}`}
        >
          <span>🚪</span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}

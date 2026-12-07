'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Bell, Activity, ShieldCheck, UserCheck, ChevronDown, Check } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';

export default function Navbar() {
  const { user, switchDemoRole } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchApi('/api/notifications')
        .then((data) => setNotifications(data))
        .catch(() => {});
    }

    try {
      const socket = getSocket();
      socket.on('notification-broadcast', (notif: any) => {
        setNotifications((prev) => [notif, ...prev]);
      });
      socket.on('command-center-alert', (alert: any) => {
        setNotifications((prev) => [
          {
            id: `alert-${Date.now()}`,
            title: `Alert: ${alert.type}`,
            message: alert.message || alert.medicine,
            isRead: false,
            createdAt: new Date(),
          },
          ...prev,
        ]);
      });
    } catch (e) {}
  }, [user]);

  const demoRoles = [
    { role: 'Hospital Administrator', email: 'admin@hospitalos.local', color: 'bg-red-500' },
    { role: 'Consultant Doctor', email: 'doctor@hospitalos.local', color: 'bg-blue-500' },
    { role: 'Staff Nurse', email: 'nurse@hospitalos.local', color: 'bg-emerald-500' },
    { role: 'Front Desk Receptionist', email: 'receptionist@hospitalos.local', color: 'bg-purple-500' },
    { role: 'Laboratory Technologist', email: 'lab@hospitalos.local', color: 'bg-cyan-500' },
    { role: 'Registered Pharmacist', email: 'pharmacy@hospitalos.local', color: 'bg-amber-500' },
    { role: 'Billing Executive', email: 'billing@hospitalos.local', color: 'bg-teal-500' },
    { role: 'Registered Patient', email: 'patient@hospitalos.local', color: 'bg-indigo-500' },
  ];

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20">
          <Activity className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold bg-gradient-to-r from-sky-700 to-indigo-800 bg-clip-text text-transparent tracking-tight">
              HospitalOS
            </h1>
            <span className="bg-sky-100 text-sky-700 text-xs px-2 py-0.5 rounded-full font-semibold border border-sky-200">
              Live RDBMS
            </span>
          </div>
          <p className="text-xs text-slate-500 hidden sm:block">Operations & Patient Journey Platform</p>
        </div>
      </div>

      {/* Right Controls: Role Switcher & Notifications & User Profile */}
      <div className="flex items-center space-x-4">
        {/* Fast Role Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 transition"
          >
            <ShieldCheck className="w-4 h-4 text-sky-600" />
            <span className="hidden md:inline">Switch Role:</span>
            <span className="font-semibold text-sky-700">{user?.role || 'ADMIN'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
              <div className="px-3 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Instant Role Switching
              </div>
              {demoRoles.map((dr) => (
                <button
                  key={dr.email}
                  onClick={() => {
                    switchDemoRole(dr.email);
                    setShowRoleMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <div className="flex items-center space-x-2">
                    <span className={`w-2 h-2 rounded-full ${dr.color}`} />
                    <div>
                      <div className="font-medium text-slate-800">{dr.role}</div>
                      <div className="text-[10px] text-slate-400">{dr.email}</div>
                    </div>
                  </div>
                  {user?.email === dr.email && <Check className="w-4 h-4 text-sky-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-3 z-50">
              <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-semibold text-sm text-slate-800">System Notifications</h3>
                <span className="text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-medium">
                  {unreadCount} new
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">No active notifications</div>
                ) : (
                  notifications.map((n, i) => (
                    <div key={n.id || i} className="p-3 hover:bg-slate-50 transition">
                      <div className="text-xs font-semibold text-slate-800">{n.title}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-sm border border-sky-200">
            {user?.firstName ? user.firstName[0] : 'A'}
          </div>
          <div className="hidden lg:block text-left">
            <div className="text-xs font-semibold text-slate-800 leading-tight">
              {user ? `${user.firstName} ${user.lastName}` : 'Administrator'}
            </div>
            <div className="text-[10px] text-sky-600 font-medium">{user?.role || 'ADMIN'}</div>
          </div>
        </div>
      </div>
    </header>
  );
}

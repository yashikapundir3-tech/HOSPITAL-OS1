'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Box,
  BarChart3,
  Users,
  Compass,
  CalendarCheck,
  ListOrdered,
  Stethoscope,
  HeartPulse,
  UserCog,
  BedDouble,
  FlaskConical,
  Pill,
  CreditCard,
  Building2,
  ScrollText,
} from 'lucide-react';

const navItems = [
  { name: 'Command Center', href: '/', icon: LayoutDashboard, badge: 'Live' },
  { name: 'Digital Twin', href: '/digital-twin', icon: Box, badge: '3D/Levels' },
  { name: 'Operational Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Patient Management', href: '/patients', icon: Users },
  { name: 'Patient Journey', href: '/patient-journey', icon: Compass },
  { name: 'Appointments', href: '/appointments', icon: CalendarCheck },
  { name: 'Queue Management', href: '/queues', icon: ListOrdered },
  { name: 'Doctors', href: '/doctors', icon: Stethoscope },
  { name: 'Nurses', href: '/nurses', icon: HeartPulse },
  { name: 'Hospital Staff', href: '/staff', icon: UserCog },
  { name: 'Beds & Admissions', href: '/beds', icon: BedDouble },
  { name: 'Laboratory & Tests', href: '/laboratory', icon: FlaskConical },
  { name: 'Pharmacy & Stock', href: '/pharmacy', icon: Pill },
  { name: 'Billing & Payments', href: '/billing', icon: CreditCard },
  { name: 'Departments', href: '/departments', icon: Building2 },
  { name: 'Audit Logs', href: '/audit-logs', icon: ScrollText },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-[calc(100vh-4rem)] flex flex-col justify-between shrink-0 shadow-xl">
      <div className="py-4 px-3 space-y-1">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Hospital Operations
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sky-600 text-white font-semibold shadow-md shadow-sky-600/30'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      isActive ? 'bg-sky-700 text-white' : 'bg-slate-800 text-sky-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-semibold text-slate-200">Connected to PostgreSQL</span>
        </div>
        <div className="mt-1 text-slate-400 text-[10px]">Database: hospital_analytics</div>
      </div>
    </aside>
  );
}

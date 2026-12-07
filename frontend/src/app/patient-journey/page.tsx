'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { fetchApi } from '@/lib/api';
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils';
import {
  Compass,
  UserCheck,
  CalendarCheck,
  Clock,
  Stethoscope,
  FlaskConical,
  Pill,
  CreditCard,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
} from 'lucide-react';

function PatientJourneyContent() {
  const searchParams = useSearchParams();
  const paramPatientId = searchParams.get('patientId');

  const [patients, setPatients] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [journey, setJourney] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchApi('/api/patients?limit=25')
      .then((res) => {
        setPatients(res.data);
        if (paramPatientId) {
          setSelectedPatientId(paramPatientId);
        } else if (res.data.length > 0) {
          setSelectedPatientId(res.data[0].id);
        }
      })
      .catch((e) => console.error(e));
  }, [paramPatientId]);

  useEffect(() => {
    if (selectedPatientId) {
      setLoading(true);
      fetchApi(`/api/encounters/patient-journey/${selectedPatientId}`)
        .then((data) => {
          setJourney(data);
          // Expand latest milestones by default
          const exp: Record<string, boolean> = {};
          if (data.journeyMilestones) {
            data.journeyMilestones.forEach((m: any) => {
              exp[m.id] = true;
            });
          }
          setExpandedMilestones(exp);
        })
        .catch((e) => console.error(e))
        .finally(() => setLoading(false));
    }
  }, [selectedPatientId]);

  const toggleExpand = (id: string) => {
    setExpandedMilestones((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getStageIcon = (stage: string) => {
    switch (stage) {
      case 'REGISTRATION':
        return <UserCheck className="w-4 h-4 text-blue-600" />;
      case 'APPOINTMENT':
        return <CalendarCheck className="w-4 h-4 text-purple-600" />;
      case 'QUEUE':
        return <Clock className="w-4 h-4 text-amber-600" />;
      case 'CONSULTATION':
        return <Stethoscope className="w-4 h-4 text-emerald-600" />;
      case 'LABORATORY':
        return <FlaskConical className="w-4 h-4 text-cyan-600" />;
      case 'PRESCRIPTION':
        return <Pill className="w-4 h-4 text-indigo-600" />;
      case 'BILLING':
        return <CreditCard className="w-4 h-4 text-teal-600" />;
      case 'ADMISSION':
      case 'DISCHARGE':
        return <BedDouble className="w-4 h-4 text-rose-600" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center space-x-2">
            <Compass className="w-6 h-6 text-sky-600" />
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Complete Patient Journey</h1>
            <span className="text-xs bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full font-bold">
              End-to-End Clinical Flow
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Chronological audit trail of patient lifecycle: Registration → Triage → Consultation → Labs → Rx → Billing → Inpatient / Discharge.
          </p>
        </div>

        {/* Patient Dropdown Selector */}
        <div className="flex items-center space-x-2">
          <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">Select Patient:</label>
          <select
            value={selectedPatientId}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.mrn} — {p.firstName} {p.lastName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Patient Journey Card & Timeline */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-600" />
          Reconstructing patient journey from PostgreSQL logs...
        </div>
      ) : journey ? (
        <div className="space-y-6">
          {/* Patient Overview Strip */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-md shadow-sky-600/20">
                {journey.patient.name[0]}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-lg font-black text-slate-900">{journey.patient.name}</h2>
                  <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded font-bold text-slate-700">
                    {journey.patient.mrn}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {journey.patient.gender} • DOB: {formatDate(journey.patient.dateOfBirth)} • Blood Group: {journey.patient.bloodGroup || 'N/A'} • Phone: {journey.patient.phone}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Current Status:</span>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-xs border border-emerald-200">
                {journey.currentStatus}
              </span>
            </div>
          </div>

          {/* Chronological Milestones Timeline */}
          <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-6 flex items-center space-x-2">
              <span>Patient Journey Events</span>
              <span className="text-xs font-semibold bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full">
                {journey.journeyMilestones?.length || 0} Milestones Logged
              </span>
            </h3>

            <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-6">
              {journey.journeyMilestones?.map((milestone: any, index: number) => {
                const isExpanded = expandedMilestones[milestone.id];
                return (
                  <div key={milestone.id} className="relative group">
                    {/* Node Dot */}
                    <div className="absolute -left-[35px] top-1.5 w-6 h-6 rounded-full bg-white border-2 border-sky-600 flex items-center justify-center shadow-sm">
                      <div className="w-2 h-2 rounded-full bg-sky-600" />
                    </div>

                    {/* Milestone Card */}
                    <div className="bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 p-4 transition-all">
                      <div
                        onClick={() => toggleExpand(milestone.id)}
                        className="flex items-center justify-between cursor-pointer"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-white rounded-lg border border-slate-200 shadow-xs">
                            {getStageIcon(milestone.stage)}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                {milestone.stage}
                              </span>
                              <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-semibold">
                                {milestone.status}
                              </span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 mt-0.5">{milestone.title}</h4>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <span className="text-xs text-slate-500 font-mono">
                            {formatDateTime(milestone.timestamp)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {/* Expanded Details */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700">
                          <p className="font-medium text-slate-800">{milestone.description}</p>

                          {/* Render Specific Metadata */}
                          {milestone.stage === 'CONSULTATION' && milestone.metadata?.records?.length > 0 && (
                            <div className="mt-2 bg-white p-3 rounded-lg border border-slate-200">
                              <div className="font-bold text-[11px] text-slate-800 mb-1">Vitals & Clinical Observation:</div>
                              <div className="text-[11px] text-slate-600">
                                Plan: {milestone.metadata.records[0].treatmentPlan}
                              </div>
                            </div>
                          )}

                          {milestone.stage === 'PRESCRIPTION' && Array.isArray(milestone.metadata?.items) && (
                            <div className="mt-2 bg-white p-3 rounded-lg border border-slate-200">
                              <div className="font-bold text-[11px] text-slate-800 mb-1">Prescribed Medicines:</div>
                              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-600">
                                {milestone.metadata.items.map((item: any, i: number) => (
                                  <li key={i}>
                                    <span className="font-semibold text-slate-800">{item.name}</span> — {item.dosage} ({item.frequency}) for {item.days} days
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {milestone.stage === 'LABORATORY' && milestone.metadata?.reports?.length > 0 && (
                            <div className="mt-2 bg-white p-3 rounded-lg border border-slate-200">
                              <div className="font-bold text-[11px] text-slate-800 mb-1">Verified Lab Results:</div>
                              <div className="text-[11px] text-slate-600">
                                {milestone.metadata.reports[0].testName} — Status: {milestone.metadata.reports[0].status}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function PatientJourneyPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          Loading Patient Journey...
        </div>
      }
    >
      <PatientJourneyContent />
    </Suspense>
  );
}

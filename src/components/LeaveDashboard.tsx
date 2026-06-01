'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Plus,
  Check,
  X,
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  FileText,
  Loader2,
  CalendarDays,
  Info
} from 'lucide-react';
import { LeaveRequest } from '@/types';

export default function LeaveDashboard() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'dashboard';

  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [employeeName, setEmployeeName] = useState('');
  const [leaveType, setLeaveType] = useState('Annual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Filter & Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Action loading state (tracks which leave ID is currently being updated)
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date());

  // Fetch leaves
  const fetchLeaves = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/leaves');
      if (!res.ok) throw new Error('Failed to fetch leave requests');
      const data = await res.json();
      setLeaves(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitSuccess(false);

    // Validation
    if (!employeeName.trim()) {
      setFormError('Employee name is required');
      return;
    }
    if (!startDate || !endDate) {
      setFormError('Start and end dates are required');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      setFormError('End date cannot be before start date');
      return;
    }

    if (!reason.trim()) {
      setFormError('Reason is required');
      return;
    }
    if (reason.trim().length < 5) {
      setFormError('Reason must be at least 5 characters long');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeName: employeeName.trim(),
          leaveType,
          startDate,
          endDate,
          reason: reason.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to submit leave request');
      }

      // Reset form
      setEmployeeName('');
      setLeaveType('Annual');
      setStartDate('');
      setEndDate('');
      setReason('');
      setSubmitSuccess(true);
      
      // Refresh list
      await fetchLeaves();

      // Clear success message after 3 seconds
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err: any) {
      setFormError(err.message || 'Failed to submit request');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle status update
  const handleStatusUpdate = async (id: number, status: 'Approved' | 'Rejected') => {
    try {
      setUpdatingId(id);
      const res = await fetch('/api/leaves', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update status');
      }

      // Update local state
      setLeaves((prev) =>
        prev.map((leave) => (leave.id === id ? { ...leave, status } : leave))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  // Calculate counts
  const totalRequests = leaves.length;
  const pendingRequests = leaves.filter((l) => l.status === 'Pending').length;
  const approvedRequests = leaves.filter((l) => l.status === 'Approved').length;
  const rejectedRequests = leaves.filter((l) => l.status === 'Rejected').length;

  // Filtered leaves
  const filteredLeaves = leaves.filter((leave) => {
    const matchesSearch = leave.employeeName
      .toLowerCase()
      .includes(searchTerm.toLowerCase()) ||
      leave.reason.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || leave.status === statusFilter;
    const matchesType = typeFilter === 'All' || leave.leaveType === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  });

  // Helper to calculate days
  const getDaysCount = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Check if a specific date is within a leave request range
  const getLeavesForDate = (day: number) => {
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    checkDate.setHours(0, 0, 0, 0);

    return leaves.filter((leave) => {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(0, 0, 0, 0);
      return checkDate >= start && checkDate <= end;
    });
  };

  // Analytics calculations
  const leaveTypeCounts = leaves.reduce((acc: Record<string, number>, leave) => {
    acc[leave.leaveType] = (acc[leave.leaveType] || 0) + 1;
    return acc;
  }, {});

  const leaveTypePercentages = Object.entries(leaveTypeCounts).map(([type, count]) => ({
    type,
    count,
    percentage: totalRequests > 0 ? Math.round((count / totalRequests) * 100) : 0,
  }));

  const averageDuration = totalRequests > 0
    ? (leaves.reduce((sum, leave) => sum + getDaysCount(leave.startDate, leave.endDate), 0) / totalRequests).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Requests */}
        <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Requests</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{isLoading ? '...' : totalRequests}</h3>
            </div>
            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
              <FileText className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-xs text-muted-foreground">
            <span className="font-medium text-blue-600 dark:text-blue-400 mr-1">All time</span>
            submitted requests
          </div>
        </div>

        {/* Pending */}
        <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pending Approval</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{isLoading ? '...' : pendingRequests}</h3>
            </div>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-500">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-xs text-muted-foreground">
            {pendingRequests > 0 ? (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-500 font-medium animate-pulse">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500"></span>
                Requires action
              </span>
            ) : (
              <span className="text-muted-foreground">All caught up!</span>
            )}
          </div>
        </div>

        {/* Approved */}
        <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Approved</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{isLoading ? '...' : approvedRequests}</h3>
            </div>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-xs text-muted-foreground">
            <span className="font-medium text-emerald-600 dark:text-emerald-400 mr-1">
              {totalRequests > 0 ? Math.round((approvedRequests / totalRequests) * 100) : 0}%
            </span>
            approval rate
          </div>
        </div>

        {/* Rejected */}
        <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Rejected</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{isLoading ? '...' : rejectedRequests}</h3>
            </div>
            <div className="rounded-lg bg-rose-500/10 p-2 text-rose-600 dark:text-rose-400">
              <XCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-center text-xs text-muted-foreground">
            <span className="font-medium text-rose-600 dark:text-rose-400 mr-1">
              {totalRequests > 0 ? Math.round((rejectedRequests / totalRequests) * 100) : 0}%
            </span>
            rejection rate
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border bg-card">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading leave data...</p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
          <h3 className="mt-2 text-lg font-semibold text-destructive">Error Loading Data</h3>
          <p className="mt-1 text-sm text-muted-foreground">{error}</p>
          <button
            onClick={fetchLeaves}
            className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : activeTab === 'dashboard' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Apply for Leave Form */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border bg-card shadow-sm sticky top-24">
              <div className="border-b p-4">
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  Apply for Leave
                </h2>
                <p className="text-xs text-muted-foreground mt-1">Submit a new leave request for approval.</p>
              </div>
              <form onSubmit={handleSubmit} className="p-4 space-y-4">
                {formError && (
                  <div className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {submitSuccess && (
                  <div className="rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>Leave request submitted successfully!</span>
                  </div>
                )}

                <div>
                  <label htmlFor="employeeName" className="block text-xs font-medium text-muted-foreground mb-1">
                    Employee Name *
                  </label>
                  <input
                    type="text"
                    id="employeeName"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="leaveType" className="block text-xs font-medium text-muted-foreground mb-1">
                    Leave Type *
                  </label>
                  <select
                    id="leaveType"
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="Annual">Annual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Casual">Casual Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="startDate" className="block text-xs font-medium text-muted-foreground mb-1">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      id="startDate"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="endDate" className="block text-xs font-medium text-muted-foreground mb-1">
                      End Date *
                    </label>
                    <input
                      type="date"
                      id="endDate"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reason" className="block text-xs font-medium text-muted-foreground mb-1">
                    Reason *
                  </label>
                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Please provide a brief reason for your leave request..."
                    rows={3}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Request'
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Leave Requests Table */}
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border bg-card shadow-sm">
              {/* Filters Header */}
              <div className="p-4 border-b flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-semibold text-foreground">Leave Requests</h2>
                
                <div className="flex flex-wrap items-center gap-2">
                  {/* Search */}
                  <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search employee..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-1.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>

                  {/* Status Filter */}
                  <div className="relative">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-md border border-input bg-background px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Pending">Pending</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  {/* Type Filter */}
                  <div className="relative">
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="rounded-md border border-input bg-background px-3 py-1.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="All">All Types</option>
                      <option value="Annual">Annual</option>
                      <option value="Sick">Sick</option>
                      <option value="Casual">Casual</option>
                      <option value="Unpaid">Unpaid</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                {filteredLeaves.length === 0 ? (
                  <div className="p-8 text-center">
                    <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
                    <h3 className="mt-2 text-sm font-semibold text-foreground">No requests found</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Try adjusting your search or filter criteria.
                    </p>
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        <th className="p-4">Employee</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4">Reason</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredLeaves.map((leave) => {
                        const days = getDaysCount(leave.startDate, leave.endDate);
                        return (
                          <tr key={leave.id} className="hover:bg-muted/30 transition-colors">
                            <td className="p-4 font-medium text-foreground">{leave.employeeName}</td>
                            <td className="p-4">
                              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                leave.leaveType === 'Annual' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400' :
                                leave.leaveType === 'Sick' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400' :
                                leave.leaveType === 'Casual' ? 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-400' :
                                'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                              }`}>
                                {leave.leaveType}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="text-xs text-foreground">
                                {leave.startDate} to {leave.endDate}
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5">
                                {days} {days === 1 ? 'day' : 'days'}
                              </div>
                            </td>
                            <td className="p-4 max-w-[200px] truncate" title={leave.reason}>
                              {leave.reason}
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                leave.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400' :
                                leave.status === 'Rejected' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400' :
                                'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                              }`}>
                                {leave.status === 'Pending' && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                )}
                                {leave.status}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {leave.status === 'Pending' ? (
                                  <>
                                    <button
                                      onClick={() => handleStatusUpdate(leave.id, 'Approved')}
                                      disabled={updatingId !== null}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-400 dark:hover:bg-emerald-950/50 transition-colors"
                                      title="Approve"
                                    >
                                      {updatingId === leave.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Check className="h-4 w-4" />
                                      )}
                                    </button>
                                    <button
                                      onClick={() => handleStatusUpdate(leave.id, 'Rejected')}
                                      disabled={updatingId !== null}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/50 transition-colors"
                                      title="Reject"
                                    >
                                      {updatingId === leave.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <X className="h-4 w-4" />
                                      )}
                                    </button>
                                  </>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">
                                    Processed
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'calendar' ? (
        <div className="rounded-xl border bg-card shadow-sm p-6">
          {/* Calendar Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Leave Calendar
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Visual timeline of scheduled leaves and team availability.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevMonth}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground hover:bg-accent transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold min-w-[120px] text-center">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </span>
              <button
                onClick={handleNextMonth}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-foreground hover:bg-accent transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden border">
            {/* Weekday Headers */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="bg-muted/50 py-2 text-center text-xs font-semibold text-muted-foreground">
                {day}
              </div>
            ))}

            {/* Empty cells before first day */}
            {Array.from({ length: getFirstDayOfMonth(currentDate) }).map((_, i) => (
              <div key={`empty-${i}`} className="bg-background min-h-[100px] p-2 text-muted-foreground/30" />
            ))}

            {/* Days of the month */}
            {Array.from({ length: getDaysInMonth(currentDate) }).map((_, i) => {
              const day = i + 1;
              const dayLeaves = getLeavesForDate(day);
              const isToday =
                new Date().getDate() === day &&
                new Date().getMonth() === currentDate.getMonth() &&
                new Date().getFullYear() === currentDate.getFullYear();

              return (
                <div
                  key={`day-${day}`}
                  className={`bg-background min-h-[100px] p-2 border-t border-r flex flex-col gap-1 transition-colors hover:bg-muted/10 ${
                    isToday ? 'ring-2 ring-primary ring-inset' : ''
                  }`}
                >
                  <span className={`text-xs font-semibold ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>
                    {day}
                  </span>
                  <div className="flex-1 overflow-y-auto space-y-1 max-h-[80px]">
                    {dayLeaves.map((leave) => (
                      <div
                        key={leave.id}
                        className={`text-[10px] px-1.5 py-0.5 rounded truncate font-medium ${
                          leave.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50'
                            : leave.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50'
                            : 'bg-amber-50 text-amber-700 border border-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50'
                        }`}
                        title={`${leave.employeeName} (${leave.leaveType}): ${leave.reason}`}
                      >
                        {leave.employeeName}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Analytics View */
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Leave Type Breakdown */}
          <div className="rounded-xl border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
              <TrendingUp className="h-5 w-5 text-primary" />
              Leave Type Breakdown
            </h2>
            <div className="space-y-4">
              {leaveTypePercentages.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No data available</p>
              ) : (
                leaveTypePercentages.map(({ type, count, percentage }) => (
                  <div key={type} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{type} Leave</span>
                      <span className="text-muted-foreground">
                        {count} {count === 1 ? 'request' : 'requests'} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          type === 'Annual' ? 'bg-blue-500' :
                          type === 'Sick' ? 'bg-rose-500' :
                          type === 'Casual' ? 'bg-purple-500' :
                          'bg-amber-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Key Metrics */}
          <div className="rounded-xl border bg-card p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
                <Info className="h-5 w-5 text-primary" />
                Key Metrics & Insights
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg. Leave Duration</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{averageDuration} Days</p>
                  <p className="text-[10px] text-muted-foreground mt-1">Per requested leave</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Most Requested Type</p>
                  <p className="mt-1 text-lg font-bold text-foreground">
                    {leaveTypePercentages.length > 0
                      ? leaveTypePercentages.reduce((max, curr) => (curr.count > max.count ? curr : max)).type
                      : 'N/A'}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">Based on total requests</p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t pt-4">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Quick Tips for HR
              </h3>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
                <li>Ensure team coverage before approving overlapping leaves in the Calendar view.</li>
                <li>Encourage employees to submit sick leave requests as soon as possible.</li>
                <li>Review the Unpaid leave requests carefully to ensure compliance with company policy.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
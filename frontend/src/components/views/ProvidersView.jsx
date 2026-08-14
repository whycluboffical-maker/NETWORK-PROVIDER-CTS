import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  Award,
  TrendingUp,
  AlertTriangle,
  FileCheck,
  X,
  Eye,
  Star,
} from 'lucide-react';

import { getProviders, getProvider } from '../../api/providersApi';
import StatusBadge from '../common/StatusBadge';

function getAccessBand(value) {
  const minutes = Number.parseInt(
    String(value).match(/\d+/)?.[0] || '999',
    10
  );

  if (minutes <= 30) {
    return {
      label: `≤30 min (${minutes} min)`,
      short: 'Within Target',
      className: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      dot: 'bg-emerald-500',
    };
  }

  if (minutes <= 45) {
    return {
      label: `31–45 min (${minutes} min)`,
      short: 'Moderate',
      className: 'text-amber-700 bg-amber-50 border-amber-200',
      dot: 'bg-amber-500',
    };
  }

  return {
    label: `>45 min (${minutes} min)`,
    short: 'Over Target',
    className: 'text-red-700 bg-red-50 border-red-200',
    dot: 'bg-red-500',
  };
}

// Show exact counts below 1,000 — abbreviating them to "K" rounds small
// filtered result sets down to a misleading "0K".
function formatCount(value) {
  const n = Number(value) || 0;
  if (n < 1000) return n.toLocaleString();
  return `${(n / 1000).toFixed(1)}K`;
}

export default function ProvidersView({ initialSearch = '' }) {
  // =========================================================
  // BACKEND STATE
  // =========================================================

  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // =========================================================
  // UI STATE
  // =========================================================

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [locationFilter, setLocationFilter] = useState('All');
  const [specialtyFilter, setSpecialtyFilter] = useState('All');
  const [qualityFilter, setQualityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedProvider, setSelectedProvider] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // =========================================================
  // UPDATE SEARCH FROM PARENT
  // =========================================================

  useEffect(() => {
    setSearchTerm(initialSearch);
    setCurrentPage(1);
  }, [initialSearch]);

  // =========================================================
  // RESET PAGE WHEN FILTERS CHANGE
  // =========================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, locationFilter, specialtyFilter, qualityFilter, statusFilter]);

  // =========================================================
  // LOAD PROVIDERS FROM NESTJS
  // =========================================================

  const loadProvidersData = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getProviders();

      const normalizedProviders = data.map((provider) => ({
        ...provider,

        // Fields expected by the existing UI - normalize API field names
        npi: provider.npi ?? provider.id,
        tier: provider.tier ?? 'Standard',
        location: provider.location ?? 'Unknown',
        utilization: provider.utilization ?? 'N/A',
        accessDriveTime: provider.accessDriveTime ?? provider.accessdrivetime ?? 'N/A',
        status: provider.status ?? 'Active',
        monthlyCost: provider.monthlyCost ?? provider.monthlycost ?? 'N/A',
        qualityScore: provider.qualityScore ?? provider.qualityscore ?? 0,
        reason:
          provider.reason ??
          'No optimization rationale available from backend.',
        recommendation: provider.recommendation ?? 'Retain',
      }));

      setProviders(normalizedProviders);
    } catch (err) {
      console.error('Failed to load providers:', err);
      setError('Failed to load providers from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProvidersData();
  }, []);

  // =========================================================
  // LOAD INDIVIDUAL PROVIDER DETAILS
  // =========================================================

  const handleViewProvider = async (provider) => {
    try {
      // Show existing provider data immediately
      setSelectedProvider(provider);

      // Fetch full details from backend
      const data = await getProvider(provider.id);

      setSelectedProvider((current) => ({
        ...current,
        ...data,

        npi: data.npi ?? current?.npi ?? data.id,
        tier: data.tier ?? current?.tier ?? 'Standard',
        location: data.location ?? current?.location ?? 'Unknown',
        utilization: data.utilization ?? current?.utilization ?? 'N/A',
        accessDriveTime:
          data.accessDriveTime ?? current?.accessDriveTime ?? 'N/A',
        status: data.status ?? current?.status ?? 'Active',
        monthlyCost: data.monthlyCost ?? current?.monthlyCost ?? 'N/A',
        reason:
          data.reason ??
          current?.reason ??
          'No optimization rationale available from backend.',
        recommendation:
          data.recommendation ?? current?.recommendation ?? 'Retain',
      }));
    } catch (err) {
      console.error('Failed to load provider details:', err);
    }
  };

  // =========================================================
  // EXTRACT UNIQUE VALUES FROM PROVIDERS FOR FILTERS
  // =========================================================

  const uniqueLocations = [...new Set(providers.map(p => String(p.location ?? '').trim()).filter(Boolean))].sort();
  const uniqueSpecialties = [...new Set(providers.map(p => String(p.specialty ?? '').trim()).filter(Boolean))].sort();
  const uniqueStatuses = [...new Set(providers.map(p => String(p.status ?? '').trim()).filter(Boolean))].sort();

  // =========================================================
  // FILTER LOGIC
  // =========================================================

  const filteredProviders = providers.filter((p) => {
    const name = String(p.name ?? '').toLowerCase();
    const specialty = String(p.specialty ?? '').toLowerCase();
    const location = String(p.location ?? '').toLowerCase();
    const npi = String(p.npi ?? '').toLowerCase();

    const search = searchTerm.toLowerCase();

    const matchesSearch =
      name.includes(search) ||
      specialty.includes(search) ||
      location.includes(search) ||
      npi.includes(search);

    const matchesLocation =
      locationFilter === 'All' ||
      String(p.location ?? '').includes(locationFilter);

    const matchesSpecialty =
      specialtyFilter === 'All' ||
      p.specialty === specialtyFilter;

    const matchesStatus =
      statusFilter === 'All' ||
      p.status === statusFilter;

    const qualityScore = Number(p.qualityScore ?? 0);

    const matchesQuality =
      qualityFilter === 'All' ||
      (qualityFilter === 'High' && qualityScore >= 4.5) ||
      (qualityFilter === 'Medium' &&
        qualityScore >= 4.0 &&
        qualityScore < 4.5) ||
      (qualityFilter === 'Low' && qualityScore < 4.0);

    return (
      matchesSearch &&
      matchesLocation &&
      matchesSpecialty &&
      matchesStatus &&
      matchesQuality
    );
  });

  // =========================================================
  // KPI CALCULATIONS (Based on Filtered Results)
  // =========================================================

  const totalProviders = filteredProviders.length;

  const highQualityCount = filteredProviders.filter(
    (p) => Number(p.qualityScore ?? 0) >= 4.2
  ).length;

  const highUtilizationCount = filteredProviders.filter((p) => {
    const value = Number.parseInt(
      String(p.utilization ?? '').replace('%', ''),
      10
    );

    return !Number.isNaN(value) && value >= 75;
  }).length;

  // Utilization is servicesPerBeneficiary as a percentage, which is not a
  // 0-100 capacity scale (the network minimum is already above 90%), so a
  // fixed "< 35%" threshold never matches. Define low utilization relative
  // to the current filtered set: its bottom quartile.
  const utilizationValues = filteredProviders
    .map((p) => Number.parseInt(String(p.utilization ?? '').replace('%', ''), 10))
    .filter((v) => !Number.isNaN(v))
    .sort((a, b) => a - b);
  const lowUtilizationThreshold = utilizationValues.length
    ? utilizationValues[Math.floor(utilizationValues.length * 0.25)]
    : 0;
  const lowUtilizationCount = filteredProviders.filter((p) => {
    const value = Number.parseInt(String(p.utilization ?? '').replace('%', ''), 10);
    return !Number.isNaN(value) && value <= lowUtilizationThreshold;
  }).length;

  // The ML pipeline labels providers 'Retain' / 'Review' / 'Gap Risk';
  // there is no 'Under Review' status, so match the real value.
  const underReviewCount = filteredProviders.filter(
    (p) => p.status === 'Review' || p.status === 'Gap Risk'
  ).length;

  // Quality is null for providers with no matched hospital rating. Averaging
  // those in as 0 understates the real average, so exclude them.
  const ratedProviders = filteredProviders.filter(
    (p) => p.qualityScore !== null && p.qualityScore !== undefined && p.qualityScore !== '' && Number(p.qualityScore) > 0
  );
  const avgQualityScore = ratedProviders.length > 0
    ? (ratedProviders.reduce((sum, p) => sum + Number(p.qualityScore), 0) / ratedProviders.length).toFixed(1)
    : 'N/A';

  // =========================================================
  // LOADING STATE
  // =========================================================

  if (loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-bold text-slate-800">
            Loading providers...
          </div>

          <div className="text-xs text-slate-400 mt-1">
            Fetching provider data from NestJS backend
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // ERROR STATE
  // =========================================================

  if (error) {
    return (
      <div className="min-h-[400px] flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <div className="text-red-700 font-bold">
            {error}
          </div>

          <div className="text-xs text-red-500 mt-2">
            Check that the NestJS backend is running on port 3000.
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="space-y-6 pb-12">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Provider Directory
        </h2>

        <p className="text-xs text-slate-500 mt-1">
          Manage, audit, and analyze active, under-review, and proposed network healthcare providers.
        </p>
      </div>

      {/* =====================================================
          KPI CARDS
      ===================================================== */}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">

        {/* Total Providers */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 card-shadow">
          <div className="text-xs font-semibold text-slate-500 uppercase">
            Filtered Providers
          </div>

          <div className="text-2xl font-extrabold text-slate-900 mt-1">
            {formatCount(totalProviders)}
          </div>

          <div className="text-[11px] text-slate-400 mt-0.5">
            Based on filters applied
          </div>
        </div>

        {/* High Quality */}
        <div className="bg-white p-4 rounded-xl border border-emerald-200 card-shadow bg-emerald-50/20">
          <div className="text-xs font-semibold text-emerald-700 uppercase flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            High Quality
          </div>

          <div className="text-2xl font-extrabold text-emerald-800 mt-1">
            {formatCount(highQualityCount)}
          </div>

          <div className="text-[11px] text-emerald-600 mt-0.5">
            Condition: Quality Score
          </div>
          <div className="text-[10px] text-emerald-500 font-semibold">
            ≥ 4.2/5
          </div>
        </div>

        {/* Low Utilization */}
        <div className="bg-white p-4 rounded-xl border border-amber-200 card-shadow bg-amber-50/20">
          <div className="text-xs font-semibold text-amber-700 uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Low Utilization
          </div>

          <div className="text-2xl font-extrabold text-amber-800 mt-1">
            {formatCount(lowUtilizationCount)}
          </div>

          <div className="text-[11px] text-amber-600 mt-0.5">
            Condition: Utilization
          </div>
          <div className="text-[10px] text-amber-500 font-semibold">
            Bottom 25%
          </div>
        </div>

        {/* Under Review */}
        <div className="bg-white p-4 rounded-xl border border-red-200 card-shadow bg-red-50/20">
          <div className="text-xs font-semibold text-red-700 uppercase flex items-center gap-1">
            <FileCheck className="w-3.5 h-3.5" />
            Under Review
          </div>

          <div className="text-2xl font-extrabold text-red-800 mt-1">
            {formatCount(underReviewCount)}
          </div>

          <div className="text-[11px] text-red-600 mt-0.5">
            Condition: ML Status
          </div>
          <div className="text-[10px] text-red-500 font-semibold">
            Review or Gap Risk
          </div>
        </div>

        {/* Average Quality Score */}
        <div className="bg-white p-4 rounded-xl border border-purple-200 card-shadow bg-purple-50/20">
          <div className="text-xs font-semibold text-purple-700 uppercase flex items-center gap-1">
            <Star className="w-3.5 h-3.5" />
            Avg Quality
          </div>

          <div className="text-2xl font-extrabold text-purple-800 mt-1">
            {avgQualityScore}
          </div>

          <div className="text-[11px] text-purple-600 mt-0.5">
            Condition: Average
          </div>
          <div className="text-[10px] text-purple-500 font-semibold">
            Out of 5.0
          </div>
        </div>
      </div>

      {/* =====================================================
          FILTER
      ===================================================== */}

      <div className="relative flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 card-shadow">

        <div>
          <div className="text-xs font-bold text-slate-700">
            Provider Directory
          </div>

          <div className="text-[10px] text-slate-400 mt-0.5">
            Use filters only when needed
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFilterOpen((value) => !value)}
          title="Open provider filters"
          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
            filterOpen
              ? 'bg-blue-50 border-blue-300 text-blue-700'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
          }`}
        >
          <Filter className="w-4 h-4" />
          Filter
        </button>

        {filterOpen && (
          <div className="absolute right-3 top-14 z-40 w-[min(820px,calc(100vw-48px))] bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 animate-fadeIn">

            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">

              {/* Search */}
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search provider, NPI, facility..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              {/* Location */}
              <div>
                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="All">All Locations</option>
                  {uniqueLocations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              {/* Specialty */}
              <div>
                <select
                  value={specialtyFilter}
                  onChange={(e) => setSpecialtyFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="All">All Specialties</option>
                  {uniqueSpecialties.map(spec => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              {/* Quality */}
              <div>
                <select
                  value={qualityFilter}
                  onChange={(e) => setQualityFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="All">All Quality Scores</option>
                  <option value="High">High (≥ 4.5)</option>
                  <option value="Medium">Good (4.0 - 4.4)</option>
                  <option value="Low">Under Target (&lt; 4.0)</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  {uniqueStatuses.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

            </div>
          </div>
        )}
      </div>

      {/* =====================================================
          PROVIDER TABLE
      ===================================================== */}

      <div className="bg-white rounded-2xl border border-slate-200 card-shadow overflow-hidden">

        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">

          <div className="text-xs font-bold text-slate-700">
            Showing{' '}
            <span className="text-blue-600">
              {filteredProviders.length}
            </span>{' '}
            of {providers.length} providers
          </div>

          <div className="text-xs text-slate-400">
            Click any row to inspect recommendation rationale
          </div>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left text-xs">

            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px] tracking-wider">

              <tr>
                <th className="px-6 py-3">Provider</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Specialty</th>
                <th className="px-4 py-3">Quality Score</th>
                <th className="px-4 py-3">Utilization</th>
                <th className="px-4 py-3">Access Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">

              {filteredProviders
                .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                .map((p) => (

                <tr
                  key={p.id}
                  onClick={() => handleViewProvider(p)}
                  className="hover:bg-blue-50/50 cursor-pointer transition-colors"
                >

                  {/* Provider */}
                  <td className="px-6 py-4">
                    <div className="font-extrabold text-slate-900 text-sm">
                      {p.name}
                    </div>

                    <div className="text-[11px] text-slate-400">
                      NPI: {p.npi} • {p.tier}
                    </div>
                  </td>

                  {/* Location */}
                  <td className="px-4 py-4 text-slate-700">
                    {p.location}
                  </td>

                  {/* Specialty */}
                  <td className="px-4 py-4">
                    <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md font-semibold text-[11px]">
                      {p.specialty}
                    </span>
                  </td>

                  {/* Quality */}
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1 font-bold text-slate-900">

                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />

                      <span>
                        {p.qualityScore}
                      </span>

                      <span className="text-[10px] text-slate-400">
                        / 5
                      </span>

                    </div>
                  </td>

                  {/* Utilization */}
                  <td className="px-4 py-4 font-semibold text-slate-800">
                    {p.utilization}
                  </td>

                  {/* Access Time */}
                  <td className="px-4 py-4">

                    {(() => {
                      const access = getAccessBand(p.accessDriveTime);

                      return (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] border ${access.className}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${access.dot}`}
                          />

                          {access.label}
                        </span>
                      );
                    })()}

                  </td>

                  {/* Status */}
                  <td className="px-4 py-4">

                    <StatusBadge
                      status={p.status}
                      type={
                        p.status === 'Active'
                          ? 'success'
                          : p.status === 'Under Review'
                          ? 'danger'
                          : 'info'
                      }
                    />

                  </td>

                  {/* Action */}
                  <td className="px-6 py-4 text-right">

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewProvider(p);
                      }}
                      className="text-blue-600 hover:text-blue-800 font-bold hover:bg-blue-100/80 px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ml-auto"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>

                  </td>

                </tr>

              ))}

              {/* Empty state */}
              {filteredProviders.length === 0 && (
                <tr>
                  <td
                    colSpan="8"
                    className="px-6 py-12 text-center"
                  >
                    <div className="text-slate-500 font-bold">
                      No providers found
                    </div>

                    <div className="text-xs text-slate-400 mt-1">
                      Try changing your search or filters.
                    </div>
                  </td>
                </tr>
              )}

            </tbody>

          </table>
        </div>

        {/* Pagination Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-600 font-medium">
            Showing {(currentPage - 1) * itemsPerPage + 1} – {Math.min(currentPage * itemsPerPage, filteredProviders.length)} of {filteredProviders.length} providers
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 rounded-lg text-sm font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              ← Previous
            </button>
            <div className="text-xs text-slate-600 font-bold px-3 py-1 bg-white border border-slate-200 rounded-lg">
              Page {currentPage} of {Math.ceil(filteredProviders.length / itemsPerPage) || 1}
            </div>
            <button
              onClick={() => setCurrentPage(Math.min(Math.ceil(filteredProviders.length / itemsPerPage), currentPage + 1))}
              disabled={currentPage >= Math.ceil(filteredProviders.length / itemsPerPage)}
              className="px-3 py-1 rounded-lg text-sm font-bold bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================
          PROVIDER DETAIL MODAL
      ===================================================== */}

      {selectedProvider && (

        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fadeInOverlay"
          onClick={() => setSelectedProvider(null)}
        >

          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn space-y-4"
            onClick={(e) => e.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">

              <div>

                <span className="text-[11px] font-extrabold text-blue-600 uppercase tracking-wider">
                  Provider Profile & Optimization Audit
                </span>

                <h3 className="text-xl font-extrabold text-slate-900">
                  {selectedProvider.name}
                </h3>

                <p className="text-xs text-slate-400">
                  NPI: {selectedProvider.npi}
                </p>

              </div>

              <button
                onClick={() => setSelectedProvider(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>

            </div>

            {/* Details */}
            <div className="space-y-3 text-xs">

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">

                <div>
                  <span className="text-slate-400 font-medium">
                    Specialty:
                  </span>

                  <div className="font-bold text-slate-800">
                    {selectedProvider.specialty}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">
                    Location:
                  </span>

                  <div className="font-bold text-slate-800">
                    {selectedProvider.location}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">
                    Quality Score:
                  </span>

                  <div className="font-bold text-emerald-700">
                    {selectedProvider.qualityScore} / 5
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">
                    Monthly Cost:
                  </span>

                  <div className="font-bold text-slate-900">
                    {selectedProvider.monthlyCost}
                  </div>
                </div>

              </div>

              {/* AI Rationale */}
              <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200">

                <span className="font-bold text-blue-900 uppercase text-[10px] tracking-wider block mb-1">
                  AI Optimization Rationale
                </span>

                <p className="text-slate-700 font-medium">
                  {selectedProvider.reason}
                </p>

              </div>

              {/* Recommendation */}
              <div className="flex justify-between items-center pt-2">

                <span className="font-bold text-slate-600">
                  Action Recommendation:
                </span>

                <span
                  className={`px-3 py-1 rounded-full font-extrabold text-xs ${
                    selectedProvider.recommendation === 'Retain'
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedProvider.recommendation === 'Review'
                      ? 'bg-amber-100 text-amber-800'
                      : selectedProvider.recommendation === 'Add'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {selectedProvider.recommendation} Provider
                </span>

              </div>

            </div>

            {/* Close */}
            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">

              <button
                onClick={() => setSelectedProvider(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl"
              >
                Close
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
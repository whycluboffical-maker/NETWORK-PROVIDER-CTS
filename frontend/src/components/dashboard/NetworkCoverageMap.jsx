import React, { useState } from 'react';
import { ArrowRight, Compass, Filter, Layers, LocateFixed } from 'lucide-react';
import { coverageGapAreas, mockMapProviders } from '../../data/mockData';
import ProviderLeafletMap from './ProviderLeafletMap';

export default function NetworkCoverageMap({ onViewDetails }) {
  const [selectedGap, setSelectedGap] = useState(coverageGapAreas[0]);
  const [activeLayer, setActiveLayer] = useState('all');
  const [resetSignal, setResetSignal] = useState(0);

  const showProviders = activeLayer === 'all' || activeLayer === 'providers';
  const showGaps = activeLayer === 'all' || activeLayer === 'gaps';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 card-shadow overflow-hidden flex flex-col">
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4 bg-white">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Network Coverage Map</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            30-minute access coverage and geographic network gaps
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600" />{"<30 min"}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" />{"30–40 min"}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />{">40 min"}
          </span>
        </div>
      </div>

      <div className="relative h-[430px] w-full overflow-hidden bg-slate-100">
        <ProviderLeafletMap
          showProviders={showProviders}
          showGaps={showGaps}
          showAccessZones={false}
          selectedGap={selectedGap}
          onSelectGap={setSelectedGap}
          resetSignal={resetSignal}
          className="absolute inset-0 z-0"
        />

        <div className="absolute top-4 left-4 z-[1000] bg-white/95 backdrop-blur rounded-xl border border-slate-200 shadow-lg px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
            Network coverage
          </div>
          <div className="text-sm font-extrabold text-slate-900">
            {mockMapProviders.length} providers • {coverageGapAreas.length} coverage gaps
          </div>
        </div>

        {selectedGap && (
          <div className="absolute right-4 top-4 w-64 bg-white/95 backdrop-blur-md rounded-2xl p-4 border border-slate-200 shadow-2xl z-[1000] animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
              <div className="text-[11px] font-bold text-red-600 uppercase tracking-wider">
                Coverage Gap
              </div>
              <button
                onClick={() => setSelectedGap(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <h4 className="text-base font-extrabold text-slate-900 mb-3">
              {selectedGap.name}
            </h4>

            <div className="space-y-2 text-xs mb-4">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Members Affected</span>
                <span className="font-extrabold text-slate-900">
                  {selectedGap.membersAffected.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Avg. Travel Time</span>
                <span className="font-extrabold text-red-600">
                  {selectedGap.avgTravelTime}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Required Target</span>
                <span className="font-bold text-emerald-700">
                  {selectedGap.required}
                </span>
              </div>
            </div>

            <button
              onClick={() => onViewDetails && onViewDetails(selectedGap)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all"
            >
              View Details <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="absolute left-5 bottom-5 z-[1000] flex items-end gap-2">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden flex flex-col">
            <button
              onClick={() => setActiveLayer(activeLayer === 'all' ? 'gaps' : 'all')}
              className={`p-2.5 hover:bg-slate-50 border-b border-slate-100 ${
                activeLayer === 'gaps' ? 'text-blue-600 bg-blue-50' : 'text-slate-600'
              }`}
              title="Toggle coverage gaps"
            >
              <Filter className="w-4 h-4" />
            </button>

            <button
              onClick={() => setActiveLayer(activeLayer === 'all' ? 'providers' : 'all')}
              className={`p-2.5 hover:bg-slate-50 border-b border-slate-100 ${
                activeLayer === 'providers' ? 'text-blue-600 bg-blue-50' : 'text-slate-600'
              }`}
              title="Toggle provider layer"
            >
              <Layers className="w-4 h-4" />
            </button>

            <button
              onClick={() => setResetSignal((value) => value + 1)}
              className="p-2.5 hover:bg-slate-50 text-slate-600"
              title="Reset map"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

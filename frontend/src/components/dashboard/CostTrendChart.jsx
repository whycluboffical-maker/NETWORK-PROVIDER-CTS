import React, { useState } from 'react';
import { TrendingDown, Calendar, DollarSign, ChevronDown } from 'lucide-react';
import { monthlyCostTrend } from '../../data/mockData';

export default function CostTrendChart() {
  const [selectedMonthRange, setSelectedMonthRange] = useState('YTD (Jan - Sep)');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // SVG Chart Dimensions & Math
  const width = 600;
  const height = 220;
  const paddingLeft = 40;
  const paddingBottom = 30;
  const paddingTop = 20;
  const paddingRight = 20;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const minCost = 8.5;
  const maxCost = 11.0;

  const getX = (index) => paddingLeft + (index / (monthlyCostTrend.length - 1)) * chartWidth;
  const getY = (cost) => paddingTop + chartHeight - ((cost - minCost) / (maxCost - minCost)) * chartHeight;

  // Build SVG Path string for line and gradient fill
  const linePoints = monthlyCostTrend
    .map((item, index) => `${getX(index)},${getY(item.cost)}`)
    .join(' L ');

  const areaPath = `M ${getX(0)},${getY(minCost)} L ${linePoints} L ${getX(
    monthlyCostTrend.length - 1
  )},${getY(minCost)} Z`;

  const targetY = getY(9.2); // Budget target line

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 card-shadow p-6 flex flex-col justify-between">
      {/* Header with Monthly Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Cost Trend</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Monthly provider network spend vs target budget ($9.2M)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl font-bold border border-emerald-200">
            <TrendingDown className="w-4 h-4" />
            <span>↓ 12.5% Spend Drop Since Jan</span>
          </div>

          {/* Monthly Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedMonthRange}
              onChange={(e) => setSelectedMonthRange(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 cursor-pointer"
            >
              <option value="YTD (Jan - Sep)">Jan - Sep 2026</option>
              <option value="Q3 2026">Q3 (Jul - Sep)</option>
              <option value="Q2 2026">Q2 (Apr - Jun)</option>
              <option value="Q1 2026">Q1 (Jan - Mar)</option>
            </select>
          </div>
        </div>
      </div>

      {/* SVG Interactive Line Chart Container */}
      <div className="relative w-full overflow-hidden select-none">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          {/* Horizontal Grid lines */}
          {[9.0, 9.5, 10.0, 10.5].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text x={paddingLeft - 8} y={y + 4} textAnchor="end" className="text-[10px] fill-slate-400 font-medium">
                  ${val}M
                </text>
              </g>
            );
          })}

          {/* Target Line ($9.2M) */}
          <line
            x1={paddingLeft}
            y1={targetY}
            x2={width - paddingRight}
            y2={targetY}
            stroke="#10b981"
            strokeWidth="1.5"
            strokeDasharray="6 3"
          />
          <text x={width - paddingRight} y={targetY - 5} textAnchor="end" className="text-[9px] fill-emerald-600 font-bold">
            Target Threshold $9.2M
          </text>

          {/* Gradient Definition */}
          <defs>
            <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          <path d={areaPath} fill="url(#costGradient)" />

          {/* Main Line */}
          <path d={`M ${linePoints}`} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />

          {/* Data Circles & Hover Events */}
          {monthlyCostTrend.map((item, index) => {
            const cx = getX(index);
            const cy = getY(item.cost);
            const isHovered = hoveredPoint?.month === item.month;

            return (
              <g key={item.month} className="cursor-pointer" onMouseEnter={() => setHoveredPoint(item)} onMouseLeave={() => setHoveredPoint(null)}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 7 : 4}
                  className={`transition-all ${
                    isHovered ? 'fill-blue-600 stroke-white stroke-2' : 'fill-white stroke-blue-600 stroke-2'
                  }`}
                />

                {/* X Axis Labels */}
                <text x={cx} y={height - 8} textAnchor="middle" className={`text-[11px] ${isHovered ? 'fill-blue-600 font-bold' : 'fill-slate-500 font-medium'}`}>
                  {item.month}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Box */}
        {hoveredPoint && (
          <div
            className="absolute top-2 right-12 bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs pointer-events-none z-20 animate-fadeIn"
          >
            <div className="font-extrabold text-blue-300">{hoveredPoint.month} Spend Breakdown</div>
            <div className="text-white font-bold text-sm mt-0.5">${hoveredPoint.cost}M</div>
            <div className="text-[11px] text-slate-300 mt-1">
              Active Providers: {hoveredPoint.providers} | Access: {hoveredPoint.access}%
            </div>
          </div>
        )}
      </div>

      {/* Chart Footer info */}
      <div className="mt-2 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>Current Month Spend: <strong className="text-slate-900">$9.1M</strong></span>
        <span>Monthly Target: <strong className="text-emerald-700">$9.2M (Compliant)</strong></span>
      </div>
    </div>
  );
}

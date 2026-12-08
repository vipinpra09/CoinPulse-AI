import { Component } from 'react';
import { AlertTriangle, Clock, RefreshCw } from 'lucide-react';
import { formatTimestamp } from '../utils/format';

export function KpiSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5"
        >
          <div className="h-3.5 w-28 rounded bg-slate-200" />
          <div className="mt-3 h-7 w-36 rounded bg-slate-200" />
          <div className="mt-3 h-3 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 8 }) {
  return (
    <div className="animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 last:border-none last:pb-0">
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-4 w-20 rounded bg-slate-100" />
            <div className="h-4 w-24 rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
        <div>
          <p className="text-sm font-semibold">Unable to load data</p>
          <p className="text-sm text-red-700">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100 sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-12 text-center">
      <p className="font-heading text-base font-bold text-[#0F172A]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function FreshnessBadge({ meta, lastUpdated }) {
  const isStale = meta?.stale;
  const isCached = meta?.cached;
  const sourceLabel = meta?.sourceMode === 'cmc-pro' ? 'CMC Pro API' : 'CMC Public API';

  return (
    <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs text-[#64748B]">
      <span
        className={`h-2 w-2 rounded-full ${
          isStale ? 'bg-[#D97706]' : 'bg-[#16A34A]'
        }`}
      />
      <span className="font-medium text-[#0F172A]">{sourceLabel}</span>
      <span>•</span>
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3 w-3" />
        {formatTimestamp(lastUpdated || meta?.fetchedAt)}
      </span>
      {isStale && (
        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#D97706]">
          STALE CACHE
        </span>
      )}
      {!isStale && isCached && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
          CACHED
        </span>
      )}
    </div>
  );
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
          <h2 className="font-heading text-lg font-bold">Something went wrong</h2>
          <p className="mt-1 text-sm text-red-700">
            {this.state.error?.message || 'An unexpected rendering error occurred.'}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

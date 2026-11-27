'use client';

import Link from 'next/link';
import {
  BarChart2,
  Gauge,
  Percent,
  Bell,
  CreditCard,
  Signal,
  Rocket,
  Sparkles,
} from 'lucide-react';

interface DashboardSummaryProps {
  earnings?: number;
  dailyRepostCurrent?: number;
  dailyRepostMax?: number;
  responseRate?: number;
  pendingRequests?: number;
  requestLimit?: number;
  credits?: number;
  campaigns?: number;
  campaignLimit?: number;
  canResetResponseRate?: boolean;
  onResetResponseRate?: () => void;
}

export function DashboardSummary({
  earnings = 1,
  dailyRepostCurrent = 0,
  dailyRepostMax = 20,
  responseRate = 100,
  pendingRequests = 0,
  requestLimit = 20,
  credits = 0,
  campaigns = 0,
  campaignLimit = 2,
  canResetResponseRate = false,
  onResetResponseRate,
}: DashboardSummaryProps) {
  const repostPercentage =
    dailyRepostMax > 0 ? Math.min(100, (dailyRepostCurrent / dailyRepostMax) * 100) : 0;

  return (
    <section>
      <div className="max-w-screen-xl h-full mx-auto flex flex-col gap-y-4">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 2xl:grid-cols-2 gap-3.5">
          {/* Earnings per Repost */}
          <div className="relative rounded-2xl sc-panel-frame hover:-translate-y-0.5 transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-300">
            <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-4 flex flex-col justify-between h-full relative overflow-hidden transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 flex items-center justify-center text-[#FF5500]">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sc-text-muted)]">
                  Earnings / Repost
                </span>
              </div>
              <div className="text-2xl font-black font-mono mt-3 text-[var(--sc-text)]">
                +{earnings} <span className="text-xs font-sans font-medium text-[var(--sc-text-muted)]">credit</span>
              </div>
            </div>
          </div>

          {/* Daily Repost Limit */}
          <div className="relative rounded-2xl sc-panel-frame hover:-translate-y-0.5 transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-300">
            <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-4 flex flex-col justify-between h-full relative overflow-hidden transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 flex items-center justify-center text-[#FF5500]">
                  <Gauge className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sc-text-muted)]">
                  Daily Reposts
                </span>
              </div>
              <div className="text-2xl font-black font-mono mt-3 text-[var(--sc-text)]">
                {dailyRepostCurrent}
                <span className="text-base text-[var(--sc-text-muted)] font-normal"> / {dailyRepostMax}</span>
              </div>
              <div className="mt-2 bg-[var(--sc-subtle)] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#FF5500] to-[#FF7730] h-full transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-500 rounded-full"
                  style={{ width: `${repostPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Response Rate */}
          <div className="relative rounded-2xl sc-panel-frame hover:-translate-y-0.5 transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-300">
            <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-4 flex flex-col justify-between h-full relative overflow-hidden transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 flex items-center justify-center text-[#FF5500]">
                  <Percent className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sc-text-muted)]">
                  Response Rate
                </span>
              </div>
              <div className="flex justify-between items-baseline mt-3">
                <div className="text-2xl font-black font-mono text-[var(--sc-text)]">
                  {responseRate}%
                </div>
                <button
                  type="button"
                  disabled={!canResetResponseRate}
                  onClick={onResetResponseRate}
                  className={`text-xs font-bold uppercase tracking-wider text-[#FF5500] ${
                    canResetResponseRate
                      ? 'hover:underline cursor-pointer'
                      : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  Reset
                </button>
              </div>
              <div className="mt-2 bg-[var(--sc-subtle)] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#10B981] to-[#34D399] h-full rounded-full"
                  style={{ width: `${responseRate}%` }}
                />
              </div>
            </div>
          </div>

          {/* Pending Requests */}
          <div className="relative rounded-2xl sc-panel-frame hover:-translate-y-0.5 transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-300">
            <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-4 flex flex-col justify-between h-full relative overflow-hidden transition-colors">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#FF5500]/10 flex items-center justify-center text-[#FF5500]">
                  <Bell className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sc-text-muted)]">
                  Direct Requests
                </span>
              </div>
              <div className="text-2xl font-black font-mono mt-3 text-[var(--sc-text)]">
                {pendingRequests}
                <span className="text-base text-[var(--sc-text-muted)] font-normal"> / {requestLimit}</span>
              </div>
              <Link
                href="/user/plans"
                className="inline-block mt-1 text-xs font-bold uppercase tracking-wider text-[#FF5500] hover:underline"
              >
                Higher Limit &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Promotion Stats Card */}
        <div className="relative rounded-2xl sc-panel-frame">
          <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-5 flex flex-col gap-4 transition-colors">
            <div className="flex items-center justify-between border-b border-[var(--sc-border)] pb-3">
              <h3 className="sc-display text-sm font-black text-[var(--sc-text)] tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF5500]" />
                <span>PROMOTION STATS</span>
              </h3>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-orange-50 bg-[var(--sc-subtle)] text-orange-600 text-[var(--sc-text-muted)] border border-orange-200/60 border-[var(--sc-border)] font-bold">
                LIVE TIER
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] p-3 flex flex-col items-center">
                <div className="flex items-center gap-1.5 text-[var(--sc-text-muted)] mb-1">
                  <CreditCard className="w-4 h-4 text-[#FF5500]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">Credits</span>
                </div>
                <div className="text-2xl font-black font-mono text-[var(--sc-text)]">
                  {credits}
                </div>
                <span className="text-[10px] text-[var(--sc-text-muted)] font-medium">Available</span>
              </div>

              <div className="rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] p-3 flex flex-col items-center">
                <div className="flex items-center gap-1.5 text-[var(--sc-text-muted)] mb-1">
                  <Signal className="w-4 h-4 text-[#FF5500]" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">Campaigns</span>
                </div>
                <div className="text-2xl font-black font-mono text-[var(--sc-text)]">
                  {campaigns}
                  <span className="text-xs text-[var(--sc-text-muted)] font-normal">/{campaignLimit}</span>
                </div>
                <span className="text-[10px] text-[var(--sc-text-muted)] font-medium">Active Limit</span>
              </div>
            </div>

            <div>
              <Link
                href="/user/plans"
                className="w-full py-3 text-xs font-black tracking-wider uppercase rounded-full shadow-md shadow-[#FF5500]/25 bg-[var(--sc-action)] hover:bg-[var(--sc-action-hover)] text-white hover:scale-[1.01] transition-[background-color,border-color,color,box-shadow,transform,opacity] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Rocket className="w-4 h-4" />
                <span>Upgrade Plan & Limits</span>
              </Link>
            </div>
          </div>
        </div>

        {/* About Direct Requests Explainer Card */}
        <div className="relative rounded-2xl sc-panel-frame min-h-56 hidden 2xl:block">
          <div className="rounded-[15px] bg-[var(--sc-panel)] border border-[var(--sc-border)] dark:border-transparent p-5 h-full transition-colors">
            <h2 className="sc-display text-sm font-black text-[var(--sc-text)] tracking-wider mb-2.5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sc-action)]" />
              <span>ABOUT DIRECT REQUESTS</span>
            </h2>
            <p className="text-xs text-[var(--sc-text-muted)] leading-relaxed font-normal">
              Direct Requests allow artists to connect and collaborate directly with other creators on
              RepostChain. Instead of waiting for repost campaigns, you can manually send a request to
              another user, playlist, or curator. This feature gives you full control to choose who
              you want to network with, build relationships, and promote your tracks more strategically.
            </p>
            <p className="text-xs text-[var(--sc-text-muted)] mt-2.5 leading-relaxed font-normal">
              You can include a personal message with your Direct Request to explain why your music
              fits their audience — making your outreach authentic and effective.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  ExternalLink,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Ban,
  SquarePen,
  Repeat,
  UserPlus,
  Heart,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Music,
  Flame,
  Zap,
  Check,
  AlertCircle,
  Calendar,
  Coins,
} from 'lucide-react';
import { ArtistPageHeader } from '@/components/artist-page-header';
import { DashboardSummary } from '@/components/dashboard-summary';
import { CreateCampaignModal } from '@/components/campaigns/CreateCampaignModal';
import { CAMPAIGN_STATUS, MORPH_TYPES } from '@/lib/constants';

interface CampaignItem {
  id: string | number;
  title?: string;
  description?: string | null;
  music_type?: string;
  target_genre?: string | null;
  budget_credits: number;
  credits_spent: number;
  completed_reposts?: number;
  status?: number;
  is_featured?: number | boolean;
  is_boost?: number | boolean;
  likeable?: boolean;
  commentable?: boolean;
  created_at?: string;
  end_date?: string | null;
  followers_count?: number;
  like_count?: number;
  comment_count?: number;
  music?: {
    id?: string | number;
    title?: string;
    genre?: string | null;
    artwork_url?: string | null;
    permalink_url?: string | null;
  } | null;
}

const EDIT_GENRES = [
  'anyGenre',
  'Electronic',
  'Melodic Techno',
  'Progressive House',
  'Deep House',
  'Tech House',
  'Drum & Bass',
  'Hip-Hop & Rap',
  'House',
  'Techno',
  'Pop',
  'R&B & Soul',
  'Trap',
  'Ambient',
  'Dubstep',
  'Future Bass',
];

function formatGenreLabel(genre?: string | null): string {
  if (!genre || genre === 'anyGenre') return 'Any Genre';
  return genre;
}

export default function MyCampaignsPage() {
  const queryClient = useQueryClient();

  // Navigation, filter & pagination states
  const [activeMainTab, setActiveMainTab] = useState<'all' | 'active' | 'completed' | 'stopped'>('all');
  const [trackType, setTrackType] = useState<'all' | 'track' | 'playlist'>('all');
  const [openTrackTypeDropdown, setOpenTrackTypeDropdown] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Responsive sidebar & detail toggles
  const [showStats, setShowStats] = useState(false);
  const [expandedDetailsIds, setExpandedDetailsIds] = useState<Record<string, boolean>>({});

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [stopTarget, setStopTarget] = useState<CampaignItem | null>(null);
  const [editTarget, setEditTarget] = useState<CampaignItem | null>(null);

  // Edit form fields
  const [editTitle, setEditTitle] = useState('');
  const [editBudget, setEditBudget] = useState(50);
  const [editGenre, setEditGenre] = useState('anyGenre');
  const [editDescription, setEditDescription] = useState('');
  const [editLikeable, setEditLikeable] = useState(true);
  const [editCommentable, setEditCommentable] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  // Toast feedback state
  const [toastFeedback, setToastFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastFeedback({ type, text });
    setTimeout(() => setToastFeedback(null), 5000);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['my-campaigns'],
    queryFn: async () => {
      const res = await fetch('/api/user/campaigns?tab=mine&perPage=50');
      if (!res.ok) throw new Error('Failed to load campaigns');
      return res.json();
    },
  });

  const { data: dashData } = useQuery({
    queryKey: ['user-dashboard'],
    queryFn: async () => {
      const res = await fetch('/api/user/dashboard');
      if (!res.ok) return null;
      return res.json();
    },
  });

  const stopMutation = useMutation({
    mutationFn: async (campaignId: string | number) => {
      const res = await fetch('/api/user/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stop', campaignId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to stop campaign');
      return json;
    },
    onSuccess: (res) => {
      setStopTarget(null);
      queryClient.invalidateQueries({ queryKey: ['my-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['user-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns-feed'] });
      showToast('success', res.message || 'Campaign stopped successfully.');
    },
    onError: (err: Error) => {
      showToast('error', err.message || 'Failed to stop campaign.');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editTarget) throw new Error('No campaign selected');
      const res = await fetch('/api/user/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          campaignId: editTarget.id,
          title: editTitle,
          description: editDescription,
          targetGenre: editGenre,
          budgetCredits: editBudget,
          likeable: editLikeable,
          commentable: editCommentable,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update campaign');
      return json;
    },
    onSuccess: (res) => {
      setEditTarget(null);
      setEditError(null);
      queryClient.invalidateQueries({ queryKey: ['my-campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['user-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns-feed'] });
      showToast('success', res.message || 'Campaign updated successfully!');
    },
    onError: (err: Error) => {
      setEditError(err.message || 'Failed to update campaign.');
    },
  });

  const allCampaigns: CampaignItem[] = useMemo(() => data?.campaigns || [], [data?.campaigns]);

  // Tab counts computed across all owned campaigns
  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let stopped = 0;

    for (const c of allCampaigns) {
      if (c.status === CAMPAIGN_STATUS.OPEN || c.status === undefined) {
        active += 1;
      } else if (c.status === CAMPAIGN_STATUS.COMPLETED) {
        completed += 1;
      } else {
        stopped += 1;
      }
    }

    return {
      all: allCampaigns.length,
      active,
      completed,
      stopped,
    };
  }, [allCampaigns]);

  // Combined tab + trackType + search filter
  const filteredCampaigns = useMemo(() => {
    return allCampaigns.filter((c) => {
      if (activeMainTab === 'active' && c.status !== CAMPAIGN_STATUS.OPEN && c.status !== undefined) {
        return false;
      }
      if (activeMainTab === 'completed' && c.status !== CAMPAIGN_STATUS.COMPLETED) {
        return false;
      }
      if (
        activeMainTab === 'stopped' &&
        c.status !== CAMPAIGN_STATUS.STOP &&
        c.status !== CAMPAIGN_STATUS.CANCELLED
      ) {
        return false;
      }

      if (trackType === 'track' && c.music_type && c.music_type !== MORPH_TYPES.TRACK) {
        return false;
      }
      if (trackType === 'playlist' && c.music_type !== MORPH_TYPES.PLAYLIST) {
        return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const titleMatch = c.title?.toLowerCase().includes(q);
        const musicTitleMatch = c.music?.title?.toLowerCase().includes(q);
        const genreMatch = (c.target_genre || c.music?.genre || '').toLowerCase().includes(q);
        const descMatch = (c.description || '').toLowerCase().includes(q);
        if (!titleMatch && !musicTitleMatch && !genreMatch && !descMatch) {
          return false;
        }
      }

      return true;
    });
  }, [allCampaigns, activeMainTab, trackType, search]);

  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / perPage));
  const paginatedCampaigns = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredCampaigns.slice(start, start + perPage);
  }, [filteredCampaigns, page]);

  const openEditModal = (campaign: CampaignItem) => {
    setEditTarget(campaign);
    setEditTitle(campaign.title || campaign.music?.title || '');
    setEditBudget(Number(campaign.budget_credits || 50));
    setEditGenre(campaign.target_genre || 'anyGenre');
    setEditDescription(campaign.description || '');
    setEditLikeable(campaign.likeable ?? true);
    setEditCommentable(campaign.commentable ?? true);
    setEditError(null);
  };

  const toggleDetails = (id: string | number) => {
    const key = String(id);
    setExpandedDetailsIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const availableCredits = dashData?.kpis?.availableCredits ?? 250;
  const recentTracks = dashData?.recentTracks || [];
  const hasActiveFilters = trackType !== 'all' || search.trim().length > 0 || activeMainTab !== 'all';

  return (
    <div className="sc-dash sc-page">
      {/* ========================================================= */}
      {/* 1. EDITORIAL HERO HEADER */}
      {/* ========================================================= */}
      <ArtistPageHeader
        eyebrow="CAMPAIGN STUDIO"
        status="MY CAMPAIGNS"
        title={
          <>
            MY <span>CAMPAIGNS</span>
          </>
        }
        description="Manage your active SoundCloud repost campaigns, monitor credit usage, and track repost, follower, like, and comment growth."
      >
        <button
          type="button"
          onClick={() => setShowStats(!showStats)}
          className="2xl:hidden sc-button sc-button-secondary"
        >
          <span>{showStats ? 'Hide Stats' : 'Show Stats'}</span>
          {showStats ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <Link href="/user/campaign-management/campaigns" className="sc-button sc-button-secondary">
          <Music className="w-4 h-4 text-[#FF5500]" />
          <span>Campaign Feed</span>
        </Link>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="sc-button sc-button-primary"
        >
          <Plus className="w-4 h-4" />
          <span>Start a new campaign</span>
        </button>
      </ArtistPageHeader>

      {/* ========================================================= */}
      {/* 2. INLINE FEEDBACK TOAST */}
      {/* ========================================================= */}
      {toastFeedback && (
        <div
          className={`p-4 rounded-[var(--sc-radius-card)] flex items-center justify-between text-xs sm:text-sm font-semibold transition-all ${
            toastFeedback.type === 'success'
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastFeedback.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{toastFeedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastFeedback(null)}
            className="text-current opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. UNDERLINE TABS */}
      {/* ========================================================= */}
      <div className="border-b border-[var(--sc-border)] mb-5">
        <nav className="-mb-px flex space-x-6 sm:space-x-8 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveMainTab('all');
              setPage(1);
            }}
            className={`sc-tab pb-3 text-sm sm:text-base font-bold transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 cursor-pointer border-b-2 flex items-center gap-2 ${
              activeMainTab === 'all'
                ? 'border-[#FF5500] text-[#FF5500]'
                : 'border-transparent text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:border-[var(--sc-border)]'
            }`}
          >
            <span>All Campaigns</span>
            <span className="text-xs font-mono text-[#FF5500]">({counts.all})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMainTab('active');
              setPage(1);
            }}
            className={`sc-tab pb-3 text-sm sm:text-base font-bold transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 cursor-pointer border-b-2 flex items-center gap-2 ${
              activeMainTab === 'active'
                ? 'border-[#FF5500] text-[#FF5500]'
                : 'border-transparent text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:border-[var(--sc-border)]'
            }`}
          >
            <span>Active</span>
            <span className="text-xs font-mono text-[#FF5500]">({counts.active})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMainTab('completed');
              setPage(1);
            }}
            className={`sc-tab pb-3 text-sm sm:text-base font-bold transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 cursor-pointer border-b-2 flex items-center gap-2 ${
              activeMainTab === 'completed'
                ? 'border-[#FF5500] text-[#FF5500]'
                : 'border-transparent text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:border-[var(--sc-border)]'
            }`}
          >
            <span>Completed</span>
            <span className="text-xs font-mono text-[#FF5500]">({counts.completed})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMainTab('stopped');
              setPage(1);
            }}
            className={`sc-tab pb-3 text-sm sm:text-base font-bold transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-200 cursor-pointer border-b-2 flex items-center gap-2 ${
              activeMainTab === 'stopped'
                ? 'border-[#FF5500] text-[#FF5500]'
                : 'border-transparent text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:border-[var(--sc-border)]'
            }`}
          >
            <span>Stopped</span>
            <span className="text-xs font-mono text-[#FF5500]">({counts.stopped})</span>
          </button>
        </nav>
      </div>

      {/* Mobile/Tablet Collapsible Dashboard Summary */}
      {showStats && (
        <div className="2xl:hidden mb-6">
          <DashboardSummary
            earnings={dashData?.user?.repost_price || 1}
            dailyRepostCurrent={3}
            dailyRepostMax={20}
            responseRate={98}
            pendingRequests={dashData?.pendingRequests?.length ?? 2}
            requestLimit={20}
            credits={availableCredits}
            campaigns={counts.active}
            campaignLimit={10}
          />
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. TWO-COLUMN MAIN WORKSPACE */}
      {/* ========================================================= */}
      <section className="flex flex-col 2xl:flex-row gap-6 items-start">
        {/* Left Column: Filter Bar + Campaign List */}
        <div className="w-full min-w-0 flex-1 space-y-4">
          {/* Filter & Search Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 relative z-30 pb-1">
            {/* Track Type Filter */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setOpenTrackTypeDropdown(!openTrackTypeDropdown)}
                className="w-full sm:w-auto px-4 py-2 text-xs sm:text-sm font-semibold rounded-full border border-[var(--sc-border)] bg-[var(--sc-raised)] hover:bg-[var(--sc-hover)] text-[var(--sc-text)] flex items-center justify-between gap-2.5 transition-[background-color,border-color,color,box-shadow,transform,opacity] shadow-sm cursor-pointer"
              >
                <span className="text-[var(--sc-text-muted)] truncate">Filter by /</span>
                <span className="text-[#FF5500] capitalize font-bold">
                  {trackType === 'all' ? 'All' : `${trackType}s`}
                </span>
                <ChevronDown className="w-4 h-4 text-[var(--sc-text-muted)] shrink-0" />
              </button>

              {openTrackTypeDropdown && (
                <div className="absolute left-0 mt-2 w-52 rounded-xl shadow-xl bg-[var(--sc-raised)] border border-[var(--sc-border)] p-1.5 z-50">
                  {(['all', 'track', 'playlist'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setTrackType(type);
                        setOpenTrackTypeDropdown(false);
                        setPage(1);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg capitalize flex items-center justify-between transition-colors cursor-pointer ${
                        trackType === type
                          ? 'bg-[var(--sc-action)] text-white font-bold'
                          : 'text-[var(--sc-text-secondary)] hover:bg-[var(--sc-subtle)] hover:text-[var(--sc-text)]'
                      }`}
                    >
                      <span>{type === 'all' ? 'All Types' : `${type}s Only`}</span>
                      {trackType === type && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search Input aligned to card end */}
            <div className="relative flex-1 w-full min-w-0">
              <div className="relative flex items-center bg-[var(--sc-raised)] border border-[var(--sc-border)] focus-within:border-[#FF5500] focus-within:ring-2 focus-within:ring-[#FF5500]/20 rounded-full transition-[background-color,border-color,color,box-shadow,transform,opacity] shadow-sm">
                <Search className="w-4 h-4 absolute left-3.5 text-[var(--sc-text-muted)] pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search campaigns by title, track, genre, or note..."
                  className="sc-input w-full py-2 pl-10 pr-8 text-xs sm:text-sm font-medium text-[var(--sc-text)] bg-transparent border-0 rounded-full focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    className="absolute right-3 text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Campaign Cards List */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-[var(--sc-radius-card)] bg-[var(--sc-panel)] border border-[var(--sc-border)] animate-pulse shadow-sm"
                />
              ))}
            </div>
          ) : paginatedCampaigns.length > 0 ? (
            paginatedCampaigns.map((campaign) => {
              const isRunning =
                campaign.status === CAMPAIGN_STATUS.OPEN || campaign.status === undefined;
              const isCompleted = campaign.status === CAMPAIGN_STATUS.COMPLETED;
              const budget = Math.max(1, Number(campaign.budget_credits || 50));
              const spent = Math.max(0, Number(campaign.credits_spent || 0));
              const progressPct = Math.min(100, Math.round((spent / budget) * 100));
              const displayTitle =
                campaign.music?.title || campaign.title || 'Untitled Track Campaign';
              const isExpanded = !!expandedDetailsIds[String(campaign.id)];
              const hasDetails = Boolean(campaign.description || campaign.end_date);

              return (
                <div
                  key={campaign.id}
                  className="rounded-[var(--sc-radius-card)] bg-[var(--sc-panel)] border border-[var(--sc-border)] transition-[background-color,border-color,color,box-shadow,transform,opacity] shadow-sm hover:shadow-md overflow-hidden"
                >
                  <div className="p-4 sm:p-5 space-y-4">
                    {/* Top Info Row */}
                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                      <div className="flex gap-3.5 sm:gap-4 min-w-0">
                        <img
                          src={campaign.music?.artwork_url || '/default_img/no_img.jpg'}
                          alt={displayTitle}
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[var(--sc-border)] shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/default_img/no_img.jpg';
                          }}
                        />

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[var(--sc-text)] font-bold text-base sm:text-lg truncate max-w-full">
                              {displayTitle}
                            </h3>
                            {campaign.music?.permalink_url && (
                              <a
                                href={campaign.music.permalink_url}
                                target="_blank"
                                rel="noreferrer"
                                title="Open on SoundCloud"
                                className="text-[var(--sc-text-muted)] hover:text-[#FF5500] transition-colors shrink-0"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                            {campaign.is_featured ? (
                              <span className="bg-gradient-to-r from-[#FF5500] to-[#FF7730] text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md shadow-sm flex items-center gap-1">
                                <Flame className="w-3 h-3 fill-white" />
                                <span>FEATURED</span>
                              </span>
                            ) : null}
                            {campaign.is_boost ? (
                              <span className="bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA] text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md shadow-sm flex items-center gap-1">
                                <Zap className="w-3 h-3 fill-white" />
                                <span>BOOSTED</span>
                              </span>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-[var(--sc-text-secondary)]">
                              <Music className="w-3 h-3 text-[#FF5500] shrink-0" />
                              <span>{formatGenreLabel(campaign.target_genre || campaign.music?.genre)}</span>
                            </span>
                            {campaign.title && campaign.music?.title && campaign.title !== campaign.music.title && (
                              <span className="text-xs text-[var(--sc-text-muted)] truncate max-w-xs">
                                {campaign.title}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right Status & Action Block */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                        <div className="flex flex-col sm:items-end gap-1">
                          {isRunning ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <TrendingUp className="w-3.5 h-3.5" />
                              <span>Running</span>
                            </span>
                          ) : isCompleted ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Completed</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>
                                {campaign.status === CAMPAIGN_STATUS.CANCELLED ? 'Cancelled' : 'Stopped'}
                              </span>
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-[var(--sc-text-muted)]">
                            {campaign.created_at
                              ? new Date(campaign.created_at).toLocaleDateString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })
                              : 'Active Campaign'}
                          </span>
                        </div>

                        {isRunning && (
                          <div className="flex items-center gap-2 mt-1">
                            <button
                              type="button"
                              onClick={() => setStopTarget(campaign)}
                              className="px-3.5 py-1.5 rounded-full text-xs font-bold text-[var(--sc-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 border border-[var(--sc-border)] transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>Stop</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(campaign)}
                              className="px-3.5 py-1.5 rounded-full text-xs font-bold text-[var(--sc-text)] bg-[var(--sc-subtle)] hover:bg-[var(--sc-hover)] border border-[var(--sc-border)] transition-all flex items-center gap-1.5 cursor-pointer"
                            >
                              <SquarePen className="w-3.5 h-3.5 text-[#FF5500]" />
                              <span>Edit</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Budget Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-[var(--sc-text-muted)]">
                          Budget used:{' '}
                          <strong className="text-[var(--sc-text)]">
                            {spent.toLocaleString()}
                          </strong>{' '}
                          / {budget.toLocaleString()} credits
                        </span>
                        <span className="font-bold text-[#FF5500]">{progressPct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#FF5500] to-[#FF7730] transition-all duration-500"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Bottom Engagement Metrics & Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[var(--sc-border)]">
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-xs font-mono text-[var(--sc-text)]">
                          <Repeat className="w-3.5 h-3.5 text-[#FF5500]" />
                          <span className="font-bold">
                            {campaign.completed_reposts ?? Math.floor(spent / 5)}
                          </span>
                          <span className="text-[var(--sc-text-muted)] hidden sm:inline">Reposts</span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-xs font-mono text-[var(--sc-text)]">
                          <UserPlus className="w-3.5 h-3.5 text-[#FF5500]" />
                          <span className="font-bold">{campaign.followers_count ?? 0}</span>
                          <span className="text-[var(--sc-text-muted)] hidden sm:inline">Followers</span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-xs font-mono text-[var(--sc-text)]">
                          <Heart className="w-3.5 h-3.5 text-[#FF5500]" />
                          <span className="font-bold">{campaign.like_count ?? 0}</span>
                          <span className="text-[var(--sc-text-muted)] hidden sm:inline">Likes</span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-xs font-mono text-[var(--sc-text)]">
                          <MessageSquare className="w-3.5 h-3.5 text-[#FF5500]" />
                          <span className="font-bold">{campaign.comment_count ?? 0}</span>
                          <span className="text-[var(--sc-text-muted)] hidden sm:inline">Comments</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 ml-auto">
                        {hasDetails && (
                          <button
                            type="button"
                            onClick={() => toggleDetails(campaign.id)}
                            className="text-xs font-bold text-[var(--sc-text-muted)] hover:text-[#FF5500] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>{isExpanded ? 'Hide Details' : 'Details'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}

                        {isRunning && !campaign.is_featured && (
                          <Link
                            href="/user/plans"
                            className="sc-pill-orange px-4 py-1.5 text-xs font-bold"
                          >
                            Need to get featured? (Pro)
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Expandable Details Drawer */}
                    {isExpanded && hasDetails && (
                      <div className="rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] p-3.5 space-y-2 text-xs">
                        {campaign.description && (
                          <p className="text-[var(--sc-text-secondary)] italic">
                            &ldquo;{campaign.description}&rdquo;
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4 text-[var(--sc-text-muted)] font-mono">
                          {campaign.end_date && (
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#FF5500]" />
                              Ends:{' '}
                              {new Date(campaign.end_date).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          )}
                          <span>Likes: {campaign.likeable !== false ? 'Enabled' : 'Disabled'}</span>
                          <span>Comments: {campaign.commentable !== false ? 'Enabled' : 'Disabled'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-16 px-4 rounded-[var(--sc-radius-panel)] bg-[var(--sc-panel)] border border-[var(--sc-border)] shadow-sm">
              <div className="p-6 max-w-md mx-auto">
                <Music className="w-12 h-12 text-[var(--sc-text-muted)] mx-auto mb-3" />
                <h3 className="sc-display text-xl font-black text-[var(--sc-text)] tracking-wide">
                  NO CAMPAIGNS FOUND
                </h3>
                <p className="text-[var(--sc-text-muted)] text-sm mt-1.5 leading-relaxed">
                  {activeMainTab === 'active'
                    ? "You don't have any running campaigns matching these filters. Launch a new campaign to grow your SoundCloud reach."
                    : activeMainTab === 'completed'
                    ? 'No completed campaigns yet. Active campaigns automatically complete once their full credit budget is spent.'
                    : activeMainTab === 'stopped'
                    ? 'No stopped or cancelled campaigns found.'
                    : "You haven't launched any repost campaigns yet. Pick a SoundCloud track and start growing your audience today."}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMainTab('all');
                        setTrackType('all');
                        setSearch('');
                        setPage(1);
                      }}
                      className="sc-button sc-button-secondary"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className="sc-button sc-button-primary"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Start a new campaign</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Editorial Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between border-t border-[var(--sc-border)] mt-6 pt-4 gap-3">
              <div className="text-xs font-mono text-[var(--sc-text-muted)]">
                SHOWING{' '}
                <span className="font-bold text-[var(--sc-text)]">
                  {(page - 1) * perPage + 1}
                </span>{' '}
                TO{' '}
                <span className="font-bold text-[var(--sc-text)]">
                  {Math.min(page * perPage, filteredCampaigns.length)}
                </span>{' '}
                OF{' '}
                <span className="font-bold text-[var(--sc-text)]">
                  {filteredCampaigns.length}
                </span>{' '}
                CAMPAIGNS
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-[var(--sc-text-secondary)] hover:bg-[var(--sc-hover)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 transition-all shadow-sm"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p, index, array) => {
                    const prev = array[index - 1];
                    return (
                      <span key={p} className="flex items-center">
                        {prev && p - prev > 1 && (
                          <span className="px-2 text-xs font-mono text-[var(--sc-text-muted)]">
                            ...
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 text-xs font-mono font-bold rounded-full transition-all cursor-pointer ${
                            page === p
                              ? 'bg-[var(--sc-action)] text-white shadow-md shadow-[#FF5500]/30'
                              : 'bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-[var(--sc-text-secondary)] hover:bg-[var(--sc-hover)]'
                          }`}
                        >
                          {p}
                        </button>
                      </span>
                    );
                  })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full bg-[var(--sc-subtle)] border border-[var(--sc-border)] text-[var(--sc-text-secondary)] hover:bg-[var(--sc-hover)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1 transition-all shadow-sm"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Desktop Dashboard Summary Sidebar */}
        <div className="w-full 2xl:max-w-[360px] 3xl:max-w-[380px] hidden 2xl:block shrink-0">
          <div className="sticky top-20">
            <DashboardSummary
              earnings={dashData?.user?.repost_price || 1}
              dailyRepostCurrent={3}
              dailyRepostMax={20}
              responseRate={98}
              pendingRequests={dashData?.pendingRequests?.length ?? 2}
              requestLimit={20}
              credits={availableCredits}
              campaigns={counts.active}
              campaignLimit={10}
            />
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 5. LAUNCH CAMPAIGN MODAL */}
      {/* ========================================================= */}
      {showCreateModal && (
        <CreateCampaignModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          tracks={recentTracks}
          availableCredits={availableCredits}
          onSuccess={() => {
            setShowCreateModal(false);
            queryClient.invalidateQueries({ queryKey: ['my-campaigns'] });
            queryClient.invalidateQueries({ queryKey: ['user-dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['campaigns-feed'] });
            showToast('success', 'New campaign launched successfully!');
          }}
        />
      )}

      {/* ========================================================= */}
      {/* 6. EDIT CAMPAIGN MODAL */}
      {/* ========================================================= */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-[var(--sc-radius-panel)] bg-[var(--sc-panel)] border border-[var(--sc-border)] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sc-border)]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF5500]/10 border border-[#FF5500]/25 flex items-center justify-center text-[#FF5500]">
                  <SquarePen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="sc-display text-base font-black text-[var(--sc-text)]">
                    EDIT CAMPAIGN
                  </h2>
                  <p className="text-xs text-[var(--sc-text-muted)] truncate max-w-xs">
                    {editTarget.music?.title || editTarget.title || 'Campaign Settings'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEditError(null);
                const minBudget = Math.max(50, Number(editTarget.credits_spent || 0));
                if (editBudget < minBudget) {
                  setEditError(`Budget cannot be less than ${minBudget} credits.`);
                  return;
                }
                updateMutation.mutate();
              }}
              className="p-6 space-y-4"
            >
              {editError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 font-medium">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sc-text-muted)] mb-1.5">
                  Campaign Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="sc-input w-full px-4 py-2.5 text-sm border"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sc-text-muted)] mb-1.5">
                    Budget Credits (Min {Math.max(50, Number(editTarget.credits_spent || 0))})
                  </label>
                  <input
                    type="number"
                    min={Math.max(50, Number(editTarget.credits_spent || 0))}
                    step={5}
                    value={editBudget}
                    onChange={(e) => setEditBudget(Number(e.target.value))}
                    className="sc-input w-full px-4 py-2.5 text-sm border"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sc-text-muted)] mb-1.5">
                    Target Genre
                  </label>
                  <select
                    value={editGenre}
                    onChange={(e) => setEditGenre(e.target.value)}
                    className="sc-input w-full px-4 py-2.5 text-sm border"
                  >
                    {EDIT_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {formatGenreLabel(g)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editLikeable}
                    onChange={(e) => setEditLikeable(e.target.checked)}
                    className="accent-[#FF5500]"
                  />
                  <span className="text-xs font-semibold text-[var(--sc-text)]">
                    Enable Likes (+2)
                  </span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editCommentable}
                    onChange={(e) => setEditCommentable(e.target.checked)}
                    className="accent-[#FF5500]"
                  />
                  <span className="text-xs font-semibold text-[var(--sc-text)]">
                    Comments (+2)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sc-text-muted)] mb-1.5">
                  Campaign Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Share context for curators and reposter channels..."
                  className="sc-input w-full px-4 py-2.5 text-sm border resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--sc-border)]">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="sc-button sc-button-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="sc-button sc-button-primary"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 7. STOP CAMPAIGN CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {stopTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[var(--sc-radius-panel)] bg-[var(--sc-panel)] border border-[var(--sc-border)] shadow-2xl p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-500 shrink-0">
                <Ban className="w-5 h-5" />
              </div>
              <div>
                <h2 className="sc-display text-lg font-black text-[var(--sc-text)]">
                  STOP CAMPAIGN?
                </h2>
                <p className="text-xs sm:text-sm text-[var(--sc-text-muted)] mt-1 leading-relaxed">
                  Are you sure you want to stop{' '}
                  <strong className="text-[var(--sc-text)]">
                    {stopTarget.music?.title || stopTarget.title || 'this campaign'}
                  </strong>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--sc-subtle)] border border-[var(--sc-border)] p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--sc-text-muted)]">
                <Coins className="w-4 h-4 text-[#FF5500]" />
                <span>Refundable Balance</span>
              </div>
              <span className="text-lg font-black font-mono text-[#FF5500]">
                +
                {Math.max(
                  0,
                  Number(stopTarget.budget_credits || 0) - Number(stopTarget.credits_spent || 0)
                ).toLocaleString()}{' '}
                credits
              </span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setStopTarget(null)}
                className="sc-button sc-button-secondary"
              >
                Keep Running
              </button>
              <button
                type="button"
                disabled={stopMutation.isPending}
                onClick={() => stopMutation.mutate(stopTarget.id)}
                className="sc-pill-orange px-5 py-2.5 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {stopMutation.isPending ? 'Stopping...' : 'Stop & Refund Credits'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

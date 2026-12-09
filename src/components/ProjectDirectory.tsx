import { FormEvent, Fragment, RefObject, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  FolderOpen,
  Globe,
  ImageOff,
  LayoutGrid,
  LayoutList,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ProjectResponse } from '../api/portfolioApi';
import {
  DEFAULT_PROJECT_IMAGE_URL,
  formatProjectDate,
  getProjectImageUrl,
  getSafeHttpUrl,
} from '../utils/url';

export type DirectoryViewMode = 'list' | 'grid';

function ProjectThumbnail({
  imageUrl,
  title,
  variant,
  onClick,
}: {
  imageUrl?: string | null;
  title: string;
  variant: DirectoryViewMode;
  onClick: () => void;
}) {
  const initialSrc = getProjectImageUrl(imageUrl);
  const [src, setSrc] = useState(initialSrc);
  const [hasFinalError, setHasFinalError] = useState(false);

  useEffect(() => {
    setSrc(getProjectImageUrl(imageUrl));
    setHasFinalError(false);
  }, [imageUrl]);

  const handleImageError = () => {
    if (src !== DEFAULT_PROJECT_IMAGE_URL) {
      setSrc(DEFAULT_PROJECT_IMAGE_URL);
    } else {
      setHasFinalError(true);
    }
  };

  const containerClassName =
    variant === 'grid'
      ? 'group relative block w-full aspect-[16/10] overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer'
      : 'group relative block w-full sm:w-44 md:w-48 aspect-[16/10] shrink-0 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`View full details for ${title}`}
      className={containerClassName}
    >
      {hasFinalError ? (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 text-center text-slate-400 dark:text-slate-500">
          <ImageOff className="h-5 w-5" aria-hidden="true" />
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">No preview</span>
        </div>
      ) : (
        <img
          src={src}
          alt={`${title} preview`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
        />
      )}
    </button>
  );
}

interface ProjectLinkWithCopyProps {
  href: string;
  label: string;
  icon: 'repo' | 'live';
  copyKey: string;
  copiedKey: string | null;
  onCopy: (url: string, copyKey: string, label: string) => void;
}

function ProjectLinkWithCopy({
  href,
  label,
  icon,
  copyKey,
  copiedKey,
  onCopy,
}: ProjectLinkWithCopyProps) {
  const isCopied = copiedKey === copyKey;
  const isLive = icon === 'live';

  return (
    <div className="inline-flex items-center gap-1 shrink-0">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 rounded ${
          isLive
            ? 'text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300'
            : 'text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400'
        }`}
      >
        {isLive ? (
          <Globe className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Code2 className="h-4 w-4 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        )}
        <span>{label}</span>
        <ArrowUpRight
          className={`h-3.5 w-3.5 ${isLive ? '' : 'text-slate-400 dark:text-slate-500'}`}
          aria-hidden="true"
        />
      </a>
      <button
        type="button"
        onClick={() => onCopy(href, copyKey, label)}
        aria-label={isCopied ? `${label} URL copied` : `Copy ${label} URL`}
        title={isCopied ? 'Copied!' : `Copy ${label} URL`}
        className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 shrink-0 cursor-pointer ${
          isCopied
            ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
            : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200'
        }`}
      >
        {isCopied ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface ProjectDirectoryProps {
  projects: ProjectResponse[];
  availableTags: string[];
  tagFilter: string;
  activeTag: string;
  viewMode: DirectoryViewMode;
  isAdminRailOpen: boolean;
  isLoading: boolean;
  loadError: string | null;
  actionError: string | null;
  isAuthenticated: boolean;
  editingProjectId: string | null;
  deletingProjectId: string | null;
  filterInputRef: RefObject<HTMLInputElement | null>;
  onViewModeChange: (mode: DirectoryViewMode) => void;
  onTagFilterChange: (value: string) => void;
  onFilterSubmit: (e: FormEvent) => void;
  onSelectTag: (tag: string) => void;
  onClearFilter: () => void;
  onRetry: () => void;
  onFocusAdmin: () => void;
  onSelectProject: (project: ProjectResponse) => void;
  onEditProject: (project: ProjectResponse) => void;
  onDeleteProject: (project: ProjectResponse) => Promise<void>;
  onDismissActionError: () => void;
}

export function ProjectDirectory({
  projects,
  availableTags,
  tagFilter,
  activeTag,
  viewMode,
  isAdminRailOpen,
  isLoading,
  loadError,
  actionError,
  isAuthenticated,
  editingProjectId,
  deletingProjectId,
  filterInputRef,
  onViewModeChange,
  onTagFilterChange,
  onFilterSubmit,
  onSelectTag,
  onClearFilter,
  onRetry,
  onFocusAdmin,
  onSelectProject,
  onEditProject,
  onDeleteProject,
  onDismissActionError,
}: ProjectDirectoryProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyAnnouncement, setCopyAnnouncement] = useState('');
  const projectCountLabel = `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`;

  useEffect(() => {
    if (!isAuthenticated) {
      setConfirmDeleteId(null);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => {
      setCopiedKey(null);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const handleCopyUrl = async (url: string, copyKey: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedKey(copyKey);
      setCopyAnnouncement(`Copied ${label} URL to clipboard.`);
    } catch {
      setCopyAnnouncement(`Unable to copy ${label} URL.`);
    }
  };

  const handleConfirmDelete = async (project: ProjectResponse) => {
    await onDeleteProject(project);
    setConfirmDeleteId((current) => (current === project.id ? null : current));
  };

  const gridColsClass = isAdminRailOpen
    ? 'grid grid-cols-1 md:grid-cols-2 gap-5'
    : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5';

  const renderAdminControls = (project: ProjectResponse) => {
    if (!isAuthenticated) return null;
    const isBeingEdited = editingProjectId === project.id;
    const isConfirmingDelete = confirmDeleteId === project.id;
    const isDeleting = deletingProjectId === project.id;

    return (
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
        {isConfirmingDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Delete this project?
            </span>
            <button
              type="button"
              onClick={() => handleConfirmDelete(project)}
              disabled={isDeleting}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDeleting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(null)}
              disabled={isDeleting}
              className="inline-flex min-h-[34px] items-center rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onEditProject(project)}
              disabled={isDeleting}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 whitespace-nowrap shrink-0 cursor-pointer ${
                isBeingEdited
                  ? 'border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isBeingEdited ? 'Editing' : 'Edit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(project.id)}
              disabled={isDeleting}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:border-red-200 dark:hover:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <section id="projects-section" aria-labelledby="projects-heading" className="min-w-0">
      {/* Screen reader announcements for copy actions */}
      <div className="sr-only" aria-live="polite">
        {copyAnnouncement}
      </div>

      {/* Directory Title, Quiet Inline Metadata & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
        <div>
          <h1
            id="projects-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Project Directory
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{projectCountLabel}</span>
            {activeTag && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Filtered by <strong className="font-medium text-slate-900 dark:text-slate-100">{activeTag}</strong>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Segmented List / Grid View Switch */}
          <div
            role="group"
            aria-label="Directory layout"
            className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Grid</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRetry}
            disabled={isLoading}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 text-slate-500 dark:text-slate-400 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter Form & Interactive Quick Tag Bar */}
      <div className="mb-6 space-y-3">
        <form onSubmit={onFilterSubmit} className="flex flex-col sm:flex-row gap-2.5" role="search">
          <div className="relative flex-1">
            <label htmlFor="tag-filter-input" className="sr-only">
              Filter by tag
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              ref={filterInputRef}
              id="tag-filter-input"
              type="text"
              placeholder="Filter by tag (e.g., C#, React)"
              value={tagFilter}
              onChange={(e) => onTagFilterChange(e.target.value)}
              className="block w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-blue-500/25"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              className="inline-flex flex-1 sm:flex-initial min-h-[42px] items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-100 px-5 py-2 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Filter
            </button>
            {(tagFilter || activeTag) && (
              <button
                type="button"
                onClick={onClearFilter}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </form>

        {/* Functional Interactive Tag Filter Controls */}
        {availableTags.length > 0 && (
          <div
            role="group"
            aria-label="Quick tag filters"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={onClearFilter}
              aria-pressed={!activeTag}
              className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-950 cursor-pointer ${
                !activeTag
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100'
              }`}
            >
              All Projects
            </button>
            {availableTags.map((tag) => {
              const isSelected = activeTag.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTag(tag)}
                  aria-pressed={isSelected}
                  className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-950 cursor-pointer ${
                    isSelected
                      ? 'bg-blue-700 text-white dark:bg-blue-600 dark:text-white'
                      : 'bg-slate-200/70 text-slate-700 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Action error banner (e.g. delete failure) */}
      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/60 px-4 py-3 text-sm text-red-800 dark:text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissActionError}
            aria-label="Dismiss error"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Directory Content: Loading / Error / Empty / Populated */}
      {isLoading ? (
        viewMode === 'grid' ? (
          <div aria-busy="true" aria-label="Loading projects" className={gridColsClass}>
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
              >
                <div className="aspect-[16/10] w-full bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-2">
                    <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
                    <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                  <div className="h-4 w-32 rounded bg-slate-100 dark:bg-slate-800/60 pt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            aria-busy="true"
            aria-label="Loading projects"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800"
          >
            {[0, 1, 2].map((item) => (
              <div key={item} className="p-6 animate-pulse flex flex-col sm:flex-row gap-5">
                <div className="w-full sm:w-44 md:w-48 aspect-[16/10] shrink-0 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="h-4 w-full max-w-xl rounded bg-slate-100 dark:bg-slate-800/60" />
                    <div className="h-4 w-3/4 max-w-md rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div className="h-4 w-36 rounded bg-slate-100 dark:bg-slate-800/60" />
                    <div className="h-4 w-40 rounded bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center"
        >
          <AlertCircle className="mx-auto h-7 w-7 text-red-600 dark:text-red-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">Unable to load projects</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">{loadError}</p>
          <div className="mt-6">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-14 text-center">
          <FolderOpen className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            {activeTag ? `No projects found for "${activeTag}"` : 'No projects published yet'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {activeTag
              ? 'Try clearing the current tag filter or searching for a different topic.'
              : isAuthenticated
                ? 'Use the Add New Project form to publish your first repository or live demo link.'
                : 'Sign in as an administrator to start adding portfolio project links.'}
          </p>
          <div className="mt-6">
            {activeTag ? (
              <button
                type="button"
                onClick={onClearFilter}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer"
              >
                Clear Filter
              </button>
            ) : (
              <button
                type="button"
                onClick={onFocusAdmin}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer"
              >
                {isAuthenticated ? 'Add First Project' : 'Sign In to Add Projects'}
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className={gridColsClass}>
          {projects.map((project) => {
            const safeRepoUrl = getSafeHttpUrl(project.repoUrl);
            const safeLiveUrl = getSafeHttpUrl(project.liveUrl);
            const formattedDate = formatProjectDate(project.createdAt);
            const isBeingEdited = editingProjectId === project.id;

            return (
              <article
                key={project.id}
                className={`flex flex-col overflow-hidden rounded-xl border transition-colors ${
                  isBeingEdited
                    ? 'border-blue-300 dark:border-blue-700 bg-blue-50/30 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <ProjectThumbnail
                  imageUrl={project.imageUrl}
                  title={project.title}
                  variant="grid"
                  onClick={() => onSelectProject(project)}
                />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded cursor-pointer"
                        >
                          {project.title}
                        </button>
                      </h2>
                      {formattedDate && (
                        <time
                          dateTime={project.createdAt}
                          className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0"
                        >
                          {formattedDate}
                        </time>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {project.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="mt-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded cursor-pointer"
                    >
                      View details
                    </button>
                  </div>

                  <div className="mt-4 space-y-3">
                    {/* Unboxed quiet tag metadata separated by middot */}
                    <div className="flex flex-wrap items-center gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      {project.tags.length > 0 ? (
                        project.tags.map((tag, index) => {
                          const isTagActive = activeTag.toLowerCase() === tag.toLowerCase();
                          return (
                            <Fragment key={`${project.id}-${tag}-${index}`}>
                              {index > 0 && (
                                <span className="mx-1.5 text-slate-300 dark:text-slate-700" aria-hidden="true">
                                  ·
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => onSelectTag(tag)}
                                className={`transition-colors hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded cursor-pointer ${
                                  isTagActive
                                    ? 'font-semibold text-blue-700 dark:text-blue-400'
                                    : 'font-medium text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {tag}
                              </button>
                            </Fragment>
                          );
                        })
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">Untagged</span>
                      )}
                    </div>

                    {(safeRepoUrl || safeLiveUrl) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                        {safeRepoUrl && (
                          <ProjectLinkWithCopy
                            href={safeRepoUrl}
                            label="GitHub Repo"
                            icon="repo"
                            copyKey={`${project.id}-repo`}
                            copiedKey={copiedKey}
                            onCopy={handleCopyUrl}
                          />
                        )}
                        {safeLiveUrl && (
                          <ProjectLinkWithCopy
                            href={safeLiveUrl}
                            label="Live Demo"
                            icon="live"
                            copyKey={`${project.id}-live`}
                            copiedKey={copiedKey}
                            onCopy={handleCopyUrl}
                          />
                        )}
                      </div>
                    )}

                    {renderAdminControls(project)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 transition-colors">
          {projects.map((project) => {
            const safeRepoUrl = getSafeHttpUrl(project.repoUrl);
            const safeLiveUrl = getSafeHttpUrl(project.liveUrl);
            const formattedDate = formatProjectDate(project.createdAt);
            const isBeingEdited = editingProjectId === project.id;

            return (
              <article
                key={project.id}
                className={`p-6 transition-colors ${
                  isBeingEdited
                    ? 'bg-blue-50/40 dark:bg-blue-950/30'
                    : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-5">
                  <ProjectThumbnail
                    imageUrl={project.imageUrl}
                    title={project.title}
                    variant="list"
                    onClick={() => onSelectProject(project)}
                  />

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 sm:gap-4">
                        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                          <button
                            type="button"
                            onClick={() => onSelectProject(project)}
                            className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded cursor-pointer"
                          >
                            {project.title}
                          </button>
                        </h2>
                        {formattedDate && (
                          <time
                            dateTime={project.createdAt}
                            className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0"
                          >
                            {formattedDate}
                          </time>
                        )}
                      </div>

                      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {project.description}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                      {/* Unboxed quiet tag metadata separated by middot */}
                      <div className="flex flex-wrap items-center gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        {project.tags.length > 0 ? (
                          project.tags.map((tag, index) => {
                            const isTagActive = activeTag.toLowerCase() === tag.toLowerCase();
                            return (
                              <Fragment key={`${project.id}-${tag}-${index}`}>
                                {index > 0 && (
                                  <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">
                                    ·
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onSelectTag(tag)}
                                  className={`transition-colors hover:text-blue-700 dark:hover:text-blue-400 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 rounded cursor-pointer ${
                                    isTagActive
                                      ? 'font-semibold text-blue-700 dark:text-blue-400'
                                      : 'font-medium text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {tag}
                                </button>
                              </Fragment>
                            );
                          })
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Untagged</span>
                        )}
                      </div>

                      {/* External project links with one-click copy */}
                      {(safeRepoUrl || safeLiveUrl) && (
                        <div className="flex flex-wrap items-center gap-4 shrink-0">
                          {safeRepoUrl && (
                            <ProjectLinkWithCopy
                              href={safeRepoUrl}
                              label="GitHub Repo"
                              icon="repo"
                              copyKey={`${project.id}-repo`}
                              copiedKey={copiedKey}
                              onCopy={handleCopyUrl}
                            />
                          )}
                          {safeLiveUrl && (
                            <ProjectLinkWithCopy
                              href={safeLiveUrl}
                              label="Live Demo"
                              icon="live"
                              copyKey={`${project.id}-live`}
                              copiedKey={copiedKey}
                              onCopy={handleCopyUrl}
                            />
                          )}
                        </div>
                      )}
                    </div>

                    {renderAdminControls(project)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

import { Fragment, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Globe,
  ImageOff,
  Pencil,
  X,
} from 'lucide-react';
import { ProjectResponse } from '../api/portfolioApi';
import {
  DEFAULT_PROJECT_IMAGE_URL,
  formatProjectDate,
  getProjectImageUrl,
  getSafeHttpUrl,
} from '../utils/url';

interface ProjectDetailModalProps {
  project: ProjectResponse | null;
  activeTag: string;
  isAuthenticated: boolean;
  onClose: () => void;
  onSelectTag: (tag: string) => void;
  onEditProject: (project: ProjectResponse) => void;
}

export function ProjectDetailModal({
  project,
  activeTag,
  isAuthenticated,
  onClose,
  onSelectTag,
  onEditProject,
}: ProjectDetailModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [imgSrc, setImgSrc] = useState(DEFAULT_PROJECT_IMAGE_URL);
  const [hasFinalImgError, setHasFinalImgError] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!project) return;
    setImgSrc(getProjectImageUrl(project.imageUrl));
    setHasFinalImgError(false);
    setCopiedKey(null);
  }, [project]);

  useEffect(() => {
    if (!project) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [project, onClose]);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const handleImageError = () => {
    if (imgSrc !== DEFAULT_PROJECT_IMAGE_URL) {
      setImgSrc(DEFAULT_PROJECT_IMAGE_URL);
    } else {
      setHasFinalImgError(true);
    }
  };

  const handleCopy = async (url: string, key: string) => {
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
      setCopiedKey(key);
    } catch {
      // Ignore clipboard failures
    }
  };

  const safeRepoUrl = project ? getSafeHttpUrl(project.repoUrl) : null;
  const safeLiveUrl = project ? getSafeHttpUrl(project.liveUrl) : null;
  const formattedDate = project ? formatProjectDate(project.createdAt) : '';

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="project-modal-backdrop"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            key={project.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-detail-title"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className="relative my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
          >
            {/* Close Button */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close project details"
              className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 backdrop-blur-xs hover:bg-white dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Full-bleed Preview Image */}
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              {hasFinalImgError ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400 dark:text-slate-500">
                  <ImageOff className="h-7 w-7" aria-hidden="true" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    No preview available
                  </span>
                </div>
              ) : (
                <img
                  src={imgSrc}
                  alt={`${project.title} full preview`}
                  referrerPolicy="no-referrer"
                  onError={handleImageError}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* Detail Content */}
            <div className="max-h-[60vh] overflow-y-auto p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1.5 sm:gap-4">
                <h2
                  id="project-detail-title"
                  className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  {project.title}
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

              <p className="mt-3 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
                {project.description}
              </p>

              {/* Clickable Unboxed Tags */}
              {project.tags.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {project.tags.map((tag, index) => {
                    const isTagActive = activeTag.toLowerCase() === tag.toLowerCase();
                    return (
                      <Fragment key={`${project.id}-modal-${tag}-${index}`}>
                        {index > 0 && (
                          <span className="mx-2 text-slate-300 dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTag(tag);
                            onClose();
                          }}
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
                  })}
                </div>
              )}

              {/* Footer Actions */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
                <div className="flex flex-wrap items-center gap-4">
                  {safeRepoUrl && (
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={safeRepoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500"
                      >
                        <Code2 className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                        <span>GitHub Repo</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(safeRepoUrl, 'repo')}
                        aria-label={copiedKey === 'repo' ? 'GitHub Repo URL copied' : 'Copy GitHub Repo URL'}
                        title={copiedKey === 'repo' ? 'Copied!' : 'Copy GitHub Repo URL'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 shrink-0 cursor-pointer ${
                          copiedKey === 'repo'
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {copiedKey === 'repo' ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}

                  {safeLiveUrl && (
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={safeLiveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 px-3.5 py-2 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500"
                      >
                        <Globe className="h-4 w-4" aria-hidden="true" />
                        <span>Live Demo</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(safeLiveUrl, 'live')}
                        aria-label={copiedKey === 'live' ? 'Live Demo URL copied' : 'Copy Live Demo URL'}
                        title={copiedKey === 'live' ? 'Copied!' : 'Copy Live Demo URL'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 shrink-0 cursor-pointer ${
                          copiedKey === 'live'
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {copiedKey === 'live' ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  )}

                  {!safeRepoUrl && !safeLiveUrl && (
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      No external links attached
                    </span>
                  )}
                </div>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditProject(project);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit Project</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

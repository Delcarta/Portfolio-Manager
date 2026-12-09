import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { v7 as uuidv7 } from 'uuid';
import {
  loginAdmin,
  fetchProjects,
  createProject,
  updateProject,
  deleteProject,
  uploadImageToImageKit,
  ProjectResponse,
} from './api/portfolioApi';
import { Header } from './components/Header';
import { BrandLogo } from './components/BrandLogo';
import { AdminLoginForm } from './components/AdminLoginForm';
import { AddProjectForm, SubmitStatus } from './components/AddProjectForm';
import { DirectoryViewMode, ProjectDirectory } from './components/ProjectDirectory';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { getJwtExpirationMs, isJwtExpired } from './utils/jwt';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = localStorage.getItem('portfolio_theme');
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getInitialViewMode(): DirectoryViewMode {
  if (typeof window === 'undefined') return 'list';
  try {
    const stored = localStorage.getItem('portfolio_view_mode');
    if (stored === 'grid' || stored === 'list') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'list';
}

function getInitialToken(): string | null {
  try {
    const stored = sessionStorage.getItem('jwt_token');
    if (!stored) return null;
    if (isJwtExpired(stored)) {
      sessionStorage.removeItem('jwt_token');
      return null;
    }
    return stored;
  } catch {
    return null;
  }
}

export default function App() {
  const prefersReducedMotion = useReducedMotion();
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [viewMode, setViewMode] = useState<DirectoryViewMode>(getInitialViewMode);
  const [token, setToken] = useState<string | null>(getInitialToken);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectResponse | null>(null);
  const [knownTags, setKnownTags] = useState<string[]>([]);
  const [tagFilter, setTagFilter] = useState('');
  const [activeTag, setActiveTag] = useState('');
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Login form state
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Add / edit project form state
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => uuidv7());
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Delete state
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Focus refs for keyboard-friendly navigation
  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const filterInputRef = useRef<HTMLInputElement | null>(null);

  const loadProjects = useCallback(async (tag?: string) => {
    const normalizedTag = tag?.trim() ?? '';
    setIsLoadingProjects(true);
    setLoadError(null);
    setActiveTag(normalizedTag);

    try {
      const data = await fetchProjects(normalizedTag || undefined);
      setProjects(data);
      setKnownTags((prev) => {
        const merged = new Set(prev);
        data.forEach((project) => {
          project.tags.forEach((t) => {
            if (t.trim()) merged.add(t.trim());
          });
        });
        return Array.from(merged).sort((a, b) => a.localeCompare(b));
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load projects.';
      setLoadError(message);
    } finally {
      setIsLoadingProjects(false);
    }
  }, []);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('portfolio_theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('portfolio_view_mode', viewMode);
    } catch {
      // Ignore storage access errors
    }
  }, [viewMode]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!token && isAdminPanelOpen && usernameInputRef.current) {
      usernameInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      usernameInputRef.current.focus({ preventScroll: true });
    }
  }, [isAdminPanelOpen, token]);

  // Monitor JWT exp claim to automatically sign out when the admin session expires
  useEffect(() => {
    if (!token) return;

    const handleSessionExpired = () => {
      sessionStorage.removeItem('jwt_token');
      setToken(null);
      setEditingProject(null);
      setTitle('');
      setDescription('');
      setRepoUrl('');
      setLiveUrl('');
      setImageUrl('');
      setTagsInput('');
      setSubmitStatus(null);
      setActionError(null);
      setIsAdminPanelOpen(true);
      setAuthError('Your admin session expired. Please sign in again.');
    };

    const checkExpiration = () => {
      if (isJwtExpired(token)) {
        handleSessionExpired();
        return true;
      }
      return false;
    };

    if (checkExpiration()) return;

    const expMs = getJwtExpirationMs(token);
    let timerId: number | undefined;
    if (expMs !== null) {
      const remainingMs = Math.max(0, expMs - Date.now() - 5_000);
      // Clamp to 32-bit signed int max (~24.8 days) to prevent immediate setTimeout overflow
      const delayMs = Math.min(remainingMs, 2_147_483_647);
      timerId = window.setTimeout(() => {
        checkExpiration();
      }, delayMs);
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkExpiration();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [token]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoggingIn) return;

    setAuthError(null);
    setIsLoggingIn(true);

    try {
      const jwt = await loginAdmin(username, password);
      sessionStorage.setItem('jwt_token', jwt);
      setToken(jwt);
      setUsername('');
      setPassword('');
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Invalid username or password.';
      setAuthError(message);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const resetProjectForm = () => {
    setEditingProject(null);
    setTitle('');
    setDescription('');
    setRepoUrl('');
    setLiveUrl('');
    setImageUrl('');
    setTagsInput('');
    setUploadError(null);
  };

  const handleUploadImage = async (file: File) => {
    if (!token || isUploadingImage) return;
    setIsUploadingImage(true);
    setUploadError(null);

    try {
      const uploadedUrl = await uploadImageToImageKit(file, token);
      setImageUrl(uploadedUrl);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to upload image.';
      setUploadError(message);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('jwt_token');
    setToken(null);
    setIsAdminPanelOpen(false);
    setSubmitStatus(null);
    setActionError(null);
    resetProjectForm();
  };

  const handleStartEdit = (project: ProjectResponse) => {
    setEditingProject(project);
    setTitle(project.title);
    setDescription(project.description);
    setRepoUrl(project.repoUrl ?? '');
    setLiveUrl(project.liveUrl ?? '');
    setImageUrl(project.imageUrl ?? '');
    setTagsInput(project.tags.join(', '));
    setSubmitStatus(null);
    setActionError(null);

    if (titleInputRef.current) {
      titleInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInputRef.current.focus({ preventScroll: true });
    }
  };

  const handleCancelEdit = () => {
    resetProjectForm();
    setSubmitStatus(null);
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitStatus(null);
    setActionError(null);

    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        repoUrl: repoUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        tags,
      };

      if (editingProject) {
        await updateProject(editingProject.id, payload, token);
        resetProjectForm();
        setSubmitStatus({
          type: 'success',
          message: 'Project updated successfully!',
        });
      } else {
        await createProject(
          payload,
          token,
          idempotencyKey // Reuses the same key if a network retry happens
        );

        // Reset form and generate a new Idempotency-Key for the next project
        resetProjectForm();
        setIdempotencyKey(uuidv7());
        setSubmitStatus({
          type: 'success',
          message: 'Project added successfully!',
        });
      }

      await loadProjects(activeTag || tagFilter);
    } catch (err: unknown) {
      const fallback = editingProject
        ? 'Failed to update project.'
        : 'Failed to create project.';
      const message = err instanceof Error ? err.message : fallback;
      setSubmitStatus({
        type: 'error',
        message: `Error: ${message}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProject = async (project: ProjectResponse) => {
    if (!token || deletingProjectId) return;

    setDeletingProjectId(project.id);
    setActionError(null);

    try {
      await deleteProject(project.id, token);
      if (editingProject?.id === project.id) {
        resetProjectForm();
        setSubmitStatus(null);
      }
      setSelectedProject((current) => (current?.id === project.id ? null : current));
      await loadProjects(activeTag || tagFilter);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete project.';
      setActionError(message);
    } finally {
      setDeletingProjectId(null);
    }
  };

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    loadProjects(tagFilter);
  };

  const handleSelectTag = (tag: string) => {
    setTagFilter(tag);
    loadProjects(tag);
  };

  const handleClearFilter = () => {
    setTagFilter('');
    loadProjects();
  };

  const handleFocusAdmin = () => {
    if (!token) {
      setIsAdminPanelOpen(true);
      if (usernameInputRef.current) {
        usernameInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        usernameInputRef.current.focus({ preventScroll: true });
      }
      return;
    }

    if (titleInputRef.current) {
      titleInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      titleInputRef.current.focus({ preventScroll: true });
    }
  };

  const handleCloseAdminLogin = () => {
    setIsAdminPanelOpen(false);
    setAuthError(null);
  };

  const handleFocusFilter = () => {
    if (filterInputRef.current) {
      filterInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      filterInputRef.current.focus({ preventScroll: true });
    }
  };

  const handleScrollToProjects = () => {
    document.getElementById('projects-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const showAdminRail = Boolean(token) || isAdminPanelOpen;
  const panelTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.32, ease: [0.16, 1, 0.3, 1] as const };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Header
        isAuthenticated={Boolean(token)}
        isAdminPanelOpen={isAdminPanelOpen}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
        onFocusAdmin={handleFocusAdmin}
        onFocusFilter={handleFocusFilter}
        onScrollToProjects={handleScrollToProjects}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 overflow-x-clip px-4 sm:px-6 lg:px-8 py-8 lg:py-10"
      >
        <div className="flex flex-col lg:flex-row items-start justify-center gap-8 lg:gap-10">
          {/* Left Rail: Slides smoothly into view when Admin Login is opened or authenticated */}
          <AnimatePresence mode="popLayout">
            {showAdminRail && (
              <motion.aside
                key="admin-rail"
                aria-label={token ? 'Add project controls' : 'Administrator authentication'}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -28 }}
                transition={panelTransition}
                className="w-full lg:w-[360px] xl:w-[380px] shrink-0 lg:sticky lg:top-24"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {!token ? (
                    <motion.div
                      key="admin-login"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <AdminLoginForm
                        username={username}
                        password={password}
                        authError={authError}
                        isLoggingIn={isLoggingIn}
                        usernameInputRef={usernameInputRef}
                        onUsernameChange={setUsername}
                        onPasswordChange={setPassword}
                        onClose={handleCloseAdminLogin}
                        onSubmit={handleLogin}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="admin-project-form"
                      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <AddProjectForm
                        isEditing={Boolean(editingProject)}
                        title={title}
                        description={description}
                        repoUrl={repoUrl}
                        liveUrl={liveUrl}
                        imageUrl={imageUrl}
                        tagsInput={tagsInput}
                        isSubmitting={isSubmitting}
                        isUploadingImage={isUploadingImage}
                        uploadError={uploadError}
                        submitStatus={submitStatus}
                        titleInputRef={titleInputRef}
                        onTitleChange={setTitle}
                        onDescriptionChange={setDescription}
                        onRepoUrlChange={setRepoUrl}
                        onLiveUrlChange={setLiveUrl}
                        onImageUrlChange={(value) => {
                          setUploadError(null);
                          setImageUrl(value);
                        }}
                        onUploadImage={handleUploadImage}
                        onTagsInputChange={setTagsInput}
                        onCancelEdit={handleCancelEdit}
                        onSubmit={handleSaveProject}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Main Workspace: Smoothly shifts position as the Admin Rail slides in/out */}
          <motion.div
            layout={prefersReducedMotion ? false : 'position'}
            transition={panelTransition}
            className="w-full max-w-5xl flex-1 min-w-0"
          >
            <ProjectDirectory
              projects={projects}
              availableTags={knownTags}
              tagFilter={tagFilter}
              activeTag={activeTag}
              viewMode={viewMode}
              isAdminRailOpen={showAdminRail}
              isLoading={isLoadingProjects}
              loadError={loadError}
              actionError={actionError}
              isAuthenticated={Boolean(token)}
              editingProjectId={editingProject?.id ?? null}
              deletingProjectId={deletingProjectId}
              filterInputRef={filterInputRef}
              onViewModeChange={setViewMode}
              onTagFilterChange={setTagFilter}
              onFilterSubmit={handleFilterSubmit}
              onSelectTag={handleSelectTag}
              onClearFilter={handleClearFilter}
              onRetry={() => loadProjects(activeTag || tagFilter)}
              onFocusAdmin={handleFocusAdmin}
              onSelectProject={setSelectedProject}
              onEditProject={handleStartEdit}
              onDeleteProject={handleDeleteProject}
              onDismissActionError={() => setActionError(null)}
            />
          </motion.div>
        </div>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-colors">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-5 text-xs text-slate-500 dark:text-slate-400">
          <div className="inline-flex items-center gap-2">
            <BrandLogo className="h-5 w-5 shrink-0" />
            <span className="font-medium text-slate-700 dark:text-slate-300">Portfolio Manager</span>
          </div>
          <span>Project links &amp; repository directory</span>
        </div>
      </footer>

      <ProjectDetailModal
        project={selectedProject}
        activeTag={activeTag}
        isAuthenticated={Boolean(token)}
        onClose={() => setSelectedProject(null)}
        onSelectTag={handleSelectTag}
        onEditProject={handleStartEdit}
      />
    </div>
  );
}

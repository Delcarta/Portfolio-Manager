import { FormEvent, RefObject, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, X } from 'lucide-react';

interface AdminLoginFormProps {
  username: string;
  password: string;
  authError: string | null;
  isLoggingIn: boolean;
  usernameInputRef: RefObject<HTMLInputElement | null>;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function AdminLoginForm({
  username,
  password,
  authError,
  isLoggingIn,
  usernameInputRef,
  onUsernameChange,
  onPasswordChange,
  onClose,
  onSubmit,
}: AdminLoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <section
      id="admin-section"
      aria-labelledby="admin-login-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors"
    >
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
            <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <h2 id="admin-login-heading" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Admin Login
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin login"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Sign in with your administrator credentials to publish new project links.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        <div>
          <label
            htmlFor="admin-username"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Username
          </label>
          <input
            ref={usernameInputRef}
            id="admin-username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="admin"
            value={username}
            onChange={(e) => onUsernameChange(e.target.value)}
            required
            disabled={isLoggingIn}
            className="block w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-500"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="admin-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              required
              disabled={isLoggingIn}
              className="block w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-3.5 pr-11 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {authError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            <span>{authError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoggingIn}
          className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap cursor-pointer"
        >
          {isLoggingIn && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>{isLoggingIn ? 'Signing in...' : 'Login'}</span>
        </button>
      </form>
    </section>
  );
}

import { ChangeEvent, DragEvent, FormEvent, Fragment, RefObject, useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ImageOff, Loader2, Plus, Save, Upload, X } from 'lucide-react';
import { DEFAULT_PROJECT_IMAGE_URL, getSafeHttpUrl } from '../utils/url';

export interface SubmitStatus {
  type: 'success' | 'error';
  message: string;
}

interface AddProjectFormProps {
  isEditing: boolean;
  title: string;
  description: string;
  repoUrl: string;
  liveUrl: string;
  imageUrl: string;
  tagsInput: string;
  isSubmitting: boolean;
  isUploadingImage: boolean;
  uploadError: string | null;
  submitStatus: SubmitStatus | null;
  titleInputRef: RefObject<HTMLInputElement | null>;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onRepoUrlChange: (value: string) => void;
  onLiveUrlChange: (value: string) => void;
  onImageUrlChange: (value: string) => void;
  onUploadImage: (file: File) => Promise<void>;
  onTagsInputChange: (value: string) => void;
  onCancelEdit: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function AddProjectForm({
  isEditing,
  title,
  description,
  repoUrl,
  liveUrl,
  imageUrl,
  tagsInput,
  isSubmitting,
  isUploadingImage,
  uploadError,
  submitStatus,
  titleInputRef,
  onTitleChange,
  onDescriptionChange,
  onRepoUrlChange,
  onLiveUrlChange,
  onImageUrlChange,
  onUploadImage,
  onTagsInputChange,
  onCancelEdit,
  onSubmit,
}: AddProjectFormProps) {
  const parsedTags = tagsInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const trimmedImageUrl = imageUrl.trim();
  const validCustomImageUrl = trimmedImageUrl ? getSafeHttpUrl(trimmedImageUrl) : null;
  const hasInvalidImageUrl = Boolean(trimmedImageUrl && !validCustomImageUrl);

  const [previewState, setPreviewState] = useState<'default' | 'loading' | 'loaded' | 'error'>(
    validCustomImageUrl ? 'loading' : 'default'
  );
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFallbackFailed(false);
    if (!validCustomImageUrl) {
      setPreviewState('default');
    } else {
      setPreviewState('loading');
    }
  }, [validCustomImageUrl]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await onUploadImage(file);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (isSubmitting || isUploadingImage) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await onUploadImage(file);
  };

  const activePreviewSrc =
    validCustomImageUrl && previewState !== 'error'
      ? validCustomImageUrl
      : DEFAULT_PROJECT_IMAGE_URL;

  const inputClassName =
    'block w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-500';

  return (
    <section
      id="admin-section"
      aria-labelledby="add-project-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-colors"
    >
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <h2 id="add-project-heading" className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isEditing ? 'Edit Project' : 'Add New Project'}
          </h2>
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cancel</span>
            </button>
          )}
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {isEditing
            ? 'Update the project details, preview image, links, or tags below.'
            : 'Publish a project entry with repository links, a live demo URL, and searchable tags.'}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="project-title"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Project Title <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
            <span className="sr-only">(required)</span>
          </label>
          <input
            ref={titleInputRef}
            id="project-title"
            name="title"
            type="text"
            placeholder="e.g. Distributed Task Queue"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            required
            disabled={isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="project-description"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Description <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>
            <span className="sr-only">(required)</span>
          </label>
          <textarea
            id="project-description"
            name="description"
            rows={3}
            placeholder="Summarize what the project does and the architecture behind it."
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            required
            disabled={isSubmitting}
            className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 transition-colors focus:border-blue-600 dark:focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:focus:ring-blue-500/25 disabled:bg-slate-50 dark:disabled:bg-slate-900 disabled:text-slate-500 resize-y"
          />
        </div>

        <div>
          <label
            htmlFor="project-repo-url"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            GitHub Repo URL
          </label>
          <input
            id="project-repo-url"
            name="repoUrl"
            type="url"
            placeholder="https://github.com/username/repository"
            value={repoUrl}
            onChange={(e) => onRepoUrlChange(e.target.value)}
            disabled={isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <label
            htmlFor="project-live-url"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Live Demo URL
          </label>
          <input
            id="project-live-url"
            name="liveUrl"
            type="url"
            placeholder="https://demo.example.com"
            value={liveUrl}
            onChange={(e) => onLiveUrlChange(e.target.value)}
            disabled={isSubmitting}
            className={inputClassName}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="project-image-url"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Image URL
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
              onChange={handleFileChange}
              disabled={isSubmitting || isUploadingImage}
              className="sr-only"
              aria-label="Upload project image to ImageKit"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting || isUploadingImage}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isUploadingImage ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isUploadingImage ? 'Uploading...' : 'Upload Image'}</span>
            </button>
          </div>
          <input
            id="project-image-url"
            name="imageUrl"
            type="url"
            placeholder="https://ik.imagekit.io/..."
            aria-describedby="project-image-preview-status"
            value={imageUrl}
            onChange={(e) => onImageUrlChange(e.target.value)}
            disabled={isSubmitting || isUploadingImage}
            className={inputClassName}
          />

          {/* Live thumbnail preview & drag-and-drop upload target */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isSubmitting && !isUploadingImage) setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            className={`mt-2.5 flex items-start gap-3 rounded-lg p-2 -mx-2 transition-colors ${
              isDragOver
                ? 'bg-blue-50 dark:bg-blue-950/40 ring-1 ring-inset ring-blue-400 dark:ring-blue-600'
                : ''
            }`}
          >
            <div className="relative w-28 aspect-[16/10] shrink-0 overflow-hidden rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              {fallbackFailed ? (
                <div className="flex h-full w-full items-center justify-center text-slate-400 dark:text-slate-500">
                  <ImageOff className="h-4 w-4" aria-hidden="true" />
                </div>
              ) : (
                <img
                  key={activePreviewSrc}
                  src={activePreviewSrc}
                  alt={
                    validCustomImageUrl && previewState !== 'error'
                      ? 'Custom project image preview'
                      : 'Default placeholder preview'
                  }
                  referrerPolicy="no-referrer"
                  onLoad={() => {
                    if (validCustomImageUrl && activePreviewSrc === validCustomImageUrl) {
                      setPreviewState('loaded');
                    }
                  }}
                  onError={() => {
                    if (validCustomImageUrl && activePreviewSrc === validCustomImageUrl) {
                      setPreviewState('error');
                    } else {
                      setFallbackFailed(true);
                    }
                  }}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div id="project-image-preview-status" className="min-w-0 flex-1 text-xs leading-relaxed">
              {isUploadingImage ? (
                <p className="flex items-start gap-1.5 text-blue-700 dark:text-blue-400">
                  <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                  <span>Uploading image to ImageKit...</span>
                </p>
              ) : uploadError ? (
                <p role="alert" className="flex items-start gap-1.5 text-red-700 dark:text-red-400">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{uploadError}</span>
                </p>
              ) : hasInvalidImageUrl ? (
                <p className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Enter a valid http:// or https:// URL. Showing default placeholder.</span>
                </p>
              ) : previewState === 'error' ? (
                <p className="flex items-start gap-1.5 text-red-700 dark:text-red-400">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Image failed to load from this URL. Showing default placeholder instead.</span>
                </p>
              ) : previewState === 'loaded' ? (
                <p className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Live preview loaded. Drop another image here to replace it.</span>
                </p>
              ) : previewState === 'loading' ? (
                <p className="flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                  <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                  <span>Checking image preview...</span>
                </p>
              ) : (
                <p className="text-slate-500 dark:text-slate-400">
                  Paste a URL, click Upload Image, or drop a file here (max 10 MB).
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="project-tags"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Tags
          </label>
          <input
            id="project-tags"
            name="tags"
            type="text"
            placeholder="C#, .NET, React"
            aria-describedby="project-tags-hint"
            value={tagsInput}
            onChange={(e) => onTagsInputChange(e.target.value)}
            disabled={isSubmitting}
            className={inputClassName}
          />
          <p id="project-tags-hint" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {parsedTags.length > 0 ? (
              <span>
                Will publish as:{' '}
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {parsedTags.map((tag, index) => (
                    <Fragment key={`${tag}-${index}`}>
                      {index > 0 && (
                        <span className="mx-1.5 text-slate-400 dark:text-slate-600" aria-hidden="true">
                          ·
                        </span>
                      )}
                      {tag}
                    </Fragment>
                  ))}
                </span>
              </span>
            ) : (
              'Comma-separated list of technologies or topics.'
            )}
          </p>
        </div>

        {submitStatus && (
          <div
            role={submitStatus.type === 'error' ? 'alert' : 'status'}
            className={
              submitStatus.type === 'success'
                ? 'flex items-start gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-2.5 text-sm text-emerald-900 dark:text-emerald-200'
                : 'flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/60 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-200'
            }
          >
            {submitStatus.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
            )}
            <span>{submitStatus.message}</span>
          </div>
        )}

        <div className={isEditing ? 'flex items-center gap-2.5' : ''}>
          {isEditing && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={isSubmitting}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2.5 text-sm font-medium text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isEditing ? (
              <Save className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isSubmitting
                ? isEditing
                  ? 'Updating...'
                  : 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Add Project'}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
}

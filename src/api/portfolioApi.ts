import { v7 as uuidv7 } from 'uuid';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

function buildNetworkErrorMessage(endpointUrl: string): string {
  const isMixedContent =
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    endpointUrl.startsWith('http://');

  if (isMixedContent) {
    return `Blocked by browser mixed-content security: this HTTPS page cannot fetch from HTTP endpoint ${endpointUrl}.`;
  }

  return `Could not reach ${endpointUrl}. Ensure the API server is online and reachable.`;
}

export interface ProjectResponse {
  id: string;
  title: string;
  description: string;
  repoUrl?: string;
  liveUrl?: string;
  imageUrl?: string | null;
  tags: string[];
  createdAt: string;
}

export interface CreateProjectPayload {
  title: string;
  description: string;
  repoUrl?: string;
  liveUrl?: string;
  imageUrl?: string;
  tags: string[];
}

export async function loginAdmin(username: string, password: string): Promise<string> {
  const url = `${BASE_URL}/api/auth/login`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) {
    throw new Error('Invalid username or password.');
  }

  const data = await res.json();
  if (!data?.accessToken) {
    throw new Error('Login succeeded, but no access token was returned.');
  }
  return data.accessToken;
}

export async function fetchProjects(tag?: string): Promise<ProjectResponse[]> {
  const trimmedTag = tag?.trim();
  const url = trimmedTag
    ? `${BASE_URL}/api/projects?tag=${encodeURIComponent(trimmedTag)}`
    : `${BASE_URL}/api/projects`;

  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) throw new Error('Failed to load projects.');
  return res.json();
}

export async function createProject(
  payload: CreateProjectPayload,
  token: string,
  idempotencyKey: string = uuidv7()
): Promise<ProjectResponse> {
  const url = `${BASE_URL}/api/projects`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    // Surface FluentValidation errors or ProblemDetails cleanly
    if (errorData?.errors) {
      const messages = Object.values(errorData.errors).flat().join(' ');
      throw new Error(messages);
    }
    throw new Error(errorData?.detail || errorData?.title || 'Failed to create project.');
  }

  return res.json();
}

export type UpdateProjectPayload = CreateProjectPayload;

export async function updateProject(
  id: string,
  payload: UpdateProjectPayload,
  token: string
): Promise<ProjectResponse | null> {
  const url = `${BASE_URL}/api/projects/${encodeURIComponent(id)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Your session has expired. Please log in again.');
    }
    if (res.status === 405) {
      throw new Error(
        'The backend API does not expose PUT /api/projects/{id} yet (405 Method Not Allowed).'
      );
    }
    const errorData = await res.json().catch(() => null);
    if (errorData?.errors) {
      const messages = Object.values(errorData.errors).flat().join(' ');
      throw new Error(messages);
    }
    throw new Error(errorData?.detail || errorData?.title || 'Failed to update project.');
  }

  if (res.status === 204) {
    return null;
  }

  return res.json().catch(() => null);
}

export async function deleteProject(id: string, token: string): Promise<void> {
  const url = `${BASE_URL}/api/projects/${encodeURIComponent(id)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Your session has expired. Please log in again.');
    }
    if (res.status === 404) {
      throw new Error('Project was not found or has already been deleted.');
    }
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.detail || errorData?.title || 'Failed to delete project.');
  }
}

export interface ImageKitAuthResponse {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  folder?: string;
}

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export async function fetchImageKitAuth(adminToken: string): Promise<ImageKitAuthResponse> {
  const url = `${BASE_URL}/api/imagekit/auth`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
  } catch {
    throw new Error(buildNetworkErrorMessage(url));
  }

  if (!res.ok) {
    if (res.status === 401) {
      throw new Error('Your session has expired. Please log in again.');
    }
    if (res.status === 404 || res.status === 405) {
      throw new Error(
        'ImageKit upload auth endpoint (GET /api/imagekit/auth) is not enabled on the backend API yet.'
      );
    }
    const errorData = await res.json().catch(() => null);
    throw new Error(
      errorData?.detail || errorData?.title || 'Failed to authenticate ImageKit upload.'
    );
  }

  const data = (await res.json()) as Partial<ImageKitAuthResponse>;
  if (!data.token || !data.signature || !data.expire || !data.publicKey) {
    throw new Error(
      'Invalid ImageKit auth response from backend. Expected token, expire, signature, and publicKey.'
    );
  }

  return {
    token: data.token,
    expire: data.expire,
    signature: data.signature,
    publicKey: data.publicKey,
    folder: data.folder,
  };
}

export async function uploadImageToImageKit(
  file: File,
  adminToken: string
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported file format. Please upload a PNG, JPG, WebP, GIF, or AVIF image.');
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image is too large. Please choose a file under 10 MB.');
  }

  const auth = await fetchImageKitAuth(adminToken);

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'project-image.png';
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileName', sanitizedName);
  formData.append('folder', auth.folder || '/ProjectImages');
  formData.append('publicKey', auth.publicKey);
  formData.append('token', auth.token);
  formData.append('expire', String(auth.expire));
  formData.append('signature', auth.signature);
  formData.append('useUniqueFileName', 'true');

  let uploadRes: Response;
  try {
    uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error('Could not reach ImageKit upload servers. Check your internet connection.');
  }

  const uploadData = await uploadRes.json().catch(() => null);
  if (!uploadRes.ok) {
    throw new Error(uploadData?.message || 'ImageKit upload failed.');
  }

  if (typeof uploadData?.url !== 'string' || !uploadData.url) {
    throw new Error('ImageKit upload succeeded, but no image URL was returned.');
  }

  return uploadData.url;
}

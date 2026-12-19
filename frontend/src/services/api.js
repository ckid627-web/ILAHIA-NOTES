export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Persistent SWR cache (memory + sessionStorage) + in-flight request deduplication
const CACHE_STORAGE_KEY = 'ilahia_notes_swr_v1';
const responseCache = new Map();
const inFlight = new Map();

const STRUCTURE_TTL_MS = 180_000;
const RESOURCES_TTL_MS = 60_000;
const MAX_PERSISTED_ENTRIES = 60;

// Hydrate cache immediately on load so mobile reloads render cached data with zero flash
try {
  const raw = window.sessionStorage.getItem(CACHE_STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    const now = Date.now();
    for (const [key, entry] of Object.entries(parsed)) {
      if (entry && now - entry.at < 30 * 60_000) {
        responseCache.set(key, entry);
      }
    }
  }
} catch {
  // Ignore storage restrictions (private browsing / quota)
}

let persistTimer = null;
function schedulePersist() {
  if (persistTimer) return;
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      const entries = [...responseCache.entries()].slice(-MAX_PERSISTED_ENTRIES);
      window.sessionStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore quota errors
    }
  }, 120);
}

export function getCached(path) {
  const entry = responseCache.get(path);
  return entry ? entry.data : null;
}

export function clearCache(prefixes = []) {
  if (prefixes.length === 0) {
    responseCache.clear();
    try {
      window.sessionStorage.removeItem(CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
    return;
  }
  for (const key of responseCache.keys()) {
    if (prefixes.some((p) => key.startsWith(p))) {
      responseCache.delete(key);
    }
  }
  schedulePersist();
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isFormData = options.body instanceof FormData;
  let response;

  try {
    response = await fetch(`/api${path}`, {
      credentials: 'include',
      headers: {
        ...(isFormData || !options.body ? {} : { 'Content-Type': 'application/json' }),
        ...options.headers,
      },
      ...options,
      body:
        isFormData || !options.body || typeof options.body === 'string'
          ? options.body
          : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the backend is running.');
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.message || 'Request failed.', {
      status: response.status,
      code: data?.code,
    });
  }

  if (method !== 'GET') {
    if (path.startsWith('/auth')) clearCache();
    else clearCache(['/structure', '/resources', '/teacher', '/admin']);
  }

  return data;
}

async function cachedGet(path, ttlMs = STRUCTURE_TTL_MS, { force = false } = {}) {
  const entry = responseCache.get(path);
  const isFresh = entry && Date.now() - entry.at < ttlMs;

  if (!force && isFresh) {
    return entry.data;
  }

  // Deduplicate identical simultaneous GET requests
  if (inFlight.has(path)) {
    return inFlight.get(path);
  }

  const promise = apiRequest(path)
    .then((data) => {
      responseCache.set(path, { data, at: Date.now() });
      schedulePersist();
      return data;
    })
    .finally(() => {
      inFlight.delete(path);
    });

  inFlight.set(path, promise);

  // If stale cache exists, return stale immediately while refreshing in background
  if (!force && entry) {
    promise.catch(() => {});
    return entry.data;
  }

  return promise;
}

function buildPath(base, params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== '' && val !== null && val !== undefined) qs.set(key, String(val));
  });
  const q = qs.toString();
  return `${base}${q ? `?${q}` : ''}`;
}

export const api = {
  // Auth
  me: () => apiRequest('/auth/me'),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  requestTeacher: (payload) =>
    apiRequest('/auth/teacher-request', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),

  // Structure (read — cached + prefetchable)
  colleges: (opts) => cachedGet('/structure/colleges', STRUCTURE_TTL_MS, opts),
  programmes: ({ collegeId, categoryId } = {}, opts) =>
    cachedGet(buildPath('/structure/programmes', { collegeId, categoryId }), STRUCTURE_TTL_MS, opts),
  semesters: (programmeId, categoryId, opts) =>
    cachedGet(buildPath('/structure/semesters', { programmeId, categoryId }), STRUCTURE_TTL_MS, opts),
  subjects: (semesterId, categoryId, opts) =>
    cachedGet(buildPath('/structure/subjects', { semesterId, categoryId }), STRUCTURE_TTL_MS, opts),
  modules: (subjectId, opts) =>
    cachedGet(buildPath('/structure/modules', { subjectId }), STRUCTURE_TTL_MS, opts),
  categories: (opts) => cachedGet('/structure/categories', STRUCTURE_TTL_MS, opts),

  // Cache peek helpers for instant zero-flash navigation
  peekProgrammes: ({ collegeId, categoryId } = {}) =>
    getCached(buildPath('/structure/programmes', { collegeId, categoryId })),
  peekSemesters: (programmeId, categoryId) =>
    getCached(buildPath('/structure/semesters', { programmeId, categoryId })),
  peekSubjects: (semesterId, categoryId) =>
    getCached(buildPath('/structure/subjects', { semesterId, categoryId })),
  peekModules: (subjectId) => getCached(buildPath('/structure/modules', { subjectId })),
  peekCategories: () => getCached('/structure/categories'),
  peekResources: (params = {}) => getCached(buildPath('/resources', params)),

  // Resources
  resources: (params = {}, opts) =>
    cachedGet(buildPath('/resources', params), RESOURCES_TTL_MS, opts),
  resource: (id) => cachedGet(`/resources/${id}`, RESOURCES_TTL_MS),
  previewUrl: (id) => `/api/resources/${id}/preview`,
  downloadUrl: (id) => `/api/resources/${id}/download`,

  // Teacher (Shared Subject Control)
  teacherSubjects: (opts) => cachedGet('/teacher/subjects', RESOURCES_TTL_MS, opts),
  teacherSubjectResources: (subjectId, opts) =>
    cachedGet(`/teacher/subjects/${subjectId}/resources`, RESOURCES_TTL_MS, opts),
  teacherCreateModule: (subjectId, payload) =>
    apiRequest(`/teacher/subjects/${subjectId}/modules`, { method: 'POST', body: payload }),
  teacherDeleteModule: (subjectId, moduleId) =>
    apiRequest(`/teacher/subjects/${subjectId}/modules/${moduleId}`, { method: 'DELETE' }),
  teacherUploads: (opts) => cachedGet('/teacher/uploads', RESOURCES_TTL_MS, opts),
  uploadPdf: (formData) => apiRequest('/teacher/uploads', { method: 'POST', body: formData }),
  updateUpload: (id, payload) =>
    apiRequest(`/teacher/uploads/${id}`, { method: 'PATCH', body: payload }),
  deleteOwnUpload: (id) => apiRequest(`/teacher/uploads/${id}`, { method: 'DELETE' }),

  // Admin
  adminTeachers: (opts) => cachedGet('/admin/teachers', RESOURCES_TTL_MS, opts),
  updateTeacherStatus: (id, payload) =>
    apiRequest(`/admin/teachers/${id}/status`, { method: 'PATCH', body: payload }),
  adminAssignments: (opts) => cachedGet('/admin/assignments', RESOURCES_TTL_MS, opts),
  assignSubject: (payload) => apiRequest('/admin/assignments', { method: 'POST', body: payload }),
  removeAssignment: (teacherId, subjectId) =>
    apiRequest(`/admin/assignments/${teacherId}/${subjectId}`, { method: 'DELETE' }),
  createCollege: (payload) => apiRequest('/admin/colleges', { method: 'POST', body: payload }),
  deleteCollege: (id) => apiRequest(`/admin/colleges/${id}`, { method: 'DELETE' }),
  createProgramme: (payload) => apiRequest('/admin/programmes', { method: 'POST', body: payload }),
  deleteProgramme: (id) => apiRequest(`/admin/programmes/${id}`, { method: 'DELETE' }),
  createSemester: (payload) => apiRequest('/admin/semesters', { method: 'POST', body: payload }),
  deleteSemester: (id) => apiRequest(`/admin/semesters/${id}`, { method: 'DELETE' }),
  createSubject: (payload) => apiRequest('/admin/subjects', { method: 'POST', body: payload }),
  deleteSubject: (id) => apiRequest(`/admin/subjects/${id}`, { method: 'DELETE' }),
  createModule: (payload) => apiRequest('/admin/modules', { method: 'POST', body: payload }),
  deleteModule: (id) => apiRequest(`/admin/modules/${id}`, { method: 'DELETE' }),
  createCategory: (payload) => apiRequest('/admin/categories', { method: 'POST', body: payload }),
  deleteCategory: (id) => apiRequest(`/admin/categories/${id}`, { method: 'DELETE' }),
  adminResources: (opts) => cachedGet('/admin/resources', RESOURCES_TTL_MS, opts),
  adminDeleteResource: (id) => apiRequest(`/admin/resources/${id}`, { method: 'DELETE' }),
};

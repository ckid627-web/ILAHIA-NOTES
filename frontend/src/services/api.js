export class ApiError extends Error {
  constructor(message, { status, code } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiRequest(path, options = {}) {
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

  return data;
}

export const api = {
  // Auth
  me: () => apiRequest('/auth/me'),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload }),
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload }),
  requestTeacher: (payload) =>
    apiRequest('/auth/teacher-request', { method: 'POST', body: payload }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),

  // Structure (read)
  colleges: () => apiRequest('/structure/colleges'),
  programmes: ({ collegeId, categoryId } = {}) => {
    const qs = new URLSearchParams();
    if (collegeId) qs.set('collegeId', String(collegeId));
    if (categoryId) qs.set('categoryId', String(categoryId));
    const q = qs.toString();
    return apiRequest(`/structure/programmes${q ? `?${q}` : ''}`);
  },
  semesters: (programmeId, categoryId) => {
    const qs = new URLSearchParams();
    if (programmeId) qs.set('programmeId', String(programmeId));
    if (categoryId) qs.set('categoryId', String(categoryId));
    const q = qs.toString();
    return apiRequest(`/structure/semesters${q ? `?${q}` : ''}`);
  },
  subjects: (semesterId, categoryId) => {
    const qs = new URLSearchParams();
    if (semesterId) qs.set('semesterId', String(semesterId));
    if (categoryId) qs.set('categoryId', String(categoryId));
    const q = qs.toString();
    return apiRequest(`/structure/subjects${q ? `?${q}` : ''}`);
  },
  modules: (subjectId) =>
    apiRequest(`/structure/modules${subjectId ? `?subjectId=${subjectId}` : ''}`),
  categories: () => apiRequest('/structure/categories'),

  // Resources
  resources: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== '' && val !== null && val !== undefined) qs.set(key, String(val));
    });
    const query = qs.toString();
    return apiRequest(`/resources${query ? `?${query}` : ''}`);
  },
  resource: (id) => apiRequest(`/resources/${id}`),
  previewUrl: (id) => `/api/resources/${id}/preview`,
  downloadUrl: (id) => `/api/resources/${id}/download`,

  // Teacher (Shared Subject Control)
  teacherSubjects: () => apiRequest('/teacher/subjects'),
  teacherSubjectResources: (subjectId) => apiRequest(`/teacher/subjects/${subjectId}/resources`),
  teacherCreateModule: (subjectId, payload) =>
    apiRequest(`/teacher/subjects/${subjectId}/modules`, { method: 'POST', body: payload }),
  teacherDeleteModule: (subjectId, moduleId) =>
    apiRequest(`/teacher/subjects/${subjectId}/modules/${moduleId}`, { method: 'DELETE' }),
  teacherUploads: () => apiRequest('/teacher/uploads'),
  uploadPdf: (formData) => apiRequest('/teacher/uploads', { method: 'POST', body: formData }),
  updateUpload: (id, payload) =>
    apiRequest(`/teacher/uploads/${id}`, { method: 'PATCH', body: payload }),
  deleteOwnUpload: (id) => apiRequest(`/teacher/uploads/${id}`, { method: 'DELETE' }),

  // Admin
  adminTeachers: () => apiRequest('/admin/teachers'),
  updateTeacherStatus: (id, payload) =>
    apiRequest(`/admin/teachers/${id}/status`, { method: 'PATCH', body: payload }),
  adminAssignments: () => apiRequest('/admin/assignments'),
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
  adminResources: () => apiRequest('/admin/resources'),
  adminDeleteResource: (id) => apiRequest(`/admin/resources/${id}`, { method: 'DELETE' }),
};

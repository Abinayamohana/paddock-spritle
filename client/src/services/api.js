import axios from 'axios';

// Create pre-configured axios instance
const API = axios.create({
  baseURL: '', // Proxied locally to port 4000
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  }
});

export const authAPI = {
  getMe: () => API.get('/auth/me').then(res => res.data),
  logout: () => API.post('/auth/logout').then(res => res.data),
  loginUrl: '/auth/github'
};

export const projectAPI = {
  getAll: () => API.get('/api/projects').then(res => res.data),
  getOne: (id) => API.get(`/api/projects/${id}`).then(res => res.data),
  create: (data) => API.post('/api/projects', data).then(res => res.data),
  update: (id, data) => API.put(`/api/projects/${id}`, data).then(res => res.data),
  delete: (id) => API.delete(`/api/projects/${id}`).then(res => res.data),
  getGithubRepos: () => API.get('/api/projects/github/repos').then(res => res.data),
  getGithubBranches: (repo) => API.get(`/api/projects/github/branches?repo=${encodeURIComponent(repo)}`).then(res => res.data)
};

export const assetAPI = {
  getMetadata: (projectId) => API.get(`/api/projects/${projectId}/assets`).then(res => res.data),

  uploadCertificate: (projectId, fileName, fileData, password) =>
    API.post(`/api/projects/${projectId}/assets/certificate`, { fileName, fileData, password }).then(res => res.data),

  uploadProvisioningProfile: (projectId, fileName, fileData) =>
    API.post(`/api/projects/${projectId}/assets/provisioning-profile`, { fileName, fileData }).then(res => res.data),

  uploadAppStoreKey: (projectId, fileName, fileData) =>
    API.post(`/api/projects/${projectId}/assets/appstore-key`, { fileName, fileData }).then(res => res.data),

  uploadKeystore: (projectId, fileName, fileData, alias, storePassword, keyPassword) =>
    API.post(`/api/projects/${projectId}/assets/keystore`, { fileName, fileData, alias, storePassword, keyPassword }).then(res => res.data),

  uploadFirebaseServiceAccount: (projectId, fileName, fileData) =>
    API.post(`/api/projects/${projectId}/assets/firebase-service-account`, { fileName, fileData }).then(res => res.data),

  pullFirebaseFromGithub: (projectId) =>
    API.post(`/api/projects/${projectId}/assets/firebase-from-github`).then(res => res.data)
};

export const buildAPI = {
  getProjectBuilds: (projectId) => API.get(`/api/projects/${projectId}/builds`).then(res => res.data),
  getOne: (id) => API.get(`/api/builds/${id}`).then(res => res.data),
  getAllBuilds: () => API.get('/api/builds').then(res => res.data),
  trigger: (projectId) => API.post(`/api/projects/${projectId}/builds`).then(res => res.data),
  triggerAndroid: (projectId, data) => API.post(`/api/projects/${projectId}/builds/android`, data).then(res => res.data),
  syncStatus: (id) => API.post(`/api/builds/${id}/sync`).then(res => res.data),
  getLogsSseUrl: (id) => `/api/builds/${id}/logs`
};

export default API;
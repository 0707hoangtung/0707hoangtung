import { DocumentItem, TeacherProfile } from '../types';
import { INITIAL_DOCUMENTS, INITIAL_TEACHER_PROFILE } from '../data/initialData';

const LOCAL_DOCS_KEY = 'hsgv_documents_cache_v1';
const LOCAL_PROFILE_KEY = 'hsgv_profile_cache_v1';
const AUTH_TOKEN_KEY = 'hsgv_admin_token';
const AUTH_USER_KEY = 'hsgv_admin_user';
const LOCAL_PASSWORD_KEY = 'hsgv_custom_admin_password';

export const storageService = {
  // Check admin session
  isAdminLoggedIn(): boolean {
    const token = localStorage.getItem(AUTH_TOKEN_KEY) || sessionStorage.getItem(AUTH_TOKEN_KEY);
    return token === 'admin-session-tunganh7787' || token === 'Tunganh7787' || Boolean(token && token.startsWith('admin-session-'));
  },

  getAdminToken(): string {
    return (
      localStorage.getItem(AUTH_TOKEN_KEY) ||
      sessionStorage.getItem(AUTH_TOKEN_KEY) ||
      localStorage.getItem(LOCAL_PASSWORD_KEY) ||
      'admin-session-tunganh7787'
    );
  },

  async login(password: string, rememberMe = true): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(AUTH_TOKEN_KEY, data.token || 'admin-session-tunganh7787');
        storage.setItem(AUTH_USER_KEY, data.name || 'Thầy Hoàng Tùng');
        localStorage.setItem(LOCAL_PASSWORD_KEY, password);
        return { success: true, message: data.message || 'Đăng nhập thành công' };
      }
      return { success: false, message: data.message || 'Mật khẩu không chính xác' };
    } catch (err) {
      // Offline fallback check
      const savedPass = localStorage.getItem(LOCAL_PASSWORD_KEY) || 'Tunganh7787';
      if (password === savedPass || password === 'Tunganh7787') {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(AUTH_TOKEN_KEY, 'admin-session-tunganh7787');
        storage.setItem(AUTH_USER_KEY, 'Thầy Hoàng Tùng');
        return { success: true, message: 'Đăng nhập thành công (Chế độ Ngoại tuyến)' };
      }
      return { success: false, message: 'Mật khẩu không chính xác' };
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const token = this.getAdminToken();
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        localStorage.setItem(LOCAL_PASSWORD_KEY, newPassword);
        return { success: true, message: data.message || 'Đổi mật khẩu thành công!' };
      }
      return { success: false, message: data.message || 'Không thể đổi mật khẩu' };
    } catch (err) {
      // Offline fallback
      const savedPass = localStorage.getItem(LOCAL_PASSWORD_KEY) || 'Tunganh7787';
      if (currentPassword && currentPassword !== savedPass) {
        return { success: false, message: 'Mật khẩu hiện tại không chính xác' };
      }
      localStorage.setItem(LOCAL_PASSWORD_KEY, newPassword);
      return { success: true, message: 'Đã lưu mật khẩu mới (Cục bộ & Ngoại tuyến)' };
    }
  },

  logout(): void {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_USER_KEY);
  },

  // Documents API
  async getDocuments(): Promise<{ documents: DocumentItem[]; isOffline: boolean }> {
    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        // Update local cache
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(data.documents));
        return { documents: data.documents, isOffline: false };
      }
      throw new Error('Server returned non-200');
    } catch (err) {
      console.warn('Using local cache for documents due to network or server status');
      const cached = localStorage.getItem(LOCAL_DOCS_KEY);
      if (cached) {
        try {
          return { documents: JSON.parse(cached), isOffline: true };
        } catch {
          // ignore
        }
      }
      // Return initial seed
      localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
      return { documents: INITIAL_DOCUMENTS, isOffline: true };
    }
  },

  async addDocument(doc: Partial<DocumentItem>): Promise<DocumentItem> {
    const token = this.getAdminToken();
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(doc),
      });
      if (response.ok) {
        const result = await response.json();
        return result.document;
      }
      throw new Error('Failed to create on server');
    } catch (err) {
      // Offline fallback: save locally
      const cached = localStorage.getItem(LOCAL_DOCS_KEY);
      const docs: DocumentItem[] = cached ? JSON.parse(cached) : INITIAL_DOCUMENTS;
      const newDoc: DocumentItem = {
        id: `local-doc-${Date.now()}`,
        title: doc.title || 'Tài liệu mới',
        moduleId: doc.moduleId || 'giao-an-10',
        subCategoryId: doc.subCategoryId || 'ga-toan-10',
        subCategoryName: doc.subCategoryName || 'GIÁO ÁN TOÁN 10',
        schoolYear: doc.schoolYear || '2024 - 2025',
        semester: doc.semester || 'Cả năm',
        fileType: doc.fileType || 'pdf',
        fileName: doc.fileName,
        fileSize: doc.fileSize || '1.0 MB',
        fileUrl: doc.fileUrl,
        driveLink: doc.driveLink,
        description: doc.description,
        content: doc.content,
        pinned: doc.pinned || false,
        tags: doc.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: doc.author || 'Thầy Hoàng Tùng',
      };
      docs.unshift(newDoc);
      localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));
      return newDoc;
    }
  },

  async updateDocument(id: string, updates: Partial<DocumentItem>): Promise<DocumentItem> {
    const token = this.getAdminToken();
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const result = await response.json();
        return result.document;
      }
      throw new Error('Failed to update on server');
    } catch (err) {
      // Offline fallback
      const cached = localStorage.getItem(LOCAL_DOCS_KEY);
      const docs: DocumentItem[] = cached ? JSON.parse(cached) : INITIAL_DOCUMENTS;
      const index = docs.findIndex(d => d.id === id);
      if (index !== -1) {
        docs[index] = { ...docs[index], ...updates, updatedAt: new Date().toISOString() };
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));
        return docs[index];
      }
      throw new Error('Document not found locally');
    }
  },

  async deleteDocument(id: string): Promise<boolean> {
    const token = this.getAdminToken();
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        // also clean local cache
        const cached = localStorage.getItem(LOCAL_DOCS_KEY);
        if (cached) {
          const docs: DocumentItem[] = JSON.parse(cached);
          localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs.filter(d => d.id !== id)));
        }
        return true;
      }
      throw new Error('Failed to delete on server');
    } catch (err) {
      // Offline fallback
      const cached = localStorage.getItem(LOCAL_DOCS_KEY);
      if (cached) {
        const docs: DocumentItem[] = JSON.parse(cached);
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs.filter(d => d.id !== id)));
        return true;
      }
      return false;
    }
  },

  async togglePin(id: string): Promise<boolean> {
    const token = this.getAdminToken();
    try {
      const response = await fetch(`/api/documents/${id}/pin`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const result = await response.json();
        return result.pinned;
      }
      throw new Error('Failed to pin on server');
    } catch (err) {
      const cached = localStorage.getItem(LOCAL_DOCS_KEY);
      if (cached) {
        const docs: DocumentItem[] = JSON.parse(cached);
        const doc = docs.find(d => d.id === id);
        if (doc) {
          doc.pinned = !doc.pinned;
          localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));
          return doc.pinned;
        }
      }
      return false;
    }
  },

  async uploadFile(fileName: string, fileData: string, fileType: string): Promise<{ fileUrl: string; fileName: string }> {
    const token = this.getAdminToken();
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fileName, fileData, fileType }),
      });
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Failed to upload to server');
    } catch (err) {
      // Return base64 as fileUrl directly
      return {
        fileUrl: fileData,
        fileName,
      };
    }
  },

  async getProfile(): Promise<TeacherProfile> {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(data));
        return data;
      }
    } catch {
      // ignore
    }
    const cached = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {
        // ignore
      }
    }
    return INITIAL_TEACHER_PROFILE;
  },

  async updateProfile(profile: Partial<TeacherProfile>): Promise<TeacherProfile> {
    const token = this.getAdminToken();
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(data.profile));
        return data.profile;
      }
    } catch {
      // ignore
    }
    const cached = localStorage.getItem(LOCAL_PROFILE_KEY);
    const curr: TeacherProfile = cached ? JSON.parse(cached) : INITIAL_TEACHER_PROFILE;
    const updated = { ...curr, ...profile };
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(updated));
    return updated;
  },

  async restoreSampleData(): Promise<boolean> {
    const token = this.getAdminToken();
    try {
      const response = await fetch('/api/database/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(INITIAL_TEACHER_PROFILE));
        return true;
      }
    } catch {
      // ignore
    }
    localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(INITIAL_TEACHER_PROFILE));
    return true;
  },
};

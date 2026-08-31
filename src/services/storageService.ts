import { DocumentItem, TeacherProfile } from '../types';
import { INITIAL_DOCUMENTS, INITIAL_TEACHER_PROFILE } from '../data/initialData';
import { firebaseService } from './firebase';
import { Unsubscribe } from 'firebase/firestore';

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

  // Real-time listener for Firestore documents
  subscribeDocuments(onDocsReceived: (docs: DocumentItem[]) => void): Unsubscribe {
    return firebaseService.subscribeToDocuments(
      (docs) => {
        if (docs.length === 0) {
          // If firestore is empty, seed initial data
          firebaseService.seedInitialDataIfEmpty().then((seeded) => {
            if (!seeded) {
              localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
              onDocsReceived(INITIAL_DOCUMENTS);
            }
          });
        } else {
          localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));
          onDocsReceived(docs);
        }
      },
      (err) => {
        console.warn('Firestore subscription offline/failed, using local storage cache:', err);
        const cached = localStorage.getItem(LOCAL_DOCS_KEY);
        if (cached) {
          try {
            onDocsReceived(JSON.parse(cached));
          } catch {
            onDocsReceived(INITIAL_DOCUMENTS);
          }
        } else {
          onDocsReceived(INITIAL_DOCUMENTS);
        }
      }
    );
  },

  // Real-time listener for Firestore Teacher Profile
  subscribeProfile(onProfileReceived: (prof: TeacherProfile) => void): Unsubscribe {
    return firebaseService.subscribeToProfile(
      (prof) => {
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(prof));
        onProfileReceived(prof);
      },
      (err) => {
        console.warn('Firestore profile subscription offline/failed:', err);
        const cached = localStorage.getItem(LOCAL_PROFILE_KEY);
        if (cached) {
          try {
            onProfileReceived(JSON.parse(cached));
          } catch {
            onProfileReceived(INITIAL_TEACHER_PROFILE);
          }
        } else {
          onProfileReceived(INITIAL_TEACHER_PROFILE);
        }
      }
    );
  },

  // Documents API
  async getDocuments(): Promise<{ documents: DocumentItem[]; isOffline: boolean }> {
    try {
      // 1. Try Firebase Firestore directly
      const firestoreDocs = await firebaseService.getDocuments();
      if (firestoreDocs && firestoreDocs.length > 0) {
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(firestoreDocs));
        return { documents: firestoreDocs, isOffline: false };
      }
      
      // If Firestore is empty, seed it with INITIAL_DOCUMENTS
      await firebaseService.seedInitialDataIfEmpty();
      localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
      return { documents: INITIAL_DOCUMENTS, isOffline: false };
    } catch (err) {
      console.warn('Firestore direct fetch error, trying local cache/server:', err);
    }

    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(data.documents));
        return { documents: data.documents, isOffline: false };
      }
    } catch {
      // ignore
    }

    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    if (cached) {
      try {
        return { documents: JSON.parse(cached), isOffline: true };
      } catch {
        // ignore
      }
    }
    localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
    return { documents: INITIAL_DOCUMENTS, isOffline: true };
  },

  async addDocument(docData: Partial<DocumentItem>): Promise<DocumentItem> {
    const newDoc: DocumentItem = {
      id: docData.id || `doc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      title: docData.title || 'Tài liệu mới',
      moduleId: docData.moduleId || 'giao-an-10',
      subCategoryId: docData.subCategoryId || 'ga-toan-10',
      subCategoryName: docData.subCategoryName || 'GIÁO ÁN TOÁN 10',
      grade: docData.grade,
      schoolYear: docData.schoolYear || '2024 - 2025',
      semester: docData.semester || 'Cả năm',
      fileType: docData.fileType || 'pdf',
      fileName: docData.fileName,
      fileSize: docData.fileSize || '1.0 MB',
      fileUrl: docData.fileUrl,
      driveLink: docData.driveLink,
      description: docData.description,
      content: docData.content,
      previewHtml: docData.previewHtml,
      pinned: docData.pinned || false,
      tags: docData.tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      author: docData.author || 'Thầy Hoàng Tùng',
    };

    // 1. Sync to Firebase Firestore
    try {
      await firebaseService.saveDocument(newDoc);
    } catch (err) {
      console.warn('Failed to save to Firestore directly, will sync through server/cache:', err);
    }

    // 2. Also send to Express backend
    const token = this.getAdminToken();
    try {
      await fetch('/api/documents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newDoc),
      });
    } catch (err) {
      // ignore
    }

    // 3. Update local cache
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    const docs: DocumentItem[] = cached ? JSON.parse(cached) : [];
    const updated = [newDoc, ...docs.filter(d => d.id !== newDoc.id)];
    localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(updated));

    return newDoc;
  },

  async updateDocument(id: string, updates: Partial<DocumentItem>): Promise<DocumentItem> {
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    const docs: DocumentItem[] = cached ? JSON.parse(cached) : INITIAL_DOCUMENTS;
    const existing = docs.find(d => d.id === id);

    const updatedDoc: DocumentItem = existing 
      ? { ...existing, ...updates, updatedAt: new Date().toISOString() }
      : {
          id,
          title: updates.title || 'Tài liệu',
          moduleId: updates.moduleId || 'giao-an-10',
          subCategoryId: updates.subCategoryId || 'ga-toan-10',
          subCategoryName: updates.subCategoryName || 'GIÁO ÁN TOÁN 10',
          schoolYear: updates.schoolYear || '2024 - 2025',
          fileType: updates.fileType || 'pdf',
          author: updates.author || 'Thầy Hoàng Tùng',
          tags: updates.tags || [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...updates,
        };

    // 1. Save to Firebase Firestore
    try {
      await firebaseService.saveDocument(updatedDoc);
    } catch (err) {
      console.warn('Failed to update in Firestore directly:', err);
    }

    // 2. Send to Express backend
    const token = this.getAdminToken();
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedDoc),
      });
    } catch {
      // ignore
    }

    // 3. Update local cache
    const index = docs.findIndex(d => d.id === id);
    if (index !== -1) {
      docs[index] = updatedDoc;
    } else {
      docs.unshift(updatedDoc);
    }
    localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs));

    return updatedDoc;
  },

  async deleteDocument(id: string): Promise<boolean> {
    // 1. Delete from Firebase Firestore
    try {
      await firebaseService.deleteDocument(id);
    } catch (err) {
      console.warn('Failed to delete from Firestore directly:', err);
    }

    // 2. Delete on Express backend
    const token = this.getAdminToken();
    try {
      await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore
    }

    // 3. Clean local cache
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    if (cached) {
      const docs: DocumentItem[] = JSON.parse(cached);
      localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs.filter(d => d.id !== id)));
    }

    return true;
  },

  async togglePin(id: string): Promise<boolean> {
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    const docs: DocumentItem[] = cached ? JSON.parse(cached) : [];
    const doc = docs.find(d => d.id === id);
    const newPinned = doc ? !doc.pinned : true;

    if (doc) {
      doc.pinned = newPinned;
      doc.updatedAt = new Date().toISOString();
      await this.updateDocument(id, { pinned: newPinned });
    }

    return newPinned;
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
    } catch {
      // fallback
    }

    return {
      fileUrl: fileData,
      fileName,
    };
  },

  async getProfile(): Promise<TeacherProfile> {
    // 1. Try Firebase Firestore
    try {
      const prof = await firebaseService.getProfile();
      if (prof) {
        localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(prof));
        return prof;
      }
    } catch {
      // fallback
    }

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
    const cached = localStorage.getItem(LOCAL_PROFILE_KEY);
    const curr: TeacherProfile = cached ? JSON.parse(cached) : INITIAL_TEACHER_PROFILE;
    const updated: TeacherProfile = { ...curr, ...profile };

    // 1. Save to Firebase Firestore
    try {
      await firebaseService.saveProfile(updated);
    } catch (err) {
      console.warn('Failed to update profile to Firestore directly:', err);
    }

    // 2. Save to Express server
    const token = this.getAdminToken();
    try {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profile),
      });
    } catch {
      // ignore
    }

    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(updated));
    return updated;
  },

  async restoreSampleData(): Promise<boolean> {
    try {
      await firebaseService.restoreSampleData();
    } catch (err) {
      console.warn('Failed to reset Firestore:', err);
    }

    const token = this.getAdminToken();
    try {
      await fetch('/api/database/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // ignore
    }

    localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(INITIAL_DOCUMENTS));
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(INITIAL_TEACHER_PROFILE));
    return true;
  },
};

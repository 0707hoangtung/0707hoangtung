import { DocumentItem, TeacherProfile } from '../types';
import { INITIAL_DOCUMENTS, INITIAL_TEACHER_PROFILE } from '../data/initialData';
import { firebaseService } from './firebase';
import { localFileCache } from './localFileCache';
import { Unsubscribe } from 'firebase/firestore';

const LOCAL_DOCS_KEY = 'hsgv_documents_cache_v1';
const LOCAL_PROFILE_KEY = 'hsgv_profile_cache_v1';
const AUTH_TOKEN_KEY = 'hsgv_admin_token';
const AUTH_USER_KEY = 'hsgv_admin_user';
const LOCAL_PASSWORD_KEY = 'hsgv_custom_admin_password';

function safeSetLocalStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`LocalStorage write skipped for ${key} due to quota limit:`, err);
  }
}

function cleanDocPayload(data: Partial<DocumentItem>, existing?: DocumentItem): DocumentItem {
  let previewHtml = data.previewHtml !== undefined ? data.previewHtml : (existing?.previewHtml || '');
  if (previewHtml && previewHtml.length > 80000) {
    previewHtml = previewHtml.slice(0, 80000) + '...';
  }

  let content = data.content !== undefined ? data.content : (existing?.content || '');
  if (content && content.length > 20000) {
    content = content.slice(0, 20000);
  }

  let fileUrl = data.fileUrl || existing?.fileUrl || '';
  // Safeguard against raw base64 data bloat in cloud database
  if (fileUrl.startsWith('data:') && fileUrl.length > 50000) {
    fileUrl = '';
  }

  return {
    id: data.id || existing?.id || `doc-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    title: (data.title || existing?.title || 'Tài liệu mới').trim(),
    moduleId: data.moduleId || existing?.moduleId || 'giao-an-10',
    subCategoryId: data.subCategoryId || existing?.subCategoryId || 'ga-toan-10',
    subCategoryName: data.subCategoryName || existing?.subCategoryName || 'GIÁO ÁN TOÁN 10',
    grade: data.grade || existing?.grade || (data.moduleId?.includes('10') ? '10' : data.moduleId?.includes('11') ? '11' : data.moduleId?.includes('12') ? '12' : undefined),
    schoolYear: data.schoolYear || existing?.schoolYear || '2024 - 2025',
    semester: data.semester || existing?.semester || 'Cả năm',
    fileType: data.fileType || existing?.fileType || 'pdf',
    fileName: data.fileName || existing?.fileName || '',
    fileSize: data.fileSize || existing?.fileSize || '',
    fileUrl: fileUrl,
    driveLink: data.driveLink || existing?.driveLink || '',
    description: (data.description !== undefined ? data.description : existing?.description || '').trim(),
    content: content.trim(),
    previewHtml: previewHtml || '',
    pinned: data.pinned !== undefined ? Boolean(data.pinned) : Boolean(existing?.pinned),
    tags: Array.isArray(data.tags) ? data.tags : existing?.tags || [],
    createdAt: existing?.createdAt || data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    author: data.author || existing?.author || 'Thầy Hoàng Tùng',
  };
}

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
        safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(docs));
        onDocsReceived(docs);
      },
      (err) => {
        console.warn('Firestore subscription offline/failed, using local storage cache:', err);
        const cached = localStorage.getItem(LOCAL_DOCS_KEY);
        if (cached !== null) {
          try {
            onDocsReceived(JSON.parse(cached));
          } catch {
            onDocsReceived([]);
          }
        }
      }
    );
  },

  // Real-time listener for Firestore Teacher Profile
  subscribeProfile(onProfileReceived: (prof: TeacherProfile) => void): Unsubscribe {
    return firebaseService.subscribeToProfile(
      (prof) => {
        safeSetLocalStorage(LOCAL_PROFILE_KEY, JSON.stringify(prof));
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
      // 1. Ensure initial seed happened if first launch ever
      await firebaseService.seedInitialDataIfEmpty();
      
      // 2. Fetch current Firestore documents
      const firestoreDocs = await firebaseService.getDocuments();
      safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(firestoreDocs));
      return { documents: firestoreDocs, isOffline: false };
    } catch (err) {
      console.warn('Firestore direct fetch error, trying local cache/server:', err);
    }

    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.documents)) {
          safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(data.documents));
          return { documents: data.documents, isOffline: false };
        }
      }
    } catch {
      // ignore
    }

    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    if (cached !== null) {
      try {
        return { documents: JSON.parse(cached), isOffline: true };
      } catch {
        // ignore
      }
    }
    return { documents: [], isOffline: true };
  },

  async addDocument(docData: Partial<DocumentItem>): Promise<DocumentItem> {
    const newDoc = cleanDocPayload(docData);

    // 1. Sync to Firebase Firestore (Primary storage)
    try {
      await firebaseService.saveDocument(newDoc);
    } catch (err) {
      console.error('Failed to save to Firestore directly:', err);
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
      console.warn('Backend server save warning:', err);
    }

    // 3. Update local cache
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    const docs: DocumentItem[] = cached ? JSON.parse(cached) : [];
    const updated = [newDoc, ...docs.filter(d => d.id !== newDoc.id)];
    safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(updated));

    return newDoc;
  },

  async updateDocument(id: string, updates: Partial<DocumentItem>): Promise<DocumentItem> {
    const cached = localStorage.getItem(LOCAL_DOCS_KEY);
    const docs: DocumentItem[] = cached ? JSON.parse(cached) : INITIAL_DOCUMENTS;
    const existing = docs.find(d => d.id === id);

    const updatedDoc = cleanDocPayload({ ...updates, id }, existing);

    // 1. Save to Firebase Firestore
    try {
      await firebaseService.saveDocument(updatedDoc);
    } catch (err) {
      console.error('Failed to update in Firestore directly:', err);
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
    } catch (err) {
      console.warn('Backend server update warning:', err);
    }

    // 3. Update local cache
    const index = docs.findIndex(d => d.id === id);
    if (index !== -1) {
      docs[index] = updatedDoc;
    } else {
      docs.unshift(updatedDoc);
    }
    safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(docs));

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
      safeSetLocalStorage(LOCAL_DOCS_KEY, JSON.stringify(docs.filter(d => d.id !== id)));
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

  async uploadFile(
    fileOrName: File | string,
    fileData?: string,
    fileType?: string
  ): Promise<{ fileUrl: string; fileName: string; fileSize?: string; buffer?: ArrayBuffer; fileId?: string }> {
    const token = this.getAdminToken();

    // 1. Direct Binary File Upload via FormData + Cloud Firestore Binary Storage
    if (fileOrName instanceof File) {
      const file = fileOrName;
      let arrayBuf: ArrayBuffer | null = null;
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      try {
        arrayBuf = await file.arrayBuffer();
        // 1a. Pre-cache in IndexedDB by multiple keys for instant access
        await localFileCache.saveFile(file.name, arrayBuf);
        await localFileCache.saveFile(fileId, arrayBuf);

        // 1b. Save to Cloud Firestore binary chunk storage (accessible in all tabs and devices)
        firebaseService.saveFileBlob(fileId, arrayBuf, file.name, file.type || 'application/pdf').catch(err => {
          console.warn('Firestore cloud blob save background notice:', err);
        });
      } catch (err) {
        console.warn('Pre-cache arrayBuffer error:', err);
      }

      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (response.ok) {
          const resData = await response.json();
          if (arrayBuf) {
            if (resData.fileUrl) await localFileCache.saveFile(resData.fileUrl, arrayBuf);
            if (resData.storedFileName) await localFileCache.saveFile(resData.storedFileName, arrayBuf);
          }
          return {
            fileUrl: resData.fileUrl,
            fileName: resData.fileName || file.name,
            fileSize: resData.fileSize,
            buffer: arrayBuf || undefined,
            fileId,
          };
        }
      } catch (err) {
        console.warn('FormData upload server notice (using Cloud storage):', err);
      }

      // Calculate readable size if server wasn't reached
      const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
      const readableSize = `${sizeInMB} MB`;

      return {
        fileUrl: '',
        fileName: file.name,
        fileSize: readableSize,
        buffer: arrayBuf || undefined,
        fileId,
      };
    }

    // 2. Base64 String Fallback Upload
    const fileName = typeof fileOrName === 'string' ? fileOrName : 'document.bin';
    const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fileName, fileData: fileData || '', fileType }),
      });
      if (response.ok) {
        const resData = await response.json();
        return {
          fileUrl: resData.fileUrl,
          fileName: resData.fileName || fileName,
          fileSize: resData.fileSize,
          fileId,
        };
      }
    } catch (err) {
      console.warn('Base64 upload notice:', err);
    }

    return {
      fileUrl: '',
      fileName,
      fileId,
    };
  },

  async cacheDocumentBuffer(docId: string, fileName?: string, fileUrl?: string, buffer?: ArrayBuffer, fileId?: string): Promise<void> {
    if (!buffer || buffer.byteLength === 0) return;
    if (docId) await localFileCache.saveFile(docId, buffer);
    if (fileId) await localFileCache.saveFile(fileId, buffer);
    if (fileName) await localFileCache.saveFile(fileName, buffer);
    if (fileUrl) await localFileCache.saveFile(fileUrl, buffer);
  },

  async getDocumentBuffer(doc: DocumentItem): Promise<ArrayBuffer | null> {
    if (!doc) return null;

    // 1. Check local IndexedDB cache
    if (doc.id) {
      const buf = await localFileCache.getFile(doc.id);
      if (buf && buf.byteLength > 0) return buf;
    }
    if (doc.fileId) {
      const buf = await localFileCache.getFile(doc.fileId);
      if (buf && buf.byteLength > 0) return buf;
    }
    if (doc.fileUrl) {
      const buf = await localFileCache.getFile(doc.fileUrl);
      if (buf && buf.byteLength > 0) return buf;
    }
    if (doc.fileName) {
      const buf = await localFileCache.getFile(doc.fileName);
      if (buf && buf.byteLength > 0) return buf;
    }

    // 2. Retrieve binary file directly from Cloud Firestore Binary Storage (Universal cross-tab/cross-device)
    if (doc.fileId) {
      try {
        const cloudBlob = await firebaseService.getFileBlob(doc.fileId);
        if (cloudBlob && cloudBlob.buffer && cloudBlob.buffer.byteLength > 0) {
          await this.cacheDocumentBuffer(doc.id, doc.fileName, doc.fileUrl, cloudBlob.buffer, doc.fileId);
          return cloudBlob.buffer;
        }
      } catch (err) {
        console.warn('Error fetching cloud blob by fileId:', err);
      }
    }

    // Try cloud blob lookup by document ID
    if (doc.id) {
      try {
        const cloudBlob = await firebaseService.getFileBlob(doc.id);
        if (cloudBlob && cloudBlob.buffer && cloudBlob.buffer.byteLength > 0) {
          await this.cacheDocumentBuffer(doc.id, doc.fileName, doc.fileUrl, cloudBlob.buffer, doc.fileId);
          return cloudBlob.buffer;
        }
      } catch (err) {
        console.warn('Error fetching cloud blob by docId:', err);
      }
    }

    // 3. Try fetching from server API or static uploads
    if (doc.fileUrl && (doc.fileUrl.startsWith('/uploads/') || doc.fileUrl.startsWith('/api/preview-file/'))) {
      const safeStoredName = doc.fileUrl.replace('/uploads/', '').replace('/api/preview-file/', '');
      const fetchUrls = [
        `/api/preview-file/${encodeURIComponent(safeStoredName)}`,
        `/uploads/${encodeURIComponent(safeStoredName)}`,
        doc.fileUrl,
      ];

      for (const url of fetchUrls) {
        try {
          const res = await fetch(url);
          if (res.ok) {
            const buf = await res.arrayBuffer();
            if (buf && buf.byteLength > 0) {
              await this.cacheDocumentBuffer(doc.id, doc.fileName, doc.fileUrl, buf, doc.fileId);
              // Background sync to Cloud Firestore so all other tabs get it without server dependency
              if (doc.id || doc.fileId) {
                const targetFileId = doc.fileId || doc.id;
                firebaseService.saveFileBlob(targetFileId, buf, doc.fileName || `${doc.title}.pdf`, 'application/pdf').catch(() => {});
              }
              return buf;
            }
          }
        } catch {
          // try next URL
        }
      }
    }

    // 4. Check if fileUrl is base64 data
    if (doc.fileUrl && doc.fileUrl.startsWith('data:')) {
      try {
        const base64 = doc.fileUrl.split(';base64,')[1];
        if (base64) {
          const binaryStr = window.atob(base64);
          const len = binaryStr.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const buf = bytes.buffer;
          await this.cacheDocumentBuffer(doc.id, doc.fileName, doc.fileUrl, buf, doc.fileId);
          return buf;
        }
      } catch (err) {
        console.warn('Base64 decode error:', err);
      }
    }

    return null;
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

import React, { useState, useEffect, useCallback } from 'react';
import { ModuleId, DocumentItem, TeacherProfile } from './types';
import { storageService } from './services/storageService';
import { INITIAL_TEACHER_PROFILE } from './data/initialData';
import { Header } from './components/Header';
import { SidebarNav } from './components/SidebarNav';
import { TeacherHero } from './components/TeacherHero';
import { DocumentList } from './components/DocumentList';
import { DocumentModal } from './components/DocumentModal';
import { DocumentFormModal } from './components/DocumentFormModal';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { ProfileModal } from './components/ProfileModal';
import { BackupModal } from './components/BackupModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [profile, setProfile] = useState<TeacherProfile>(INITIAL_TEACHER_PROFILE);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);

  // Navigation State
  const [selectedModuleId, setSelectedModuleId] = useState<ModuleId | 'all' | 'pinned'>('all');
  const [selectedSubCategoryId, setSelectedSubCategoryId] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Modals
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isBackupOpen, setIsBackupOpen] = useState<boolean>(false);
  const [docToDelete, setDocToDelete] = useState<DocumentItem | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Helper to strictly prevent duplicate document IDs in state
  const deduplicateDocs = useCallback((docs: DocumentItem[]): DocumentItem[] => {
    const seen = new Set<string>();
    const result: DocumentItem[] = [];
    for (const doc of docs) {
      if (doc && doc.id && !seen.has(doc.id)) {
        seen.add(doc.id);
        result.push(doc);
      }
    }
    return result;
  }, []);

  // Initial Data Fetch & Real-time Cloud Sync
  const loadData = useCallback(async () => {
    try {
      const docResult = await storageService.getDocuments();
      setDocuments(deduplicateDocs(docResult.documents));
      setIsOffline(docResult.isOffline);

      const profileResult = await storageService.getProfile();
      setProfile(profileResult);

      setIsAdmin(storageService.isAdminLoggedIn());
    } catch (err) {
      console.error('Error loading data:', err);
    }
  }, [deduplicateDocs]);

  useEffect(() => {
    loadData();

    // Subscribe to real-time updates from Firebase Firestore across all devices
    const unsubDocs = storageService.subscribeDocuments((liveDocs) => {
      setDocuments(deduplicateDocs(liveDocs));
      setIsOffline(!navigator.onLine);
    });

    const unsubProfile = storageService.subscribeProfile((liveProfile) => {
      setProfile(liveProfile);
    });

    // Listen for online/offline events
    const handleOnline = () => {
      setIsOffline(false);
      addToast('Đã kết nối trực tuyến - Đồng bộ dữ liệu Firebase thời gian thực', 'info');
      loadData();
    };
    const handleOffline = () => {
      setIsOffline(true);
      addToast('Mất kết nối mạng - Đang dùng bộ nhớ đệm ngoại tuyến', 'info');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      unsubDocs();
      unsubProfile();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadData, addToast, deduplicateDocs]);

  // Handler: Select Category from Sidebar
  const handleSelectCategory = (moduleId: ModuleId | 'all' | 'pinned', subCategoryId = 'all') => {
    setSelectedModuleId(moduleId);
    setSelectedSubCategoryId(subCategoryId);
    setSearchQuery(''); // reset search query on navigation
  };

  // Handler: Quick filter from Hero Card
  const handleQuickFilter = (type: 'giao-an' | 'ho-so' | 'de-thi' | 'tltk') => {
    if (type === 'giao-an') {
      setSelectedModuleId('giao-an-10');
      setSelectedSubCategoryId('all');
    } else if (type === 'ho-so') {
      setSelectedModuleId('ho-so-ca-nhan');
      setSelectedSubCategoryId('all');
    } else if (type === 'de-thi') {
      setSelectedModuleId('tai-lieu');
      setSelectedSubCategoryId('de-thi-12');
    } else if (type === 'tltk') {
      setSelectedModuleId('tai-lieu');
      setSelectedSubCategoryId('tltk-12');
    }
  };

  // Handler: Open Add Modal
  const handleOpenAdd = () => {
    if (!isAdmin) {
      setIsAuthOpen(true);
      addToast('Vui lòng đăng nhập quyền Quản trị để thêm tài liệu.', 'info');
      return;
    }
    setEditingDoc(null);
    setIsFormOpen(true);
  };

  // Handler: Open Edit Modal
  const handleOpenEdit = (doc: DocumentItem) => {
    if (!isAdmin) {
      setIsAuthOpen(true);
      addToast('Vui lòng đăng nhập quyền Quản trị để chỉnh sửa tài liệu.', 'info');
      return;
    }
    setEditingDoc(doc);
    setIsFormOpen(true);
  };

  // Handler: Save Document (Create or Update)
  const handleSaveDocument = async (docData: Partial<DocumentItem>) => {
    if (editingDoc) {
      const updated = await storageService.updateDocument(editingDoc.id, docData);
      setDocuments((prev) => deduplicateDocs(prev.map((d) => (d.id === updated.id ? updated : d))));
      addToast('Cập nhật tài liệu thành công!');
    } else {
      const created = await storageService.addDocument(docData);
      setDocuments((prev) => deduplicateDocs([created, ...prev.filter((d) => d.id !== created.id)]));
      addToast('Thêm mới tài liệu thành công!');
    }
  };

  // Handler: Delete Document
  const handleDeleteDocument = (id: string) => {
    if (!isAdmin) {
      setIsAuthOpen(true);
      addToast('Vui lòng đăng nhập quyền Quản trị để xóa tài liệu.', 'info');
      return;
    }
    const target = documents.find((d) => d.id === id);
    if (target) {
      setDocToDelete(target);
    }
  };

  // Handler: Execute Confirmed Deletion
  const handleConfirmDelete = async () => {
    if (!docToDelete) return;
    setIsDeleting(true);
    try {
      const idToDelete = docToDelete.id;
      const success = await storageService.deleteDocument(idToDelete);
      if (success) {
        setDocuments((prev) => prev.filter((d) => d.id !== idToDelete));
        addToast(`Đã xóa vĩnh viễn tài liệu "${docToDelete.title}" thành công!`, 'success');
        if (viewingDoc?.id === idToDelete) {
          setViewingDoc(null);
        }
      } else {
        addToast('Không thể xóa tài liệu. Vui lòng thử lại.', 'error');
      }
    } catch (err) {
      console.error('Delete error:', err);
      addToast('Lỗi khi xóa tài liệu.', 'error');
    } finally {
      setIsDeleting(false);
      setDocToDelete(null);
    }
  };

  // Handler: Toggle Pin
  const handleTogglePin = async (id: string) => {
    if (!isAdmin) {
      setIsAuthOpen(true);
      return;
    }
    const pinned = await storageService.togglePin(id);
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, pinned } : d))
    );
    addToast(pinned ? 'Đã ghim tài liệu lên đầu trang' : 'Đã bỏ ghim tài liệu');
  };

  // Handler: Admin Login
  const handleLoginSuccess = () => {
    setIsAdmin(true);
    addToast('Đăng nhập Quản trị viên thành công!');
  };

  // Handler: Admin Logout
  const handleLogout = () => {
    storageService.logout();
    setIsAdmin(false);
    addToast('Đã thoát phiên quản trị viên.', 'info');
  };

  // Handler: Update Profile
  const handleUpdateProfile = async (updated: Partial<TeacherProfile>) => {
    const res = await storageService.updateProfile(updated);
    setProfile(res);
    addToast('Cập nhật thông tin hồ sơ giáo viên thành công!');
  };

  // Handler: Data Restored
  const handleDataRestored = () => {
    loadData();
    addToast('Đã cập nhật dữ liệu hồ sơ mới nhất!');
  };

  return (
    <div className="min-h-screen bg-[#222834] flex flex-col font-sans text-slate-100 selection:bg-blue-600 selection:text-white">
      
      {/* Top Header */}
      <Header
        profile={profile}
        isAdmin={isAdmin}
        onOpenAuthModal={() => setIsAuthOpen(true)}
        onOpenChangePasswordModal={() => setIsChangePasswordOpen(true)}
        onLogout={handleLogout}
        onOpenAddModal={handleOpenAdd}
        onOpenBackupModal={() => setIsBackupOpen(true)}
        onOpenProfileModal={() => setIsProfileOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        isOffline={isOffline}
      />

      {/* Main Container Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex gap-8">
        
        {/* Left Sticky Sidebar Navigation */}
        <SidebarNav
          selectedModuleId={selectedModuleId}
          selectedSubCategoryId={selectedSubCategoryId}
          onSelectCategory={handleSelectCategory}
          documents={documents}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        {/* Right Main Content Area */}
        <main className="flex-1 min-w-0">
          
          {/* Teacher Hero Profile & Overview */}
          <TeacherHero
            profile={profile}
            documents={documents}
            isAdmin={isAdmin}
            onOpenProfileModal={() => setIsProfileOpen(true)}
            onQuickFilter={handleQuickFilter}
          />

          {/* Document Content List */}
          <DocumentList
            documents={documents}
            selectedModuleId={selectedModuleId}
            selectedSubCategoryId={selectedSubCategoryId}
            searchQuery={searchQuery}
            isAdmin={isAdmin}
            onView={(doc) => setViewingDoc(doc)}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteDocument}
            onTogglePin={handleTogglePin}
            onOpenAddModal={handleOpenAdd}
            onClearFilters={() => {
              setSelectedModuleId('all');
              setSelectedSubCategoryId('all');
              setSearchQuery('');
            }}
          />

        </main>

      </div>

      {/* Footer */}
      <footer className="bg-[#181d26] border-t border-[#313a4a] py-8 text-center text-xs text-slate-400 mt-12">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-bold text-slate-200">
            HỒ SƠ CÁ NHÂN GIÁO VIÊN • {profile.name.toUpperCase()} - BỘ MÔN {profile.subject.toUpperCase()}
          </p>
          <p className="text-slate-400">
            Định dạng theo Công văn 5512/BGDĐT & Chương trình Giáo dục Phổ thông 2018 • Lưu trữ vĩnh viễn trực tuyến
          </p>
          <p className="text-[11px] text-slate-500">
            Hệ thống quản lý giáo án Toán 10, 11, 12, Kế hoạch giáo dục & Ngân hàng đề thi THPT.
          </p>
        </div>
      </footer>

      {/* Modals */}
      <DocumentModal
        document={viewingDoc}
        onClose={() => setViewingDoc(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteDocument}
        isAdmin={isAdmin}
      />

      <DocumentFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveDocument}
        editingDoc={editingDoc}
        defaultModuleId={selectedModuleId !== 'all' && selectedModuleId !== 'pinned' ? selectedModuleId : 'giao-an-10'}
        defaultSubCategoryId={selectedSubCategoryId !== 'all' ? selectedSubCategoryId : undefined}
      />

      <AdminAuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        onSuccess={() => {
          setIsChangePasswordOpen(false);
          addToast('Đã thay đổi mật khẩu quản trị thành công!');
        }}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profile}
        onSave={handleUpdateProfile}
        isAdmin={isAdmin}
        onOpenChangePassword={() => setIsChangePasswordOpen(true)}
      />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        isAdmin={isAdmin}
        onDataRestored={handleDataRestored}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(docToDelete)}
        document={docToDelete}
        onClose={() => setDocToDelete(null)}
        onConfirm={handleConfirmDelete}
        isDeleting={isDeleting}
      />

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

    </div>
  );
}

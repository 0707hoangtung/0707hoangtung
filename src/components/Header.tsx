import React from 'react';
import { 
  BookOpen, 
  Shield, 
  ShieldCheck, 
  Plus, 
  Search, 
  Database, 
  Sparkles,
  Menu,
  Download,
  RotateCcw,
  KeyRound,
  Cloud,
  CloudCheck
} from 'lucide-react';
import { TeacherProfile } from '../types';

interface HeaderProps {
  profile: TeacherProfile;
  isAdmin: boolean;
  onOpenAuthModal: () => void;
  onOpenChangePasswordModal: () => void;
  onLogout: () => void;
  onOpenAddModal: () => void;
  onOpenBackupModal: () => void;
  onOpenProfileModal: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleMobileMenu: () => void;
  isOffline: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  isAdmin,
  onOpenAuthModal,
  onOpenChangePasswordModal,
  onLogout,
  onOpenAddModal,
  onOpenBackupModal,
  onOpenProfileModal,
  searchQuery,
  onSearchChange,
  onToggleMobileMenu,
  isOffline,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#181d26]/95 backdrop-blur-md border-b border-[#313a4a] shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-3 sm:gap-6">
          
          {/* Left: Logo & Mobile Toggle */}
          <div className="flex items-center gap-3">
            <button
              id="mobile-menu-toggle-btn"
              onClick={onToggleMobileMenu}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#28313f] lg:hidden cursor-pointer"
              title="Mở menu danh mục"
              aria-label="Mở menu danh mục"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 cursor-pointer" onClick={onOpenProfileModal}>
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-[#1d62ed] to-[#3b82f6] flex items-center justify-center text-white shadow-md shadow-blue-600/30">
                <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-white leading-tight">
                    HỒ SƠ CÁ NHÂN GIÁO VIÊN
                  </h1>
                  <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-950/70 text-blue-300 border border-blue-800/80">
                    Năm học {profile.academicYear}
                  </span>
                </div>
                <p className="text-xs text-slate-400 hidden sm:block">
                  {profile.name} • {profile.subject} • {profile.school}
                </p>
              </div>
            </div>
          </div>

          {/* Middle: Search bar */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="header-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm kiếm giáo án, chuyên đề, kế hoạch, đề thi..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-[#222834] hover:bg-[#28313f] focus:bg-[#1f2530] text-slate-100 placeholder:text-slate-400 rounded-xl border border-[#374355] focus:border-[#3b82f6] focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Cloud Sync Status indicator */}
            <div 
              onClick={onOpenBackupModal}
              title={isOffline ? 'Đang dùng bộ nhớ cục bộ ngoại tuyến' : 'Đang kết nối & Đồng bộ đám mây Firebase mọi nơi, thời gian thực'}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#222834] text-slate-200 hover:bg-[#28313f] hover:text-white cursor-pointer transition-all border border-[#374355] shadow-xs"
            >
              <span className={`w-2 h-2 rounded-full ${isOffline ? 'bg-amber-500' : 'bg-emerald-400 animate-pulse'}`} />
              {isOffline ? (
                <Cloud className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <CloudCheck className="w-4 h-4 text-emerald-400" />
              )}
              <span className="hidden lg:inline">{isOffline ? 'Ngoại tuyến' : 'Đồng bộ đám mây'}</span>
            </div>

            {/* Add Document Button */}
            <button
              id="header-add-doc-btn"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1d62ed] hover:bg-[#1853cc] active:bg-[#1546b5] text-white shadow-sm shadow-blue-600/30 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Thêm tài liệu</span>
              <span className="sm:hidden">Thêm</span>
            </button>

            {/* Admin status / Login button */}
            {isAdmin ? (
              <div className="flex items-center gap-1.5 bg-blue-950/60 border border-blue-800/80 rounded-xl p-1 pr-2 sm:pr-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#1d62ed] text-white flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-blue-200 leading-tight">Quản trị viên</div>
                  <div className="text-[10px] text-blue-400 font-medium">Đầy đủ quyền</div>
                </div>
                <button
                  id="admin-change-pass-btn"
                  onClick={onOpenChangePasswordModal}
                  className="ml-1 text-xs text-blue-300 hover:text-white font-medium px-2 py-1 rounded-lg hover:bg-blue-900/50 transition-colors flex items-center gap-1 cursor-pointer"
                  title="Thay đổi mật khẩu quản trị viên"
                >
                  <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                  <span className="hidden md:inline">Đổi MK</span>
                </button>
                <button
                  id="admin-logout-btn"
                  onClick={onLogout}
                  className="text-xs text-slate-400 hover:text-rose-400 font-medium px-1.5 py-0.5 rounded hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Đăng xuất quyền quản trị"
                >
                  Thoát
                </button>
              </div>
            ) : (
              <button
                id="header-admin-login-btn"
                onClick={onOpenAuthModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-200 bg-[#222834] hover:bg-[#28313f] active:bg-[#1a202a] border border-[#374355] transition-colors cursor-pointer"
                title="Đăng nhập quản trị viên"
              >
                <Shield className="w-4 h-4 text-slate-300" />
                <span className="hidden sm:inline">Đăng nhập Quản trị</span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}

          </div>

        </div>

        {/* Mobile search bar */}
        <div className="pb-3 md:hidden">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="mobile-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm kiếm tài liệu, giáo án..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-[#222834] text-slate-100 placeholder:text-slate-400 rounded-xl border border-[#374355] focus:border-[#3b82f6] focus:bg-[#1a202a] transition-all outline-none"
            />
          </div>
        </div>

      </div>
    </header>
  );
};

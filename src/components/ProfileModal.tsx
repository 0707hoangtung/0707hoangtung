import React, { useState, useRef } from 'react';
import { 
  X, 
  User, 
  Save, 
  GraduationCap, 
  School, 
  Mail, 
  Phone, 
  MessageSquareQuote,
  Users,
  KeyRound,
  Upload,
  Camera,
  Trash2,
  Link,
  Sparkles
} from 'lucide-react';
import { TeacherProfile } from '../types';
import { storageService } from '../services/storageService';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TeacherProfile;
  onSave: (updated: Partial<TeacherProfile>) => Promise<void>;
  isAdmin: boolean;
  onOpenChangePassword?: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSave,
  isAdmin,
  onOpenChangePassword,
}) => {
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [subject, setSubject] = useState(profile.subject);
  const [school, setSchool] = useState(profile.school);
  const [academicYear, setAcademicYear] = useState(profile.academicYear);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [homeroomClass, setHomeroomClass] = useState(profile.homeroomClass || '');
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || '');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Handle local image file upload
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check if image
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn một tệp hình ảnh (.jpg, .png, .webp, .gif)');
      return;
    }

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Data = reader.result as string;
        try {
          // Attempt server upload
          const uploadRes = await storageService.uploadFile(file.name, base64Data, file.type.replace('image/', ''));
          setAvatarUrl(uploadRes.fileUrl || base64Data);
        } catch {
          // Fallback to data URL
          setAvatarUrl(base64Data);
        }
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Error reading avatar file:', err);
      setIsUploading(false);
    }
  };

  const handleApplyCustomUrl = () => {
    if (customUrl.trim()) {
      setAvatarUrl(customUrl.trim());
      setShowUrlInput(false);
      setCustomUrl('');
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;

    setIsSaving(true);
    try {
      await onSave({
        name,
        title,
        subject,
        school,
        academicYear,
        email,
        phone,
        homeroomClass,
        bio,
        avatarUrl,
      });
      onClose();
    } catch {
      // error handled
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <div className="relative z-10 w-full max-w-xl bg-[#181d26] rounded-3xl shadow-2xl border border-[#313a4a] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#313a4a] bg-[#1c222c] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-950/80 border border-blue-800 text-blue-400 flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {isAdmin ? 'Thông tin Hồ sơ & Ảnh đại diện' : 'Hồ sơ Giáo viên (Chỉ xem)'}
              </h3>
              <p className="text-xs text-slate-400">
                {isAdmin ? 'Chỉnh sửa ảnh đại diện, thông tin cá nhân và tổ bộ môn' : 'Đăng nhập quyền quản trị để thay đổi thông tin'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5">
          
          {/* Avatar Upload / Selection Card */}
          <div className="p-4 rounded-2xl bg-[#222834] border border-[#374355] flex flex-col sm:flex-row items-center gap-4">
            
            {/* Avatar Preview */}
            <div className="relative group shrink-0">
              <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-gradient-to-tr from-[#1d62ed] to-sky-400 p-0.5 shadow-md overflow-hidden">
                <div className="w-full h-full bg-[#181d26] rounded-2xl flex items-center justify-center overflow-hidden">
                  {avatarUrl ? (
                    <img 
                      src={avatarUrl.startsWith('/uploads/') ? `/api/preview-file/${avatarUrl.replace('/uploads/', '')}` : avatarUrl} 
                      alt="Ảnh đại diện" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <User className="w-10 h-10 text-slate-400" />
                  )}
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-[#1d62ed] hover:bg-[#1853cc] text-white shadow-md text-xs cursor-pointer"
                  title="Chọn ảnh từ thiết bị"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Avatar Controls */}
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                  Ảnh đại diện giáo viên
                </h4>
                {avatarUrl && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-950 text-blue-300 border border-blue-800">
                    Đã chọn ảnh
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-400">
                Tải ảnh chân dung của Thầy/Cô (hỗ trợ JPG, PNG, WEBP) hoặc chèn link ảnh.
              </p>

              {isAdmin && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageFileChange}
                    accept="image/png, image/jpeg, image/jpg, image/webp, image/gif"
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1d62ed] hover:bg-[#1853cc] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Đang tải lên...' : 'Tải ảnh từ máy'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowUrlInput(!showUrlInput)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181d26] hover:bg-[#28313f] text-slate-200 border border-[#374355] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Link className="w-3.5 h-3.5 text-slate-400" />
                    <span>Chèn link URL</span>
                  </button>

                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-400 hover:bg-rose-950/50 border border-rose-800/80 text-xs font-medium transition-colors cursor-pointer"
                      title="Xóa ảnh đại diện hiện tại"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa ảnh</span>
                    </button>
                  )}
                </div>
              )}

              {/* URL Input subform */}
              {showUrlInput && isAdmin && (
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="url"
                    placeholder="https://example.com/my-photo.jpg"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-[#374355] text-xs bg-[#181d26] text-white focus:border-[#3b82f6] outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomUrl}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </div>
              )}

            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Họ và tên giáo viên
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm font-semibold text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Chức danh / Vị trí
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Bộ môn giảng dạy
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Đơn vị / Trường công tác
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Năm học áp dụng
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Lớp Chủ nhiệm (nếu có)
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={homeroomClass}
                onChange={(e) => setHomeroomClass(e.target.value)}
                placeholder="11A11"
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Email liên hệ
              </label>
              <input
                type="email"
                disabled={!isAdmin}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Số điện thoại
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Phương châm / Lời tựa giáo dục
            </label>
            <textarea
              rows={3}
              disabled={!isAdmin}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none disabled:opacity-75 resize-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-[#313a4a] flex items-center justify-between gap-3">
            <div>
              {isAdmin && onOpenChangePassword && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenChangePassword();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-300 bg-blue-950/70 hover:bg-blue-900/80 border border-blue-800 transition-colors cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-blue-400" />
                  <span>Đổi mật khẩu quản trị</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-300 hover:bg-[#222834] transition-colors cursor-pointer"
              >
                Đóng
              </button>
              {isAdmin && (
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#1d62ed] hover:bg-[#1853cc] active:bg-[#1444a7] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'Đang lưu...' : 'Lưu thông tin'}</span>
                </button>
              )}
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};


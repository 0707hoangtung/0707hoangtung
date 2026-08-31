import React, { useState } from 'react';
import { 
  ShieldCheck, 
  X, 
  KeyRound, 
  Lock, 
  Check, 
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { storageService } from '../services/storageService';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg('Vui lòng nhập mật khẩu quản trị.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const result = await storageService.login(password.trim(), rememberMe);
      if (result.success) {
        onSuccess();
        onClose();
        setPassword('');
      } else {
        setErrorMsg(result.message || 'Mật khẩu quản trị viên không chính xác.');
      }
    } catch (err: any) {
      setErrorMsg('Có lỗi xảy ra khi xác thực. Vui lòng kiểm tra lại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <div className="relative z-10 w-full max-w-md bg-[#181d26] rounded-3xl shadow-2xl border border-[#313a4a] overflow-hidden">
        
        {/* Top visual decoration */}
        <div className="bg-gradient-to-tr from-[#164ebf] via-[#1d62ed] to-[#256cf6] p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center mx-auto mb-3 text-white shadow-inner">
            <Lock className="w-7 h-7" />
          </div>

          <h3 className="text-lg sm:text-xl font-bold tracking-tight">
            Xác thực Quyền Quản Trị
          </h3>
          <p className="text-xs text-blue-100 mt-1">
            Đăng nhập để thêm, chỉnh sửa, xóa và quản lý toàn bộ hồ sơ giáo viên.
          </p>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Mật khẩu giáo viên *
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password-input"
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị..."
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#374355] bg-[#222834] text-sm font-semibold text-white focus:border-[#3b82f6] focus:ring-2 focus:ring-blue-500/20 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember session checkbox */}
          <div className="flex items-center text-xs">
            <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 rounded text-[#1d62ed] focus:ring-blue-500 border-slate-600 bg-[#222834]"
              />
              <span>Ghi nhớ phiên đăng nhập</span>
            </label>
          </div>

          <div className="pt-2">
            <button
              id="admin-login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-[#1d62ed] hover:bg-[#1853cc] active:bg-[#1444a7] shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Đang xác thực...' : 'Đăng nhập Quản trị'}</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Upload, 
  RotateCcw, 
  Database, 
  ShieldCheck, 
  Check, 
  AlertCircle,
  FileJson,
  HardDrive
} from 'lucide-react';
import { storageService } from '../services/storageService';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  onDataRestored: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  isAdmin,
  onDataRestored,
}) => {
  const [importing, setImporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleExport = async () => {
    try {
      const res = await storageService.getDocuments();
      const profile = await storageService.getProfile();
      const backupData = {
        app: 'HỒ SƠ CÁ NHÂN GIÁO VIÊN',
        version: '2.5',
        exportedAt: new Date().toISOString(),
        profile,
        documents: res.documents,
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute(
        'download',
        `HoSoGiaoVien_Backup_${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setStatusMsg({
        type: 'success',
        text: 'Đã xuất file sao lưu dữ liệu JSON thành công về máy!',
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: 'Có lỗi khi xuất file sao lưu.' });
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAdmin) {
      setStatusMsg({
        type: 'error',
        text: 'Bạn cần đăng nhập quyền Quản trị viên để khôi phục dữ liệu.',
      });
      return;
    }

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json.documents || !Array.isArray(json.documents)) {
          throw new Error('Tệp không đúng định dạng sao lưu hồ sơ giáo viên.');
        }

        // Save into server
        const token = storageService.getAdminToken();
        const response = await fetch('/api/backup/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ data: json }),
        });

        if (response.ok) {
          setStatusMsg({
            type: 'success',
            text: `Khôi phục thành công ${json.documents.length} tài liệu từ tệp sao lưu!`,
          });
          onDataRestored();
        } else {
          throw new Error('Lỗi từ máy chủ khi nhập dữ liệu.');
        }
      } catch (err: any) {
        setStatusMsg({ type: 'error', text: err.message || 'Lỗi khi nhập dữ liệu sao lưu.' });
      } finally {
        setImporting(false);
      }
    };
    reader.readAsText(file);
  };

  const handleResetSample = async () => {
    if (!isAdmin) {
      setStatusMsg({
        type: 'error',
        text: 'Cần quyền quản trị viên để khôi phục dữ liệu mẫu ban đầu.',
      });
      return;
    }

    if (window.confirm('Bạn có chắc chắn muốn nạp lại bộ dữ liệu mẫu ban đầu (chuẩn CV 5512 và PPCT)?')) {
      try {
        await storageService.restoreSampleData();
        setStatusMsg({
          type: 'success',
          text: 'Đã khôi phục lại dữ liệu mẫu giáo án & hồ sơ ban đầu.',
        });
        onDataRestored();
      } catch {
        setStatusMsg({ type: 'error', text: 'Không thể khôi phục dữ liệu mẫu.' });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <div className="relative z-10 w-full max-w-lg bg-[#181d26] rounded-3xl shadow-2xl border border-[#313a4a] overflow-hidden">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#313a4a] bg-[#1c222c] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-950/80 border border-blue-800 text-blue-400 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                Lưu trữ & Sao lưu Dữ liệu
              </h3>
              <p className="text-xs text-slate-400">
                Lưu trữ vĩnh viễn trên mạng Internet & đồng bộ đa thiết bị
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

        {/* Body */}
        <div className="p-6 space-y-5">
          
          {statusMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 ${
                statusMsg.type === 'success'
                  ? 'bg-blue-950/60 border border-blue-800 text-blue-200'
                  : 'bg-rose-950/60 border border-rose-800 text-rose-200'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <Check className="w-4 h-4 text-blue-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Storage Guarantee Card */}
          <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-800/80 space-y-2">
            <div className="flex items-center gap-2 text-blue-300 font-bold text-sm">
              <HardDrive className="w-4 h-4 text-blue-400" />
              <span>Bảo vệ Dữ liệu Vĩnh Viễn</span>
            </div>
            <p className="text-xs text-blue-200/80 leading-relaxed">
              Mọi giáo án, tài liệu và kế hoạch cá nhân của thầy cô được ghi nhận và lưu trữ liên tục vào cơ sở dữ liệu máy chủ đám mây. Khi mất kết nối mạng hay tải lại trang, dữ liệu vẫn được bảo toàn nguyên vẹn và tự động đồng bộ.
            </p>
          </div>

          {/* Action List */}
          <div className="space-y-3">
            
            {/* Export Backup JSON */}
            <div className="p-4 rounded-2xl border border-[#313a4a] bg-[#222834] flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-white">Xuất file sao lưu (JSON)</div>
                <div className="text-xs text-slate-400">Tải về máy toàn bộ tài liệu và hồ sơ cá nhân</div>
              </div>
              <button
                id="export-backup-btn"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-300 bg-blue-950/80 hover:bg-blue-900 border border-blue-800 transition-colors shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Xuất file</span>
              </button>
            </div>

            {/* Import Backup JSON */}
            {isAdmin && (
              <div className="p-4 rounded-2xl border border-[#313a4a] bg-[#222834] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-white">Nhập dữ liệu sao lưu</div>
                  <div className="text-xs text-slate-400">Khôi phục hồ sơ từ tệp JSON đã lưu trước đó</div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-300 bg-blue-950/80 hover:bg-blue-900 border border-blue-800 transition-colors shrink-0 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{importing ? 'Đang nạp...' : 'Chọn tệp JSON'}</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    disabled={importing}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* Reset to initial seed */}
            {isAdmin && (
              <div className="p-4 rounded-2xl border border-[#313a4a] bg-[#222834] flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-white">Dữ liệu mẫu ban đầu</div>
                  <div className="text-xs text-slate-400">Nạp lại giáo án 10-11-12 và hồ sơ mẫu chuẩn CV 5512</div>
                </div>
                <button
                  id="restore-sample-data-btn"
                  onClick={handleResetSample}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 bg-[#181d26] hover:bg-[#28313f] border border-[#374355] transition-colors shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Khôi phục mẫu</span>
                </button>
              </div>
            )}

          </div>

          {/* Footer */}
          <div className="pt-2 text-center">
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-300 bg-[#222834] hover:bg-[#28313f] border border-[#374355] transition-colors cursor-pointer"
            >
              Đóng cửa sổ
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};

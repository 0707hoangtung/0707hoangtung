import React from 'react';
import { Trash2, X, AlertTriangle } from 'lucide-react';
import { DocumentItem } from '../types';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  document: DocumentItem | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isDeleting: boolean;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  document,
  onClose,
  onConfirm,
  isDeleting,
}) => {
  if (!isOpen || !document) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" 
        onClick={isDeleting ? undefined : onClose} 
      />

      {/* Modal Box */}
      <div className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-rose-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-rose-700">
            <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 leading-tight">Xác nhận xóa tài liệu</h3>
              <p className="text-xs text-rose-700">Hành động này không thể hoàn tác</p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-sm text-slate-600">
          <p>
            Quý thầy cô có chắc chắn muốn xóa vĩnh viễn tài liệu sau khỏi hệ thống?
          </p>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="font-bold text-slate-900 text-sm line-clamp-2">
              {document.title}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-medium">
                {document.subCategoryName}
              </span>
              <span>•</span>
              <span>{document.schoolYear}</span>
              {document.fileName && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[180px] text-slate-600 font-mono">
                    {document.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 italic">
            Tài liệu sẽ bị gỡ bỏ hoàn toàn khỏi cơ sở dữ liệu trên máy chủ và kho lưu trữ cá nhân.
          </p>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            id="confirm-delete-action-btn"
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 shadow-sm shadow-rose-600/20 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isDeleting ? 'Đang xóa...' : 'Đồng ý xóa vĩnh viễn'}</span>
          </button>
        </div>

      </div>
    </div>
  );
};

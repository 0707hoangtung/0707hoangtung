import React, { useState } from 'react';
import { 
  X, 
  Download, 
  ExternalLink, 
  Calendar, 
  Clock, 
  Tag, 
  User, 
  Printer, 
  FileText, 
  Star,
  CheckCircle,
  Copy,
  Paperclip,
  Trash2,
  FileCode,
  FileSpreadsheet,
  Eye,
  Info
} from 'lucide-react';
import { DocumentItem } from '../types';
import { exportDocumentToWord, exportDocumentToPdf, downloadOriginalDocument } from '../utils/documentExport';
import { DocumentPreviewViewer } from './DocumentPreviewViewer';

interface DocumentModalProps {
  document: DocumentItem | null;
  onClose: () => void;
  onEdit?: (doc: DocumentItem) => void;
  onDelete?: (id: string) => void;
  isAdmin?: boolean;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  document,
  onClose,
  onEdit,
  onDelete,
  isAdmin,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'info'>('preview');

  if (!document) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadOriginal = () => {
    downloadOriginalDocument(document, document.author || 'Thầy Hoàng Tùng');
  };

  const handleDownloadWord = () => {
    exportDocumentToWord(document, document.author || 'Thầy Hoàng Tùng');
  };

  const handleDownloadPdf = () => {
    exportDocumentToPdf(document, document.author || 'Thầy Hoàng Tùng');
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(document.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity" 
        onClick={onClose} 
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-5xl bg-[#181d26] rounded-3xl shadow-2xl border border-[#313a4a] overflow-hidden flex flex-col max-h-[95vh] h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#313a4a] bg-[#1c222c] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-blue-950/80 text-blue-300 border border-blue-800">
                {document.subCategoryName}
              </span>
              <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-[#222834] text-slate-300 uppercase border border-[#374355]">
                {document.fileType}
              </span>
              {document.grade && (
                <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-[#222834] text-slate-300 border border-[#374355]">
                  Khối {document.grade}
                </span>
              )}
              {document.pinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-950/60 text-amber-300 border border-amber-800">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  Đã ghim
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-white leading-snug truncate">
              {document.title}
            </h2>
          </div>

          {/* Tab Switcher & Close */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-[#222834] p-1 rounded-xl text-xs font-bold border border-[#374355]">
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'preview' ? 'bg-[#181d26] text-blue-400 shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Xem trước</span>
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'info' ? 'bg-[#181d26] text-blue-400 shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>Thông tin</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-3 sm:p-5 bg-[#222834]">
          
          {activeTab === 'preview' ? (
            /* PREVIEW TAB */
            <div className="w-full h-full flex flex-col">
              <DocumentPreviewViewer
                document={document}
                className="w-full h-full flex-1"
                showHeaderControls={true}
              />
            </div>
          ) : (
            /* INFO & METADATA TAB */
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#181d26] rounded-2xl border border-[#313a4a] shadow-xs">
              
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-[#222834] border border-[#374355] text-xs sm:text-sm">
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Năm học</span>
                  <span className="font-semibold text-slate-200">{document.schoolYear}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Học kỳ</span>
                  <span className="font-semibold text-slate-200">{document.semester || 'Cả năm'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Người tạo</span>
                  <span className="font-semibold text-slate-200">{document.author || 'Thầy Hoàng Tùng'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Dung lượng</span>
                  <span className="font-semibold text-slate-200">{document.fileSize || '1.0 MB'}</span>
                </div>
              </div>

              {/* Direct Download Options Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-blue-950/40 border border-blue-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase font-bold text-blue-400 tracking-wider flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-blue-400" />
                    <span>Tùy chọn tải xuống & Định dạng tệp</span>
                  </h4>
                  <span className="text-[11px] text-blue-300 font-medium">Bản gốc / MS Word / PDF</span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* If original file exists, show primary download button */}
                  {document.fileUrl && (
                    <button
                      id="doc-download-original-btn"
                      onClick={handleDownloadOriginal}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#1d62ed] hover:bg-[#1853cc] text-white shadow-xs transition-all cursor-pointer"
                      title="Tải về tệp gốc nguyên bản bạn đã tải lên"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải tệp gốc: {document.fileName || `${document.title}.${document.fileType || 'docx'}`}</span>
                    </button>
                  )}

                  {/* Export to Word .doc (CV 5512 template) */}
                  <button
                    id="doc-download-word-btn"
                    onClick={handleDownloadWord}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#181d26] text-blue-300 hover:bg-[#28313f] border border-blue-800 transition-colors cursor-pointer"
                    title="Xuất file Word chuẩn Công văn 5512 BGD&ĐT"
                  >
                    <FileText className="w-4 h-4 text-blue-400" />
                    <span>Xuất Word chuẩn (.doc)</span>
                  </button>

                  {/* Print / Save to PDF */}
                  <button
                    id="doc-download-pdf-btn"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#181d26] text-rose-300 hover:bg-[#28313f] border border-rose-800 transition-colors cursor-pointer"
                    title="In trực tiếp hoặc Lưu dưới dạng PDF"
                  >
                    <Printer className="w-4 h-4 text-rose-400" />
                    <span>In / Xuất PDF</span>
                  </button>

                  {/* Google Drive Link */}
                  {document.driveLink && (
                    <a
                      href={document.driveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#181d26] text-sky-300 hover:bg-[#28313f] border border-sky-800 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-sky-400" />
                      <span>Mở Google Drive</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Description */}
              {document.description && (
                <div className="space-y-1.5">
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Mô tả tóm tắt</h4>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed bg-[#222834] p-4 rounded-2xl border border-[#374355]">
                    {document.description}
                  </p>
                </div>
              )}

              {/* Text Content */}
              {document.content && (
                <div className="space-y-1.5">
                  <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider">Kế hoạch bài dạy / Ghi chú</h4>
                  <div className="p-5 rounded-2xl bg-[#222834] border border-[#374355] text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                    {document.content}
                  </div>
                </div>
              )}

              {/* Tags */}
              {document.tags && document.tags.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Từ khóa:</span>
                  {document.tags.map((tag, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-[#222834] text-slate-300 border border-[#374355]">
                      <Tag className="w-3 h-3 text-slate-400" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-[#313a4a] bg-[#1c222c] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-300 bg-[#222834] hover:bg-[#28313f] border border-[#374355] transition-colors cursor-pointer"
            >
              {copied ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Đã sao chép!' : 'Sao chép link'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <>
                {onDelete && (
                  <button
                    id="doc-modal-delete-btn"
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-400 bg-rose-950/60 hover:bg-rose-900 border border-rose-800 transition-colors cursor-pointer"
                    title="Xóa tài liệu này"
                  >
                    <Trash2 className="w-4 h-4 text-rose-400" />
                    <span>Xóa tài liệu</span>
                  </button>
                )}

                {onEdit && (
                  <button
                    id="doc-modal-edit-btn"
                    onClick={() => {
                      onClose();
                      onEdit(document);
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#1d62ed] hover:bg-[#1853cc] transition-colors cursor-pointer"
                  >
                    Chỉnh sửa
                  </button>
                )}
              </>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 bg-[#222834] hover:bg-[#28313f] border border-[#374355] transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

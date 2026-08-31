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
      <div className="relative z-10 w-full max-w-5xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] h-[90vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-blue-50 text-[#1d62ed] border border-blue-200">
                {document.subCategoryName}
              </span>
              <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-slate-700 uppercase border border-slate-200">
                {document.fileType}
              </span>
              {document.grade && (
                <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  Khối {document.grade}
                </span>
              )}
              {document.pinned && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  Đã ghim
                </span>
              )}
            </div>

            <h2 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 leading-snug truncate">
              {document.title}
            </h2>
          </div>

          {/* Tab Switcher & Close */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
              <button
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'preview' ? 'bg-white text-[#1d62ed] shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Xem trước</span>
              </button>
              <button
                onClick={() => setActiveTab('info')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === 'info' ? 'bg-white text-[#1d62ed] shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>Thông tin</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-hidden flex flex-col p-3 sm:p-5 bg-slate-100/70">
          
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
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
              
              {/* Metadata Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Năm học</span>
                  <span className="font-semibold text-slate-800">{document.schoolYear}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Học kỳ</span>
                  <span className="font-semibold text-slate-800">{document.semester || 'Cả năm'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Người tạo</span>
                  <span className="font-semibold text-slate-800">{document.author || 'Thầy Hoàng Tùng'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px] uppercase font-bold">Dung lượng</span>
                  <span className="font-semibold text-slate-800">{document.fileSize || '1.0 MB'}</span>
                </div>
              </div>

              {/* Direct Download Options Banner */}
              <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs uppercase font-bold text-[#1d62ed] tracking-wider flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-[#1d62ed]" />
                    <span>Tùy chọn tải xuống & Định dạng tệp</span>
                  </h4>
                  <span className="text-[11px] text-blue-600 font-medium">Bản gốc / MS Word / PDF</span>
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
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white text-blue-700 hover:bg-blue-50 border border-blue-200 transition-colors cursor-pointer"
                    title="Xuất file Word chuẩn Công văn 5512 BGD&ĐT"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Xuất Word chuẩn (.doc)</span>
                  </button>

                  {/* Print / Save to PDF */}
                  <button
                    id="doc-download-pdf-btn"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                    title="In trực tiếp hoặc Lưu dưới dạng PDF"
                  >
                    <Printer className="w-4 h-4 text-rose-600" />
                    <span>In / Xuất PDF</span>
                  </button>

                  {/* Google Drive Link */}
                  {document.driveLink && (
                    <a
                      href={document.driveLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-white text-sky-700 hover:bg-sky-50 border border-sky-200 transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-sky-600" />
                      <span>Mở Google Drive</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Description */}
              {document.description && (
                <div className="space-y-1.5">
                  <h4 className="text-xs uppercase font-bold text-slate-500 tracking-wider">Mô tả tóm tắt</h4>
                  <p className="text-sm sm:text-base text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    {document.description}
                  </p>
                </div>
              )}

              {/* Text Content */}
              {document.content && (
                <div className="space-y-1.5">
                  <h4 className="text-xs uppercase font-bold text-slate-500 tracking-wider">Kế hoạch bài dạy / Ghi chú</h4>
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                    {document.content}
                  </div>
                </div>
              )}

              {/* Tags */}
              {document.tags && document.tags.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Từ khóa:</span>
                  {document.tags.map((tag, i) => (
                    <span key={i} className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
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
        <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              {copied ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
                    title="Xóa tài liệu này"
                  >
                    <Trash2 className="w-4 h-4 text-rose-600" />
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
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-200 hover:bg-slate-300 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

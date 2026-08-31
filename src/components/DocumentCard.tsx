import React, { useState } from 'react';
import { 
  FileText, 
  ExternalLink, 
  Download, 
  Star, 
  Trash2, 
  Edit, 
  Calendar, 
  Clock, 
  Tag,
  Paperclip,
  Share2,
  Printer,
  Eye
} from 'lucide-react';
import { DocumentItem, FileType } from '../types';
import { exportDocumentToWord, exportDocumentToPdf, downloadOriginalDocument } from '../utils/documentExport';

interface DocumentCardProps {
  document: DocumentItem;
  isAdmin: boolean;
  onView: (doc: DocumentItem) => void;
  onEdit: (doc: DocumentItem) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  isAdmin,
  onView,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  // Format file icon and color
  const getFileTypeBadge = (type: FileType) => {
    switch (type) {
      case 'pdf':
        return {
          bg: 'bg-rose-500 text-white border-rose-400/60',
          label: 'PDF',
        };
      case 'docx':
        return {
          bg: 'bg-white text-[#1d62ed] border-white/80',
          label: 'WORD DOCX',
        };
      case 'xlsx':
        return {
          bg: 'bg-emerald-500 text-white border-emerald-400/60',
          label: 'EXCEL',
        };
      case 'pptx':
        return {
          bg: 'bg-amber-500 text-white border-amber-400/60',
          label: 'POWERPOINT',
        };
      case 'link':
        return {
          bg: 'bg-sky-400 text-slate-900 border-sky-300',
          label: 'DRIVE LINK',
        };
      default:
        return {
          bg: 'bg-white/25 text-white border-white/40',
          label: 'BÀI SOẠN',
        };
    }
  };

  const fileBadge = getFileTypeBadge(document.fileType);

  // Format creation date
  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
    } catch {
      return iso;
    }
  };

  const handleDownloadWord = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setShowDownloadMenu(false);
    exportDocumentToWord(document, document.author || 'Thầy Hoàng Tùng');
  };

  const handleDownloadPdf = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setShowDownloadMenu(false);
    exportDocumentToPdf(document, document.author || 'Thầy Hoàng Tùng');
  };

  return (
    <div 
      id={`doc-card-${document.id}`}
      className={`group relative rounded-2xl border transition-all duration-200 hover:shadow-xl hover:shadow-blue-600/20 hover:-translate-y-0.5 flex flex-col justify-between overflow-hidden ${
        document.pinned 
          ? 'border-amber-300 ring-2 ring-amber-300/50 bg-gradient-to-b from-[#256cf6] via-[#1e61ea] to-[#174ec7] shadow-lg shadow-blue-600/25' 
          : 'bg-[#1d62ed] border-blue-400/40 hover:border-blue-300 shadow-md shadow-blue-600/15'
      }`}
    >
      
      {/* Top Banner / Badges */}
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between gap-3 mb-3">
          
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Subcategory badge */}
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-white/20 text-white border border-white/30 backdrop-blur-xs">
              {document.subCategoryName}
            </span>

            {/* File type badge */}
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-extrabold border shadow-2xs ${fileBadge.bg}`}>
              {fileBadge.label}
            </span>

            {/* Semester badge */}
            {document.semester && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-white/15 text-blue-50 border border-white/20">
                {document.semester}
              </span>
            )}
          </div>

          {/* Pin Button */}
          {isAdmin ? (
            <button
              id={`pin-btn-${document.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(document.id);
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                document.pinned 
                  ? 'text-amber-300 hover:bg-white/20 bg-white/15' 
                  : 'text-white/60 hover:text-amber-300 hover:bg-white/15'
              }`}
              title={document.pinned ? 'Bỏ ghim tài liệu' : 'Ghim tài liệu quan trọng lên đầu'}
            >
              <Star className={`w-4 h-4 ${document.pinned ? 'fill-amber-300 text-amber-300' : ''}`} />
            </button>
          ) : document.pinned ? (
            <div className="p-1 text-amber-300" title="Tài liệu được ghim nổi bật">
              <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
            </div>
          ) : null}

        </div>

        {/* Title */}
        <h3 
          onClick={() => onView(document)}
          className="text-base sm:text-lg font-bold text-white line-clamp-2 leading-snug cursor-pointer group-hover:text-blue-100 transition-colors"
          title={document.title}
        >
          {document.title}
        </h3>

        {/* Description */}
        {document.description && (
          <p className="mt-2 text-xs sm:text-sm text-blue-100/90 line-clamp-2 leading-relaxed">
            {document.description}
          </p>
        )}

        {/* Tags */}
        {document.tags && document.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3">
            {document.tags.slice(0, 3).map((tag, idx) => (
              <span 
                key={idx} 
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-50 bg-white/15 px-2 py-0.5 rounded-md border border-white/25"
              >
                <Tag className="w-2.5 h-2.5 text-blue-200" />
                {tag}
              </span>
            ))}
            {document.tags.length > 3 && (
              <span className="text-[10px] text-blue-200 font-medium">
                +{document.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Metadata & Actions Footer */}
      <div className="px-5 py-3.5 bg-[#164ec7] border-t border-blue-400/30 flex items-center justify-between gap-3 text-xs text-blue-100 relative">
        
        {/* Left: Metadata info */}
        <div className="flex items-center gap-3 truncate">
          <div className="flex items-center gap-1 shrink-0" title="Năm học">
            <Calendar className="w-3.5 h-3.5 text-blue-200" />
            <span className="text-white font-medium">{document.schoolYear}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0 text-blue-200" title="Ngày tạo">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatDate(document.createdAt)}</span>
          </div>

          {document.fileName && (
            <div className="hidden sm:flex items-center gap-1 truncate text-blue-200" title={document.fileName}>
              <Paperclip className="w-3.5 h-3.5 shrink-0 text-blue-200" />
              <span className="truncate max-w-[120px]">{document.fileName}</span>
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          
          {/* Quick Download Dropdown */}
          <div className="relative">
            <button
              id={`quick-download-btn-${document.id}`}
              onClick={(e) => {
                e.stopPropagation();
                setShowDownloadMenu(!showDownloadMenu);
              }}
              className="p-1.5 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="Tải xuống tài liệu (Word / PDF)"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {showDownloadMenu && (
              <div 
                className="absolute right-0 bottom-full mb-1 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-30 text-xs text-slate-700 space-y-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {document.fileUrl && (
                  <button
                    onClick={() => {
                      downloadOriginalDocument(document);
                      setShowDownloadMenu(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-bold text-[#1d62ed]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="truncate">Tải tệp gốc ({document.fileName || 'Đính kèm'})</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    handleDownloadWord();
                    setShowDownloadMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium text-slate-800"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span>Xuất Word (.doc chuẩn)</span>
                </button>

                <button
                  onClick={() => {
                    handleDownloadPdf();
                    setShowDownloadMenu(false);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer font-medium text-slate-800"
                >
                  <Printer className="w-3.5 h-3.5 text-rose-600" />
                  <span>In / Lưu PDF</span>
                </button>
              </div>
            )}
          </div>

          <button
            id={`view-btn-${document.id}`}
            onClick={() => onView(document)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#1d62ed] bg-white hover:bg-blue-50 active:bg-blue-100 transition-colors cursor-pointer border border-white/80 shadow-xs"
            title="Mở cửa sổ xem trước tài liệu (Word / PDF)"
          >
            <Eye className="w-3.5 h-3.5 text-[#1d62ed]" />
            <span>Xem trước</span>
          </button>

          {document.driveLink && (
            <a
              href={document.driveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-white hover:text-white hover:bg-white/20 transition-colors"
              title="Mở liên kết Drive / Bộ tài liệu gốc"
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {/* Admin Edit & Delete buttons */}
          {isAdmin && (
            <div className="flex items-center gap-1 border-l border-blue-400/40 pl-1.5 ml-0.5">
              <button
                id={`edit-btn-${document.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(document);
                }}
                className="p-1.5 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
                title="Chỉnh sửa tài liệu"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>

              <button
                id={`delete-btn-${document.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(document.id);
                }}
                className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-rose-500/40 transition-colors cursor-pointer"
                title="Xóa tài liệu này"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};

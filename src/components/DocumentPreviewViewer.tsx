import React, { useEffect, useRef, useState } from 'react';
import { 
  FileText, 
  Download, 
  ExternalLink, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2, 
  Printer, 
  RefreshCw, 
  Eye, 
  Check, 
  Copy,
  AlertCircle,
  FileCheck
} from 'lucide-react';
import * as docx from 'docx-preview';
import { DocumentItem } from '../types';
import { downloadOriginalDocument, exportDocumentToWord, exportDocumentToPdf } from '../utils/documentExport';
import { PdfViewer } from './PdfViewer';

interface DocumentPreviewViewerProps {
  document: DocumentItem;
  fileBuffer?: ArrayBuffer | null;
  fileUrlOverride?: string;
  className?: string;
  showHeaderControls?: boolean;
}

export const DocumentPreviewViewer: React.FC<DocumentPreviewViewerProps> = ({
  document: doc,
  fileBuffer,
  fileUrlOverride,
  className = '',
  showHeaderControls = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loadingDocx, setLoadingDocx] = useState<boolean>(false);
  const [docxRendered, setDocxRendered] = useState<boolean>(false);
  const [docxError, setDocxError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const fileUrl = fileUrlOverride || doc.fileUrl;
  const isPdf = doc.fileType === 'pdf' || doc.fileName?.toLowerCase().endsWith('.pdf') || fileUrl?.toLowerCase().includes('.pdf');
  const isDocx = doc.fileType === 'docx' || doc.fileType === 'doc' || doc.fileName?.toLowerCase().endsWith('.docx') || doc.fileName?.toLowerCase().endsWith('.doc');

  // Direct fetch and render for Word (.docx) documents
  useEffect(() => {
    let isMounted = true;

    async function renderDocx() {
      if (!isDocx || !containerRef.current) return;

      setLoadingDocx(true);
      setDocxError('');
      setDocxRendered(false);

      try {
        let buffer: ArrayBuffer | null = fileBuffer || null;

        if (!buffer && fileUrl) {
          if (fileUrl.startsWith('data:')) {
            // Convert data URL to ArrayBuffer
            const base64 = fileUrl.split(';base64,')[1];
            if (base64) {
              const binaryString = window.atob(base64);
              const bytes = new Uint8Array(binaryString.length);
              for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
              }
              buffer = bytes.buffer;
            }
          } else {
            // Fetch from server
            const fetchUrl = fileUrl.startsWith('/uploads/') 
              ? `/api/preview-file/${fileUrl.replace('/uploads/', '')}`
              : fileUrl;
            const res = await fetch(fetchUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            buffer = await res.arrayBuffer();
          }
        }

        if (buffer && containerRef.current && isMounted) {
          containerRef.current.innerHTML = '';
          await docx.renderAsync(buffer, containerRef.current, undefined, {
            className: 'docx-preview-rendered',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false,
            ignoreFonts: false,
            breakPages: true,
            renderHeaders: true,
            renderFooters: true,
            renderFootnotes: true,
            renderEndnotes: true,
            useBase64URL: true,
          });
          if (isMounted) {
            setDocxRendered(true);
          }
        }
      } catch (err: any) {
        console.warn('Docx rendering error:', err);
        if (isMounted) {
          setDocxError(err.message || 'Không thể hiển thị định dạng Word trực tiếp');
        }
      } finally {
        if (isMounted) {
          setLoadingDocx(false);
        }
      }
    }

    renderDocx();

    return () => {
      isMounted = false;
    };
  }, [fileUrl, fileBuffer, isDocx]);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 15, 180));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 15, 60));
  const handleResetZoom = () => setZoom(100);

  const handleCopyText = () => {
    const textToCopy = doc.content || containerRef.current?.innerText || '';
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const pdfPreviewUrl = fileUrl 
    ? (fileUrl.startsWith('/uploads/') 
        ? `/api/preview-file/${fileUrl.replace('/uploads/', '')}#toolbar=1&navpanes=1` 
        : `${fileUrl}#toolbar=1`)
    : '';

  return (
    <div className={`flex flex-col bg-[#181d26] rounded-2xl border border-[#313a4a] overflow-hidden shadow-inner ${className} ${isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : ''}`}>
      
      {/* Top Viewer Control Bar */}
      {showHeaderControls && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#141820] text-white select-none border-b border-[#313a4a] text-xs">
          
          {/* File Label & Type Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded font-bold uppercase text-[10px] bg-blue-600 text-white">
              {doc.fileType || (isPdf ? 'PDF' : 'DOCX')}
            </span>
            <span className="font-medium text-slate-200 truncate max-w-[220px] sm:max-w-md">
              {doc.fileName || doc.title}
            </span>
          </div>

          {/* Viewer Actions Toolbar */}
          <div className="flex items-center gap-1.5 ml-auto">
            {/* Zoom Controls (for Word/HTML) */}
            {isDocx && (
              <div className="flex items-center gap-1 bg-[#222834] rounded-lg p-0.5 border border-[#374355]">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  title="Thu nhỏ (-15%)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="px-1.5 text-[11px] font-mono text-slate-200 hover:text-white cursor-pointer"
                  title="Đặt lại 100%"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="p-1 rounded text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  title="Phóng to (+15%)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Copy Text */}
            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#222834] hover:bg-[#28313f] text-slate-200 hover:text-white border border-[#374355] transition-colors cursor-pointer"
              title="Sao chép nội dung văn bản"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-blue-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden sm:inline">{copied ? 'Đã chép' : 'Sao chép'}</span>
            </button>

            {/* Download Original File */}
            <button
              type="button"
              onClick={() => downloadOriginalDocument(doc)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1d62ed] hover:bg-[#1853cc] text-white font-bold transition-colors cursor-pointer"
              title="Tải về tệp gốc nguyên bản"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tải tệp gốc</span>
            </button>

            {/* Open in new tab (External) */}
            {fileUrl && (
              <a
                href={fileUrl.startsWith('/uploads/') ? `/api/preview-file/${fileUrl.replace('/uploads/', '')}` : fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg bg-[#222834] hover:bg-[#28313f] text-slate-200 hover:text-white border border-[#374355] transition-colors cursor-pointer"
                title="Mở toàn trang trong tab mới"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg bg-[#222834] hover:bg-[#28313f] text-slate-200 hover:text-white border border-[#374355] transition-colors cursor-pointer"
              title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Main Preview Viewing Area */}
      <div className="flex-1 overflow-auto relative p-3 sm:p-6 flex justify-center bg-[#1c222c]">

        {/* CASE 1: PDF Viewer with Canvas rendering (bypasses Chrome iframe block) */}
        {isPdf && (fileUrl || fileBuffer) ? (
          <PdfViewer
            fileUrl={fileUrl}
            fileBuffer={fileBuffer}
            fileName={doc.fileName || doc.title}
            onDownloadOriginal={() => downloadOriginalDocument(doc)}
          />
        ) : isPdf && doc.content ? (
          /* CASE 1b: PDF Extracted Text Preview */
          <div className="w-full max-w-3xl bg-white shadow-xl rounded-lg p-8 sm:p-12 border border-slate-200 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs text-slate-500">
              <span className="font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                PDF • Trích xuất văn bản
              </span>
              <span className="text-slate-400 font-mono">{doc.fileName || doc.title}</span>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-2">{doc.title}</h3>
              {doc.description && (
                <p className="text-sm text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  {doc.description}
                </p>
              )}
              <div className="text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans bg-slate-50 p-4 rounded-xl border border-slate-200 font-mono">
                {doc.content}
              </div>
            </div>
          </div>
        ) : isDocx ? (
          /* CASE 2: Word (.docx) Authentic Viewer with A4 paper presentation */
          <div 
            className="transition-transform duration-200 origin-top flex flex-col items-center w-full"
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
          >
            {loadingDocx && (
              <div className="flex items-center justify-center p-12 bg-[#181d26] rounded-2xl shadow-md border border-[#313a4a] w-full max-w-2xl text-slate-300 gap-3">
                <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
                <span className="text-sm font-medium">Đang kết xuất trang Word chuẩn A4...</span>
              </div>
            )}

            {/* Container for docx-preview rendering */}
            <div 
              ref={containerRef} 
              className={`docx-preview-container w-full max-w-4xl bg-white shadow-xl rounded-sm text-slate-900 ${docxRendered ? 'block' : 'hidden'}`}
            />

            {/* Fallback to extracted previewHtml or structured text if docx-preview had parsing issues */}
            {(!docxRendered && !loadingDocx) && (
              <div className="w-full max-w-3xl bg-white shadow-xl rounded-lg p-8 sm:p-12 border border-slate-200 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 text-blue-700 font-semibold">
                    <FileCheck className="w-4 h-4" />
                    <span>Nội dung văn bản trích xuất: {doc.fileName || doc.title}</span>
                  </div>
                  <span className="text-slate-400">Trình xem nhanh</span>
                </div>

                {doc.previewHtml ? (
                  <div 
                    className="docx-preview-content prose max-w-none text-slate-900 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: doc.previewHtml }}
                  />
                ) : (
                  <div className="text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                    {doc.content || 'Tài liệu đã được tải lên và sẵn sàng tải về.'}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* CASE 3: General Document / Outline / Formatted Content */
          <div className="w-full max-w-3xl bg-white shadow-xl rounded-lg p-8 sm:p-12 border border-slate-200 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-xs text-slate-500">
              <span className="font-semibold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                {doc.subCategoryName} • {doc.schoolYear}
              </span>
              <span className="text-slate-400 font-mono">{doc.fileType?.toUpperCase()}</span>
            </div>

            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-2">{doc.title}</h3>
              {doc.description && (
                <p className="text-sm text-slate-600 italic bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  {doc.description}
                </p>
              )}
              {doc.previewHtml ? (
                <div 
                  className="docx-preview-content prose max-w-none text-slate-900 leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: doc.previewHtml }}
                />
              ) : (
                <div className="text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans">
                  {doc.content || 'Chưa có nội dung xem trước dạng văn bản. Vui lòng tải tệp gốc để xem toàn bộ.'}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

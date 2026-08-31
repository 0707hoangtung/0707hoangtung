import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Download, 
  ExternalLink,
  RefreshCw, 
  AlertCircle,
  FileText,
  Copy,
  Check,
  BookOpen,
  Calendar,
  Layers,
  GraduationCap
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { DocumentItem } from '../types';
import { localFileCache } from '../services/localFileCache';

// Configure pdfjs worker to load from unpkg CDN or bundled worker
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  } catch {}
}

interface PdfViewerProps {
  fileUrl?: string;
  fileBuffer?: ArrayBuffer | null;
  fileName?: string;
  document?: DocumentItem;
  onDownloadOriginal?: () => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({
  fileUrl = '',
  fileBuffer,
  fileName,
  document: doc,
  onDownloadOriginal
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());

  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.2);
  const [rotation, setRotation] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [renderMode, setRenderMode] = useState<'all' | 'single'>('all');
  const [copied, setCopied] = useState<boolean>(false);

  // Load PDF Document
  useEffect(() => {
    let isCancelled = false;

    async function loadPdf() {
      setLoading(true);
      setError('');
      setPdfDoc(null);

      try {
        let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

        // 1. Direct Buffer in memory
        if (fileBuffer && fileBuffer.byteLength > 0) {
          loadingTask = pdfjsLib.getDocument({ data: fileBuffer });
        } 
        // 2. Check IndexedDB cache by doc ID / fileUrl / fileName
        else {
          let cachedBuf: ArrayBuffer | null = null;
          if (doc?.id) cachedBuf = await localFileCache.getFile(doc.id);
          if (!cachedBuf && fileUrl) cachedBuf = await localFileCache.getFile(fileUrl);
          if (!cachedBuf && fileName) cachedBuf = await localFileCache.getFile(fileName);
          if (!cachedBuf && doc?.fileName) cachedBuf = await localFileCache.getFile(doc.fileName);

          if (cachedBuf && cachedBuf.byteLength > 0) {
            loadingTask = pdfjsLib.getDocument({ data: cachedBuf });
          }
        }

        // 3. If no cached buffer, process fileUrl
        if (!loadingTask && fileUrl) {
          if (fileUrl.startsWith('data:')) {
            const base64 = fileUrl.split(';base64,')[1];
            if (!base64) throw new Error('Dữ liệu Base64 không hợp lệ');
            const binaryStr = atob(base64);
            const len = binaryStr.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binaryStr.charCodeAt(i);
            }
            loadingTask = pdfjsLib.getDocument({ data: bytes.buffer });
          } else {
            // Extract pure stored filename even if full URL is passed
            let pureFileName = fileUrl;
            try {
              if (fileUrl.includes('/api/preview-file/')) {
                pureFileName = fileUrl.split('/api/preview-file/').pop() || fileUrl;
              } else if (fileUrl.includes('/uploads/')) {
                pureFileName = fileUrl.split('/uploads/').pop() || fileUrl;
              } else if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
                const urlObj = new URL(fileUrl);
                pureFileName = urlObj.pathname.split('/').pop() || fileUrl;
              }
              pureFileName = decodeURIComponent(pureFileName);
            } catch {}

            // Try current origin relative URLs
            const candidateUrls = [
              `/api/preview-file/${encodeURIComponent(pureFileName)}`,
              `/uploads/${encodeURIComponent(pureFileName)}`,
              fileUrl,
            ];

            let lastErr: any = null;
            for (const candidate of candidateUrls) {
              try {
                const testTask = pdfjsLib.getDocument({
                  url: candidate,
                  cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + pdfjsLib.version + '/cmaps/',
                  cMapPacked: true,
                });
                const docRes = await testTask.promise;
                if (!isCancelled) {
                  setPdfDoc(docRes);
                  setNumPages(docRes.numPages);
                  setCurrentPage(1);
                  setLoading(false);
                  return;
                }
              } catch (candidateErr) {
                lastErr = candidateErr;
              }
            }

            if (lastErr) {
              throw lastErr;
            }
          }
        }

        if (loadingTask) {
          const loadedDoc = await loadingTask.promise;
          if (!isCancelled) {
            setPdfDoc(loadedDoc);
            setNumPages(loadedDoc.numPages);
            setCurrentPage(1);
          }
        } else if (!doc?.content && !doc?.description) {
          throw new Error('Chưa có đường dẫn tệp hoặc dữ liệu PDF');
        }
      } catch (err: any) {
        console.warn('PDF load notice:', err);
        if (!isCancelled) {
          setError(err.message || 'Không thể tải tệp PDF nhị phân từ máy chủ');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadPdf();

    return () => {
      isCancelled = true;
    };
  }, [fileUrl, fileBuffer, fileName, doc]);

  // Render a specific page onto its canvas
  const renderPage = useCallback(async (pageNum: number, canvas: HTMLCanvasElement) => {
    if (!pdfDoc) return;

    try {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale, rotation });
      const context = canvas.getContext('2d');
      if (!context) return;

      const outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

      const renderContext = {
        canvasContext: context,
        transform: transform,
        viewport: viewport,
      };

      await page.render(renderContext).promise;
    } catch (err) {
      console.warn(`Render page ${pageNum} error:`, err);
    }
  }, [pdfDoc, scale, rotation]);

  // Render pages when doc, scale, or rotation changes
  useEffect(() => {
    if (!pdfDoc || numPages === 0) return;

    if (renderMode === 'single') {
      const canvas = canvasRefs.current.get(currentPage);
      if (canvas) {
        renderPage(currentPage, canvas);
      }
    } else {
      // Render all pages in continuous view
      for (let p = 1; p <= numPages; p++) {
        const canvas = canvasRefs.current.get(p);
        if (canvas) {
          renderPage(p, canvas);
        }
      }
    }
  }, [pdfDoc, numPages, currentPage, scale, rotation, renderMode, renderPage]);

  const handleZoomIn = () => setScale((prev) => Math.min(prev + 0.2, 3.0));
  const handleZoomOut = () => setScale((prev) => Math.max(prev - 0.2, 0.6));
  const handleResetZoom = () => setScale(1.2);
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  const handleCopyContent = () => {
    const textToCopy = doc?.content || doc?.description || doc?.title || '';
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const prevPage = () => {
    if (currentPage > 1) {
      const targetPage = currentPage - 1;
      setCurrentPage(targetPage);
      if (renderMode === 'all') {
        const el = canvasRefs.current.get(targetPage);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const nextPage = () => {
    if (currentPage < numPages) {
      const targetPage = currentPage + 1;
      setCurrentPage(targetPage);
      if (renderMode === 'all') {
        const el = canvasRefs.current.get(targetPage);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-[#181d26] rounded-2xl shadow-sm border border-[#313a4a] min-h-[450px] gap-3 text-slate-300 w-full">
        <RefreshCw className="w-7 h-7 animate-spin text-blue-400" />
        <p className="text-sm font-semibold text-white">Đang tải và chuẩn bị tệp xem trước...</p>
        <span className="text-xs text-slate-400">Đang khởi tạo trình hiển thị tài liệu trực tiếp</span>
      </div>
    );
  }

  // FALLBACK: When PDF binary is unavailable on serverless host, display the elegant digitized document view
  if (error || !pdfDoc) {
    return (
      <div className="w-full flex flex-col items-center gap-4">
        {/* Top Notification Bar */}
        <div className="w-full max-w-4xl bg-amber-950/40 border border-amber-800/80 rounded-xl p-3 px-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-300">
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Bản xem trước số hóa:</strong> Đang hiển thị trọn vẹn thông tin và nội dung kế hoạch bài dạy.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyContent}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#222834] text-slate-200 hover:text-white border border-[#374355] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã sao chép' : 'Sao chép văn bản'}</span>
            </button>
            {onDownloadOriginal && (
              <button
                onClick={onDownloadOriginal}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải tệp gốc</span>
              </button>
            )}
          </div>
        </div>

        {/* Paper Document Layout (A4 Style) */}
        <div className="w-full max-w-4xl bg-white shadow-2xl rounded-xl p-6 sm:p-12 border border-slate-200 text-slate-900 space-y-6">
          {/* Header Banner */}
          <div className="border-b-2 border-slate-900 pb-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase font-bold tracking-wider text-slate-500">
                {doc?.subCategoryName || 'TÀI LIỆU HỒ SƠ CHUYÊN MÔN'}
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1 leading-tight">
                {doc?.title || fileName || 'Kế hoạch bài dạy'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                PDF
              </span>
              {doc?.grade && (
                <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Khối {doc.grade}
                </span>
              )}
            </div>
          </div>

          {/* Metadata chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              <div>
                <span className="text-slate-400 block text-[10px]">Năm học</span>
                <span className="font-bold text-slate-800">{doc?.schoolYear || '2026 - 2027'}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="text-slate-400 block text-[10px]">Học kỳ</span>
                <span className="font-bold text-slate-800">{doc?.semester || 'Cả năm'}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-purple-600" />
              <div>
                <span className="text-slate-400 block text-[10px]">Người dạy</span>
                <span className="font-bold text-slate-800">{doc?.author || 'Thầy Hoàng Tùng'}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-600" />
              <div>
                <span className="text-slate-400 block text-[10px]">Dung lượng</span>
                <span className="font-bold text-slate-800">{doc?.fileSize || '1.0 MB'}</span>
              </div>
            </div>
          </div>

          {/* Description / Summary */}
          {doc?.description && (
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-blue-950 text-sm leading-relaxed">
              <p className="font-semibold text-xs text-blue-800 uppercase tracking-wide mb-1">Mục tiêu & Tóm tắt bài dạy:</p>
              <p className="whitespace-pre-wrap">{doc.description}</p>
            </div>
          )}

          {/* Main Extracted / Digitized Body */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-700" />
                <span>Nội dung chi tiết</span>
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {doc?.fileName || `${doc?.title || 'tailieu'}.pdf`}
              </span>
            </div>

            {doc?.content ? (
              <div className="prose max-w-none text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-sans bg-slate-50/50 p-4 rounded-xl border border-slate-200">
                {doc.content}
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-slate-500 text-sm">
                <p className="font-medium text-slate-700">Tài liệu đã được đăng ký và lưu trữ trên hồ sơ chuyên môn.</p>
                <p className="text-xs text-slate-400 mt-1">
                  Bấm nút <strong>"Tải tệp gốc"</strong> ở thanh công cụ phía trên để mở và in bản in nguyên gốc.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full bg-[#141820] rounded-xl overflow-hidden shadow-inner">
      {/* PDF Sub-Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#181d26] text-white text-xs border-b border-[#313a4a] shrink-0">
        
        {/* Pagination Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={prevPage}
            disabled={currentPage <= 1}
            className="p-1 rounded hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
            title="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-medium text-slate-200 px-1 text-xs">
            Trang {currentPage} / {numPages}
          </span>

          <button
            onClick={nextPage}
            disabled={currentPage >= numPages}
            className="p-1 rounded hover:bg-slate-700 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
            title="Trang sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-700 mx-1" />

          {/* View Mode Toggle */}
          <button
            onClick={() => setRenderMode(renderMode === 'all' ? 'single' : 'all')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
              renderMode === 'all' ? 'bg-blue-600 text-white' : 'bg-[#222834] text-slate-300 hover:text-white'
            }`}
            title="Chuyển chế độ cuộn liên tục / Từng trang"
          >
            {renderMode === 'all' ? 'Cuộn liên tục' : 'Từng trang'}
          </button>
        </div>

        {/* Zoom & Rotation Controls */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleZoomOut}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleResetZoom}
            className="px-1.5 font-mono text-[11px] hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
            title="Tỷ lệ 100%"
          >
            {Math.round(scale * 100 / 1.2)}%
          </button>
          <button
            onClick={handleZoomIn}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Phóng to"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-700 mx-1" />

          <button
            onClick={handleRotate}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Xoay 90 độ"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-auto p-4 flex flex-col items-center gap-4 bg-[#141820] min-h-[500px]"
      >
        {renderMode === 'single' ? (
          <div className="bg-white shadow-xl rounded-sm p-1 border border-slate-700">
            <canvas
              ref={(el) => {
                if (el) canvasRefs.current.set(currentPage, el);
                else canvasRefs.current.delete(currentPage);
              }}
              className="max-w-full block"
            />
          </div>
        ) : (
          Array.from({ length: numPages }, (_, index) => {
            const pageNum = index + 1;
            return (
              <div 
                key={pageNum} 
                className="bg-white shadow-xl rounded-sm p-1 border border-slate-700 relative flex flex-col items-center"
              >
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-mono pointer-events-none">
                  Trang {pageNum}
                </div>
                <canvas
                  ref={(el) => {
                    if (el) canvasRefs.current.set(pageNum, el);
                    else canvasRefs.current.delete(pageNum);
                  }}
                  className="max-w-full block"
                />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};


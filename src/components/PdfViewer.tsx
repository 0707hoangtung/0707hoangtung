import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  RotateCcw,
  RefreshCw, 
  AlertCircle,
  Download, 
  ExternalLink,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { DocumentItem } from '../types';
import { localFileCache } from '../services/localFileCache';
import { storageService } from '../services/storageService';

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
  const [retryCount, setRetryCount] = useState<number>(0);

  // Load PDF Document
  const loadPdf = useCallback(async () => {
    setLoading(true);
    setError('');
    setPdfDoc(null);

    try {
      let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
      let binaryBuffer: ArrayBuffer | null = fileBuffer || null;

      // 1. If buffer not passed as prop, resolve via storageService (IndexedDB + Cloud Firestore chunking + Server API)
      if (!binaryBuffer && doc) {
        try {
          binaryBuffer = await storageService.getDocumentBuffer(doc);
        } catch (bufErr) {
          console.warn('Storage buffer resolution notice:', bufErr);
        }
      }

      // 2. Check IndexedDB cache directly if still null
      if (!binaryBuffer) {
        if (doc?.id) binaryBuffer = await localFileCache.getFile(doc.id);
        if (!binaryBuffer && doc?.fileId) binaryBuffer = await localFileCache.getFile(doc.fileId);
        if (!binaryBuffer && fileUrl) binaryBuffer = await localFileCache.getFile(fileUrl);
        if (!binaryBuffer && fileName) binaryBuffer = await localFileCache.getFile(fileName);
        if (!binaryBuffer && doc?.fileName) binaryBuffer = await localFileCache.getFile(doc.fileName);
      }

      // 3. If binary buffer is ready, load PDF directly from ArrayBuffer
      if (binaryBuffer && binaryBuffer.byteLength > 0) {
        loadingTask = pdfjsLib.getDocument({
          data: binaryBuffer,
          cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
          cMapPacked: true,
        });
      } 
      // 4. If no binary buffer yet, try loading from URL candidates
      else if (fileUrl) {
        if (fileUrl.startsWith('data:')) {
          const base64 = fileUrl.split(';base64,')[1];
          if (!base64) throw new Error('Dữ liệu Base64 không hợp lệ');
          const binaryStr = atob(base64);
          const len = binaryStr.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          loadingTask = pdfjsLib.getDocument({
            data: bytes.buffer,
            cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
            cMapPacked: true,
          });
        } else {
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
                cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
                cMapPacked: true,
              });
              const docRes = await testTask.promise;
              setPdfDoc(docRes);
              setNumPages(docRes.numPages);
              setCurrentPage(1);
              setLoading(false);
              return;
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
        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setCurrentPage(1);
      } else {
        throw new Error('Chưa tìm thấy dữ liệu tệp PDF gốc trên hệ thống.');
      }
    } catch (err: any) {
      console.warn('PDF load notice:', err);
      setError(err.message || 'Không thể tải tệp PDF gốc');
    } finally {
      setLoading(false);
    }
  }, [fileUrl, fileBuffer, fileName, doc]);

  useEffect(() => {
    loadPdf();
  }, [loadPdf, retryCount]);

  // Render a specific page onto its canvas
  const renderPage = useCallback(async (pageNum: number, canvas: HTMLCanvasElement) => {
    if (!pdfDoc) return;

    try {
      const page = await pdfDoc.getPage(pageNum);
      // Combine PDF internal page.rotate tag with user-specified rotation
      const actualRotation = (((page.rotate || 0) + (rotation || 0)) % 360 + 360) % 360;
      const outputScale = window.devicePixelRatio || 1;
      
      const viewport = page.getViewport({ 
        scale: scale * outputScale, 
        rotation: actualRotation 
      });

      const context = canvas.getContext('2d');
      if (!context) return;

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / outputScale)}px`;
      canvas.style.height = `${Math.floor(viewport.height / outputScale)}px`;

      const renderContext = {
        canvasContext: context,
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
  const handleRotateRight = () => setRotation((prev) => (prev + 90) % 360);
  const handleRotateLeft = () => setRotation((prev) => ((prev - 90) % 360 + 360) % 360);
  const handleFlip180 = () => setRotation((prev) => (prev + 180) % 360);
  const handleResetRotation = () => setRotation(0);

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
      <div className="flex flex-col items-center justify-center p-12 bg-[#181d26] rounded-2xl shadow-sm border border-[#313a4a] min-h-[480px] gap-3 text-slate-300 w-full">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-400" />
        <p className="text-base font-semibold text-white">Đang tải bản PDF gốc...</p>
        <span className="text-xs text-slate-400">Đang khởi tạo trình hiển thị trang PDF nguyên bản</span>
      </div>
    );
  }

  // Error screen when PDF binary cannot be read or retrieved
  if (error || !pdfDoc) {
    return (
      <div className="w-full flex flex-col items-center justify-center p-8 sm:p-12 bg-[#181d26] border border-[#313a4a] rounded-2xl text-center text-slate-300 space-y-4 my-auto min-h-[450px]">
        <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20 shadow-inner">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-base sm:text-lg font-bold text-white">Không thể kết nối bản PDF gốc</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            {error || 'Tệp PDF gốc đang được đồng bộ hoặc chưa có trên máy chủ.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Thử tải lại PDF</span>
          </button>
          {onDownloadOriginal && (
            <button
              type="button"
              onClick={onDownloadOriginal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222834] hover:bg-[#28313f] text-slate-200 text-xs font-semibold border border-[#374355] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải tệp gốc về máy</span>
            </button>
          )}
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

          {/* Rotation Controls */}
          <button
            onClick={handleRotateLeft}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Xoay trái 90°"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleRotateRight}
            className="p-1 rounded hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Xoay phải 90°"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleFlip180}
            className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#222834] hover:bg-[#2e3748] text-slate-200 hover:text-white transition-colors cursor-pointer border border-[#313a4a]"
            title="Lật ngược 180° (khắc phục tệp quét ngược)"
          >
            Lật 180°
          </button>

          {rotation !== 0 && (
            <button
              onClick={handleResetRotation}
              className="px-1.5 py-0.5 rounded text-[10px] font-medium text-amber-400 hover:bg-slate-700 transition-colors cursor-pointer"
              title="Đặt lại hướng chuẩn"
            >
              Gốc ({rotation}°)
            </button>
          )}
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


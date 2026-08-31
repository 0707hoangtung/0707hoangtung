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
  Maximize2,
  Minimize2
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker to load from unpkg CDN or bundled worker
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
}

interface PdfViewerProps {
  fileUrl: string;
  fileBuffer?: ArrayBuffer | null;
  fileName?: string;
  onDownloadOriginal?: () => void;
}

export const PdfViewer: React.FC<PdfViewerProps> = ({
  fileUrl,
  fileBuffer,
  fileName,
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

  // Load PDF Document
  useEffect(() => {
    let isCancelled = false;

    async function loadPdf() {
      setLoading(true);
      setError('');
      setPdfDoc(null);

      try {
        let loadingTask: pdfjsLib.PDFDocumentLoadingTask;

        if (fileBuffer) {
          loadingTask = pdfjsLib.getDocument({ data: fileBuffer });
        } else if (fileUrl.startsWith('data:')) {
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
          const fetchUrl = fileUrl.startsWith('/uploads/') 
            ? `/api/preview-file/${fileUrl.replace('/uploads/', '')}`
            : fileUrl;
          loadingTask = pdfjsLib.getDocument({
            url: fetchUrl,
            cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + pdfjsLib.version + '/cmaps/',
            cMapPacked: true,
          });
        }

        const doc = await loadingTask.promise;
        if (!isCancelled) {
          setPdfDoc(doc);
          setNumPages(doc.numPages);
          setCurrentPage(1);
        }
      } catch (err: any) {
        console.error('PDF load error:', err);
        if (!isCancelled) {
          setError(err.message || 'Không thể tải hoặc phân tích tệp PDF');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    if (fileUrl || fileBuffer) {
      loadPdf();
    }

    return () => {
      isCancelled = true;
    };
  }, [fileUrl, fileBuffer]);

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
      <div className="flex flex-col items-center justify-center p-12 bg-[#181d26] rounded-2xl shadow-sm border border-[#313a4a] min-h-[450px] gap-3 text-slate-300">
        <RefreshCw className="w-7 h-7 animate-spin text-blue-400" />
        <p className="text-sm font-semibold text-white">Đang hiển thị tệp PDF trực tiếp qua Canvas...</p>
        <span className="text-xs text-slate-400">Không phụ thuộc vào trình chặn của trình duyệt</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-[#181d26] rounded-2xl shadow-sm border border-rose-800 min-h-[400px] text-center gap-4">
        <div className="w-12 h-12 rounded-full bg-rose-950/70 text-rose-400 flex items-center justify-center border border-rose-800">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h4 className="font-bold text-white text-base">Không thể mở xem trước trực tiếp</h4>
          <p className="text-xs text-slate-400 max-w-md mt-1">{error}</p>
        </div>
        <div className="flex items-center gap-2">
          {onDownloadOriginal && (
            <button
              onClick={onDownloadOriginal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1d62ed] hover:bg-[#1853cc] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải tệp PDF về máy</span>
            </button>
          )}
          <a
            href={fileUrl.startsWith('/uploads/') ? `/api/preview-file/${fileUrl.replace('/uploads/', '')}` : fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222834] hover:bg-[#28313f] text-slate-200 text-xs font-medium border border-[#374355] transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Mở tab mới</span>
          </a>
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

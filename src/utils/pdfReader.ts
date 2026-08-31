import * as pdfjsLib from 'pdfjs-dist';

// Ensure worker is configured or fallback gracefully
if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  } catch {}
}

export async function extractPdfContent(file: File): Promise<{ text: string; pageCount: number }> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + pdfjsLib.version + '/cmaps/',
      cMapPacked: true,
    });

    const pdf = await loadingTask.promise;
    const pageCount = pdf.numPages;
    const textPieces: string[] = [];

    // Extract text from up to first 10 pages
    const maxPagesToScan = Math.min(pageCount, 10);
    for (let i = 1; i <= maxPagesToScan; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str || '')
        .join(' ')
        .trim();
      if (pageText) {
        textPieces.push(`--- Trang ${i} ---\n${pageText}`);
      }
    }

    let fullText = textPieces.join('\n\n');
    if (fullText.length > 15000) {
      fullText = fullText.slice(0, 15000) + '... (Xem đầy đủ trong tệp tin gốc)';
    }

    return {
      text: fullText,
      pageCount,
    };
  } catch (err) {
    console.warn('PDF text extraction error:', err);
    return {
      text: '',
      pageCount: 0,
    };
  }
}

import { DocumentItem } from '../types';

/**
 * Downloads the exact original file uploaded by the teacher (Word, PDF, Excel, PPTX, etc.).
 * If stored on server (/uploads/...) or as Base64 data URL, it downloads the exact binary original.
 * If only Drive link exists, opens Drive in a new tab.
 * If only text content exists, generates formatted Word (.doc).
 */
export function downloadOriginalDocument(doc: DocumentItem, teacherName = 'Thầy Hoàng Tùng') {
  const originalFileName = doc.fileName || `${doc.title.replace(/[/\\?%*:|"<>]/g, '_')}.${doc.fileType === 'pdf' ? 'pdf' : doc.fileType === 'docx' ? 'docx' : 'docx'}`;

  if (doc.fileUrl) {
    if (doc.fileUrl.startsWith('/uploads/')) {
      const fileNameOnly = doc.fileUrl.replace('/uploads/', '');
      const downloadUrl = `/api/download/${fileNameOnly}?name=${encodeURIComponent(originalFileName)}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = originalFileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (link.parentNode) link.parentNode.removeChild(link);
      }, 300);
      return;
    } else if (doc.fileUrl.startsWith('data:')) {
      // Base64 Data URL -> Convert to Blob for 100% reliable browser download
      try {
        const parts = doc.fileUrl.split(';base64,');
        const contentType = parts[0].split(':')[1] || 'application/octet-stream';
        const byteCharacters = atob(parts[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: contentType });
        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = originalFileName;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (link.parentNode) link.parentNode.removeChild(link);
          URL.revokeObjectURL(blobUrl);
        }, 500);
        return;
      } catch (err) {
        console.error('Blob download failed, fallback to href:', err);
        const link = document.createElement('a');
        link.href = doc.fileUrl;
        link.download = originalFileName;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (link.parentNode) link.parentNode.removeChild(link);
        }, 300);
        return;
      }
    } else {
      const link = document.createElement('a');
      link.href = doc.fileUrl;
      link.download = originalFileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (link.parentNode) link.parentNode.removeChild(link);
      }, 300);
      return;
    }
  }

  if (doc.driveLink) {
    window.open(doc.driveLink, '_blank', 'noopener,noreferrer');
    return;
  }

  // Fallback if no file uploaded: export from structured content
  exportDocumentToWord(doc, doc.author || teacherName);
}

/**
 * Generates and downloads a clean, beautifully formatted Microsoft Word (.doc) document
 * containing standard Vietnamese educational layout (Bộ Giáo Dục / CV 5512).
 */
export function exportDocumentToWord(doc: DocumentItem, teacherName = 'Thầy Hoàng Tùng', school = 'Trường THPT Chuyên') {
  const title = doc.title || 'Tai_lieu_giao_vien';
  const fileName = `${title.replace(/[/\\?%*:|"<>]/g, '_')}.doc`;

  // Format content with HTML paragraphs and headers if needed
  const formattedContent = doc.content
    ? doc.content
        .split('\n\n')
        .map((paragraph) => {
          if (paragraph.startsWith('# ')) {
            return `<h1 style="font-size: 16pt; color: #1e3a8a; font-weight: bold; margin-top: 14pt; margin-bottom: 6pt; text-transform: uppercase;">${paragraph.slice(2)}</h1>`;
          }
          if (paragraph.startsWith('## ')) {
            return `<h2 style="font-size: 14pt; color: #047857; font-weight: bold; margin-top: 12pt; margin-bottom: 4pt;">${paragraph.slice(3)}</h2>`;
          }
          if (paragraph.startsWith('### ')) {
            return `<h3 style="font-size: 13pt; color: #334155; font-weight: bold; margin-top: 8pt; margin-bottom: 4pt;">${paragraph.slice(4)}</h3>`;
          }
          if (paragraph.startsWith('- ') || paragraph.startsWith('* ')) {
            const listItems = paragraph
              .split('\n')
              .map((item) => `<li style="margin-bottom: 4pt;">${item.replace(/^[-*]\s*/, '')}</li>`)
              .join('');
            return `<ul style="margin-left: 20pt; margin-top: 4pt; margin-bottom: 6pt;">${listItems}</ul>`;
          }
          return `<p style="text-indent: 20pt; margin-top: 4pt; margin-bottom: 6pt; text-align: justify; line-height: 1.35;">${paragraph.replace(/\n/g, '<br/>')}</p>`;
        })
        .join('')
    : '<p style="font-style: italic; color: #64748b;">(Tài liệu này được lưu kèm tệp tin đính kèm hoặc liên kết Google Drive trực tuyến).</p>';

  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${title}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 20mm 20mm 20mm 20mm;
          mso-page-orientation: portrait;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 13pt;
          line-height: 1.4;
          color: #000000;
        }
        table.header-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20pt;
        }
        table.header-table td {
          vertical-align: top;
          font-size: 12pt;
          text-align: center;
        }
        h1.doc-title {
          font-size: 16pt;
          font-weight: bold;
          text-align: center;
          color: #0f172a;
          margin-top: 10pt;
          margin-bottom: 6pt;
          text-transform: uppercase;
        }
        .subtitle {
          text-align: center;
          font-style: italic;
          font-size: 12pt;
          color: #334155;
          margin-bottom: 16pt;
        }
        .meta-box {
          border: 1pt solid #cbd5e1;
          background-color: #f8fafc;
          padding: 8pt 12pt;
          margin-bottom: 16pt;
          font-size: 11pt;
        }
        .meta-box table {
          width: 100%;
          border-collapse: collapse;
        }
        .meta-box td {
          padding: 3pt 6pt;
          font-size: 11pt;
        }
        .desc-box {
          border-left: 3pt solid #10b981;
          background-color: #ecfdf5;
          padding: 8pt 12pt;
          margin-bottom: 16pt;
          font-style: italic;
          font-size: 12pt;
        }
      </style>
    </head>
    <body>
      <!-- Top Vietnamese Official Header -->
      <table class="header-table">
        <tr>
          <td style="width: 45%; text-align: center;">
            <strong>SỞ GIÁO DỤC VÀ ĐÀO TẠO</strong><br/>
            <strong>${school.toUpperCase()}</strong><br/>
            <span>TỔ TOÁN - TIN HỌC</span><br/>
            -------------------
          </td>
          <td style="width: 55%; text-align: center;">
            <strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br/>
            <strong>Độc lập - Tự do - Hạnh phúc</strong><br/>
            ------------------------
          </td>
        </tr>
      </table>

      <!-- Document Main Heading -->
      <h1 class="doc-title">${doc.title}</h1>
      <div class="subtitle">
        Phân loại: ${doc.subCategoryName} • Năm học: ${doc.schoolYear} ${doc.semester ? `(${doc.semester})` : ''}
      </div>

      <!-- Metadata Box -->
      <div class="meta-box">
        <table>
          <tr>
            <td style="width: 50%;"><strong>Giáo viên thực hiện:</strong> ${doc.author || teacherName}</td>
            <td style="width: 50%;"><strong>Khối lớp:</strong> ${doc.grade ? `Khối ${doc.grade}` : 'Toàn trường'}</td>
          </tr>
          <tr>
            <td><strong>Năm học:</strong> ${doc.schoolYear}</td>
            <td><strong>Học kỳ:</strong> ${doc.semester || 'Cả năm'}</td>
          </tr>
          <tr>
            <td><strong>Định dạng lưu trữ:</strong> ${doc.fileType?.toUpperCase() || 'VĂN BẢN'}</td>
            <td><strong>Ngày tạo:</strong> ${new Date(doc.createdAt).toLocaleDateString('vi-VN')}</td>
          </tr>
          ${doc.tags && doc.tags.length > 0 ? `
          <tr>
            <td colspan="2"><strong>Từ khóa / Nhãn:</strong> ${doc.tags.join(', ')}</td>
          </tr>` : ''}
        </table>
      </div>

      ${doc.description ? `
      <div class="desc-box">
        <strong>Tóm tắt nội dung / Mục tiêu:</strong><br/>
        ${doc.description}
      </div>
      ` : ''}

      <!-- Main Body Content -->
      <div class="content-section">
        ${formattedContent}
      </div>

      <!-- Signature Section -->
      <table style="width: 100%; margin-top: 30pt; border-collapse: collapse;">
        <tr>
          <td style="width: 50%; text-align: center; vertical-align: top;">
            <strong>TỔ TRƯỞNG CHUYÊN MÔN</strong><br/>
            <span style="font-style: italic; font-size: 10pt;">(Ký và ghi rõ họ tên)</span>
            <br/><br/><br/><br/>
          </td>
          <td style="width: 50%; text-align: center; vertical-align: top;">
            <span style="font-style: italic; font-size: 11pt;">..., ngày ... tháng ... năm ...</span><br/>
            <strong>GIÁO VIÊN SOẠN BÀI</strong><br/>
            <span style="font-style: italic; font-size: 10pt;">(Ký và ghi rõ họ tên)</span>
            <br/><br/><br/><br/>
            <strong>${doc.author || teacherName}</strong>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const downloadLink = document.createElement('a');
  downloadLink.href = url;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);
}

/**
 * Triggers clean PDF print / export dialog formatted specifically for A4
 */
export function exportDocumentToPdf(doc: DocumentItem, teacherName = 'Thầy Hoàng Tùng', school = 'Trường THPT Chuyên') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    window.print();
    return;
  }

  const title = doc.title || 'Tai_lieu_giao_vien';

  const formattedContent = doc.content
    ? doc.content
        .split('\n\n')
        .map((paragraph) => {
          if (paragraph.startsWith('# ')) {
            return `<h1 style="font-size: 16pt; color: #1e3a8a; font-weight: bold; margin-top: 14pt; margin-bottom: 6pt; text-transform: uppercase;">${paragraph.slice(2)}</h1>`;
          }
          if (paragraph.startsWith('## ')) {
            return `<h2 style="font-size: 14pt; color: #047857; font-weight: bold; margin-top: 12pt; margin-bottom: 4pt;">${paragraph.slice(3)}</h2>`;
          }
          if (paragraph.startsWith('### ')) {
            return `<h3 style="font-size: 13pt; color: #334155; font-weight: bold; margin-top: 8pt; margin-bottom: 4pt;">${paragraph.slice(4)}</h3>`;
          }
          if (paragraph.startsWith('- ') || paragraph.startsWith('* ')) {
            const listItems = paragraph
              .split('\n')
              .map((item) => `<li style="margin-bottom: 4pt;">${item.replace(/^[-*]\s*/, '')}</li>`)
              .join('');
            return `<ul style="margin-left: 20pt; margin-top: 4pt; margin-bottom: 6pt;">${listItems}</ul>`;
          }
          return `<p style="text-indent: 20pt; margin-top: 4pt; margin-bottom: 6pt; text-align: justify; line-height: 1.4;">${paragraph.replace(/\n/g, '<br/>')}</p>`;
        })
        .join('')
    : '<p style="font-style: italic; color: #64748b;">(Tài liệu này được lưu kèm tệp tin đính kèm hoặc liên kết Google Drive trực tuyến).</p>';

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <style>
        @page {
          size: A4;
          margin: 20mm;
        }
        body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 13pt;
          line-height: 1.4;
          color: #111827;
          background: #ffffff;
          padding: 20px;
          max-width: 800px;
          margin: 0 auto;
        }
        table.header-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20pt;
        }
        table.header-table td {
          vertical-align: top;
          font-size: 12pt;
          text-align: center;
        }
        h1.doc-title {
          font-size: 16pt;
          font-weight: bold;
          text-align: center;
          color: #0f172a;
          margin-top: 10pt;
          margin-bottom: 6pt;
          text-transform: uppercase;
        }
        .subtitle {
          text-align: center;
          font-style: italic;
          font-size: 12pt;
          color: #334155;
          margin-bottom: 16pt;
        }
        .meta-box {
          border: 1pt solid #cbd5e1;
          background-color: #f8fafc;
          padding: 10pt 14pt;
          margin-bottom: 16pt;
          font-size: 11pt;
          border-radius: 6px;
        }
        .meta-box table {
          width: 100%;
          border-collapse: collapse;
        }
        .meta-box td {
          padding: 3pt 6pt;
          font-size: 11pt;
        }
        .desc-box {
          border-left: 3pt solid #10b981;
          background-color: #ecfdf5;
          padding: 10pt 14pt;
          margin-bottom: 16pt;
          font-style: italic;
          font-size: 12pt;
          border-radius: 4px;
        }
        @media print {
          body {
            padding: 0;
            max-width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="margin-bottom: 20px; padding: 12px; background: #e0f2fe; border: 1px solid #7dd3fc; border-radius: 8px; text-align: center;">
        <button onclick="window.print()" style="background: #0284c7; color: white; border: none; padding: 8px 20px; font-weight: bold; border-radius: 6px; cursor: pointer; font-size: 14px;">
          🖨️ In hoặc Lưu dưới dạng PDF (Ctrl + P)
        </button>
      </div>

      <table class="header-table">
        <tr>
          <td style="width: 45%; text-align: center;">
            <strong>SỞ GIÁO DỤC VÀ ĐÀO TẠO</strong><br/>
            <strong>${school.toUpperCase()}</strong><br/>
            <span>TỔ TOÁN - TIN HỌC</span><br/>
            -------------------
          </td>
          <td style="width: 55%; text-align: center;">
            <strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br/>
            <strong>Độc lập - Tự do - Hạnh phúc</strong><br/>
            ------------------------
          </td>
        </tr>
      </table>

      <h1 class="doc-title">${doc.title}</h1>
      <div class="subtitle">
        Phân loại: ${doc.subCategoryName} • Năm học: ${doc.schoolYear} ${doc.semester ? `(${doc.semester})` : ''}
      </div>

      <div class="meta-box">
        <table>
          <tr>
            <td style="width: 50%;"><strong>Giáo viên:</strong> ${doc.author || teacherName}</td>
            <td style="width: 50%;"><strong>Khối lớp:</strong> ${doc.grade ? `Khối ${doc.grade}` : 'Toàn trường'}</td>
          </tr>
          <tr>
            <td><strong>Năm học:</strong> ${doc.schoolYear}</td>
            <td><strong>Học kỳ:</strong> ${doc.semester || 'Cả năm'}</td>
          </tr>
          <tr>
            <td><strong>Định dạng:</strong> ${doc.fileType?.toUpperCase() || 'VĂN BẢN'}</td>
            <td><strong>Ngày tạo:</strong> ${new Date(doc.createdAt).toLocaleDateString('vi-VN')}</td>
          </tr>
        </table>
      </div>

      ${doc.description ? `
      <div class="desc-box">
        <strong>Tóm tắt nội dung:</strong><br/>
        ${doc.description}
      </div>
      ` : ''}

      <div class="content-section">
        ${formattedContent}
      </div>

      <table style="width: 100%; margin-top: 30pt; border-collapse: collapse;">
        <tr>
          <td style="width: 50%; text-align: center; vertical-align: top;">
            <strong>TỔ TRƯỞNG CHUYÊN MÔN</strong><br/>
            <span style="font-style: italic; font-size: 10pt;">(Ký và ghi rõ họ tên)</span>
            <br/><br/><br/><br/>
          </td>
          <td style="width: 50%; text-align: center; vertical-align: top;">
            <span style="font-style: italic; font-size: 11pt;">..., ngày ... tháng ... năm ...</span><br/>
            <strong>GIÁO VIÊN SOẠN BÀI</strong><br/>
            <span style="font-style: italic; font-size: 10pt;">(Ký và ghi rõ họ tên)</span>
            <br/><br/><br/><br/>
            <strong>${doc.author || teacherName}</strong>
          </td>
        </tr>
      </table>

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

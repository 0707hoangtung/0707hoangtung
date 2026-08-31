import mammoth from 'mammoth';

export interface DocxExtractionResult {
  html: string;
  text: string;
  messages?: string[];
}

/**
 * Extracts rich HTML and plain text from an ArrayBuffer or File object of a .docx document.
 * Safely sanitizes large inline images to stay well within database limits.
 */
export async function extractDocxContent(fileOrBuffer: File | ArrayBuffer): Promise<DocxExtractionResult> {
  try {
    let arrayBuffer: ArrayBuffer;
    if (fileOrBuffer instanceof File) {
      arrayBuffer = await fileOrBuffer.arrayBuffer();
    } else {
      arrayBuffer = fileOrBuffer;
    }

    const [htmlResult, textResult] = await Promise.all([
      mammoth.convertToHtml(
        { arrayBuffer },
        {
          // Handle images without bloating the document with megabytes of base64
          convertImage: mammoth.images.imgElement((element) => {
            return element.read('base64').then((imageBuffer) => {
              // Only keep small thumbnail images (< 30KB) inline
              if (imageBuffer.length < 40000) {
                return {
                  src: `data:${element.contentType};base64,${imageBuffer}`,
                };
              }
              // For larger images, replace with clean placeholder indicator
              return {
                src: '',
                alt: '[Hình ảnh trong tài liệu]',
              };
            });
          }),
        }
      ),
      mammoth.extractRawText({ arrayBuffer }),
    ]);

    let cleanHtml = htmlResult.value || '';
    // Safety cap: keep HTML under 150KB
    if (cleanHtml.length > 150000) {
      cleanHtml = cleanHtml.slice(0, 150000) + '... (Xem thêm trong tệp tin gốc)';
    }

    let cleanText = textResult.value || '';
    if (cleanText.length > 30000) {
      cleanText = cleanText.slice(0, 30000);
    }

    return {
      html: cleanHtml,
      text: cleanText,
      messages: htmlResult.messages.map(m => m.message),
    };
  } catch (error) {
    console.warn('Could not parse docx via mammoth:', error);
    return {
      html: '',
      text: '',
    };
  }
}


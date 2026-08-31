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
          convertImage: mammoth.images.imgElement(() => {
            return Promise.resolve({
              src: '',
              alt: '[Hình ảnh minh họa tài liệu]',
            });
          }),
        }
      ),
      mammoth.extractRawText({ arrayBuffer }),
    ]);

    let cleanHtml = htmlResult.value || '';
    // Safety cap: keep HTML under 50KB
    if (cleanHtml.length > 50000) {
      cleanHtml = cleanHtml.slice(0, 50000) + '... (Xem đầy đủ trong tệp tin đính kèm)';
    }

    let cleanText = textResult.value || '';
    if (cleanText.length > 15000) {
      cleanText = cleanText.slice(0, 15000);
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


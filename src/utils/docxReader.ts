import mammoth from 'mammoth';

export interface DocxExtractionResult {
  html: string;
  text: string;
  messages?: string[];
}

/**
 * Extracts rich HTML and plain text from an ArrayBuffer or File object of a .docx document.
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
      mammoth.convertToHtml({ arrayBuffer }),
      mammoth.extractRawText({ arrayBuffer }),
    ]);

    return {
      html: htmlResult.value || '',
      text: textResult.value || '',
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

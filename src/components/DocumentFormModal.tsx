import React, { useState, useEffect } from 'react';
import { 
  X, 
  Upload, 
  FileText, 
  Link as LinkIcon, 
  Tag, 
  Star, 
  Save, 
  Paperclip,
  Check,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { DocumentItem, ModuleId, FileType } from '../types';
import { MODULES } from '../data/modules';
import { storageService } from '../services/storageService';
import { extractDocxContent } from '../utils/docxReader';
import { extractPdfContent } from '../utils/pdfReader';

interface DocumentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (docData: Partial<DocumentItem>) => Promise<void>;
  editingDoc: DocumentItem | null;
  defaultModuleId?: ModuleId;
  defaultSubCategoryId?: string;
}

export const DocumentFormModal: React.FC<DocumentFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingDoc,
  defaultModuleId = 'giao-an-10',
  defaultSubCategoryId,
}) => {
  const [moduleId, setModuleId] = useState<ModuleId>(defaultModuleId);
  const [subCategoryId, setSubCategoryId] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [schoolYear, setSchoolYear] = useState<string>('2024 - 2025');
  const [semester, setSemester] = useState<'Học kỳ I' | 'Học kỳ II' | 'Cả năm'>('Học kỳ I');
  const [grade, setGrade] = useState<'10' | '11' | '12' | 'all'>('10');
  const [fileType, setFileType] = useState<FileType>('pdf');
  const [driveLink, setDriveLink] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [tagsInput, setTagsInput] = useState<string>('');
  const [pinned, setPinned] = useState<boolean>(false);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [fileUrl, setFileUrl] = useState<string>('');
  const [fileId, setFileId] = useState<string>('');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Sync subcategories when moduleId changes
  const activeModuleConfig = MODULES.find((m) => m.id === moduleId) || MODULES[0];

  useEffect(() => {
    if (editingDoc) {
      setModuleId(editingDoc.moduleId);
      setSubCategoryId(editingDoc.subCategoryId);
      setTitle(editingDoc.title);
      setSchoolYear(editingDoc.schoolYear || '2024 - 2025');
      setSemester(editingDoc.semester || 'Học kỳ I');
      setGrade(editingDoc.grade || '10');
      setFileType(editingDoc.fileType || 'pdf');
      setDriveLink(editingDoc.driveLink || '');
      setDescription(editingDoc.description || '');
      setContent(editingDoc.content || '');
      setPreviewHtml(editingDoc.previewHtml || '');
      setTagsInput(editingDoc.tags?.join(', ') || '');
      setPinned(editingDoc.pinned || false);
      setFileName(editingDoc.fileName || '');
      setFileSize(editingDoc.fileSize || '');
      setFileUrl(editingDoc.fileUrl || '');
      setFileId(editingDoc.fileId || '');
    } else {
      setModuleId(defaultModuleId);
      const mod = MODULES.find((m) => m.id === defaultModuleId) || MODULES[0];
      const initialSub = defaultSubCategoryId && mod.subCategories.some(s => s.id === defaultSubCategoryId)
        ? defaultSubCategoryId
        : mod.subCategories[0].id;
      setSubCategoryId(initialSub);
      setTitle('');
      setSchoolYear('2024 - 2025');
      setSemester('Học kỳ I');
      setGrade(mod.subCategories[0].grade || '10');
      setFileType('pdf');
      setDriveLink('');
      setDescription('');
      setContent('');
      setPreviewHtml('');
      setTagsInput('CV 5512, Toán học');
      setPinned(false);
      setFileName('');
      setFileSize('');
      setFileUrl('');
      setFileId('');
    }
    setErrorMsg('');
  }, [editingDoc, defaultModuleId, defaultSubCategoryId, isOpen]);

  // When user selects a different module in form
  const handleModuleChange = (newModuleId: ModuleId) => {
    setModuleId(newModuleId);
    const mod = MODULES.find((m) => m.id === newModuleId) || MODULES[0];
    if (mod.subCategories.length > 0) {
      setSubCategoryId(mod.subCategories[0].id);
      if (mod.subCategories[0].grade) {
        setGrade(mod.subCategories[0].grade);
      }
    }
  };

  const handleSubCategoryChange = (newSubId: string) => {
    setSubCategoryId(newSubId);
    const sub = activeModuleConfig.subCategories.find(s => s.id === newSubId);
    if (sub && sub.grade) {
      setGrade(sub.grade);
    }
  };

  // Academic year options for multi-year management
  const ACADEMIC_YEARS = [
    '2026 - 2027',
    '2025 - 2026',
    '2024 - 2025',
    '2023 - 2024',
    '2022 - 2023',
    '2021 - 2022',
    '2020 - 2021',
  ];

  // File upload handler with 2MB limit validation and full Docx & PDF parsing
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);

    // Limit check: 2 MB
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB in bytes
    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      setErrorMsg(
        `Tệp "${file.name}" có dung lượng ${sizeMB} MB vượt quá giới hạn 2 MB cho phép. Vui lòng chọn tệp nhỏ hơn 2 MB để đảm bảo lưu trữ an toàn lâu dài hoặc gắn liên kết Google Drive.`
      );
      // Reset input value so user can select another file
      e.target.value = '';
      return;
    }

    setUploading(true);
    setFileName(file.name);

    // Format file size
    const sizeKB = Math.round(file.size / 1024);
    const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(2)} MB` : `${sizeKB} KB`;
    setFileSize(sizeStr);

    // Detect exact type
    const nameLower = file.name.toLowerCase();
    let detectedType: FileType = 'docx';
    if (nameLower.endsWith('.pdf')) detectedType = 'pdf';
    else if (nameLower.endsWith('.docx') || nameLower.endsWith('.doc')) detectedType = 'docx';
    else if (nameLower.endsWith('.xlsx') || nameLower.endsWith('.xls')) detectedType = 'xlsx';
    else if (nameLower.endsWith('.pptx') || nameLower.endsWith('.ppt')) detectedType = 'pptx';
    setFileType(detectedType);

    // Auto-fill title if currently empty
    if (!title.trim()) {
      const baseName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const cleanTitle = baseName.replace(/[_-]+/g, ' ').trim();
      setTitle(cleanTitle);
    }

    // If DOCX, extract rich HTML and text using mammoth
    if (nameLower.endsWith('.docx')) {
      try {
        const extracted = await extractDocxContent(file);
        if (extracted.html) {
          setPreviewHtml(extracted.html);
        }
        if (extracted.text && !content.trim()) {
          setContent(extracted.text.slice(0, 10000));
        }
      } catch (docErr) {
        console.warn('Docx extraction error:', docErr);
      }
    } else if (nameLower.endsWith('.pdf')) {
      // If PDF, extract readable text for instant preview and search
      try {
        const extractedPdf = await extractPdfContent(file);
        if (extractedPdf.text && !content.trim()) {
          setContent(extractedPdf.text.slice(0, 10000));
        }
      } catch (pdfErr) {
        console.warn('PDF extraction error:', pdfErr);
      }
    }

    try {
      const uploadResult = await storageService.uploadFile(file);
      if (uploadResult.fileId) {
        setFileId(uploadResult.fileId);
      }
      if (uploadResult.fileUrl) {
        setFileUrl(uploadResult.fileUrl);
      }
      setFileName(uploadResult.fileName || file.name);
      if (uploadResult.fileSize) {
        setFileSize(uploadResult.fileSize);
      }
    } catch (uploadErr) {
      console.warn('Upload error:', uploadErr);
      setFileName(file.name);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) {
      setErrorMsg('Tệp tin đang được tải lên máy chủ, vui lòng đợi giây lát rồi nhấn lưu lại.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tên tài liệu hoặc kế hoạch bài dạy.');
      return;
    }

    const subConfig = activeModuleConfig.subCategories.find((s) => s.id === subCategoryId);
    const subCategoryName = subConfig ? subConfig.name : activeModuleConfig.subCategories[0].name;

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    setIsSaving(true);
    setErrorMsg('');

    try {
      await onSave({
        ...(editingDoc ? { id: editingDoc.id } : {}),
        title: title.trim(),
        moduleId,
        subCategoryId: subCategoryId || activeModuleConfig.subCategories[0].id,
        subCategoryName,
        grade,
        schoolYear,
        semester,
        fileType,
        fileName: fileName || undefined,
        fileSize: fileSize || undefined,
        fileUrl: fileUrl || undefined,
        fileId: fileId || undefined,
        driveLink: driveLink.trim() || undefined,
        description: description.trim(),
        content: content.trim(),
        previewHtml: previewHtml || undefined,
        pinned,
        tags,
      });
      onClose();
    } catch (err: any) {
      console.error('Save document error in modal:', err);
      setErrorMsg(err.message || 'Không thể lưu tài liệu. Hãy kiểm tra lại kết nối hoặc dữ liệu.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Modal Box */}
      <div className="relative z-10 w-full max-w-3xl bg-[#181d26] rounded-3xl shadow-2xl border border-[#313a4a] overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#313a4a] bg-[#1c222c] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              {editingDoc ? 'Chỉnh sửa tài liệu' : 'Thêm tài liệu / Giáo án mới'}
            </h3>
            <p className="text-xs text-slate-400">
              Dữ liệu sẽ được lưu trữ vĩnh viễn trên hệ thống và đồng bộ trực tuyến.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 bg-[#181d26]">
          
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs sm:text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Module & Subcategory Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Modul chính *
              </label>
              <select
                id="form-module-select"
                value={moduleId}
                onChange={(e) => handleModuleChange(e.target.value as ModuleId)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#374355] text-sm font-medium bg-[#222834] text-white focus:border-[#3b82f6] outline-none cursor-pointer"
              >
                {MODULES.map((mod) => (
                  <option key={mod.id} value={mod.id} className="bg-[#181d26] text-white">
                    {mod.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Lựa chọn danh mục con *
              </label>
              <select
                id="form-subcategory-select"
                value={subCategoryId}
                onChange={(e) => handleSubCategoryChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#374355] text-sm font-medium bg-[#222834] text-white focus:border-[#3b82f6] outline-none cursor-pointer"
              >
                {activeModuleConfig.subCategories.map((sub) => (
                  <option key={sub.id} value={sub.id} className="bg-[#181d26] text-white">
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Document Title */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Tên tài liệu / Kế hoạch bài dạy *
            </label>
            <input
              id="form-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Kế hoạch bài dạy: Hàm số bậc hai và đồ thị (Toán 10)..."
              className="w-full px-4 py-2.5 rounded-xl border border-[#374355] text-sm font-semibold text-white bg-[#222834] placeholder-slate-500 focus:border-[#3b82f6] outline-none transition-all"
            />
          </div>

          {/* Academic Metadata: School Year, Semester, Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Năm học
              </label>
              <div className="relative">
                <input
                  type="text"
                  list="school-years-list"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  placeholder="2024 - 2025"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] placeholder-slate-500 focus:border-[#3b82f6] outline-none"
                />
                <datalist id="school-years-list">
                  {ACADEMIC_YEARS.map((yr) => (
                    <option key={yr} value={yr} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Học kỳ
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value as any)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none"
              >
                <option value="Học kỳ I" className="bg-[#181d26]">Học kỳ I</option>
                <option value="Học kỳ II" className="bg-[#181d26]">Học kỳ II</option>
                <option value="Cả năm" className="bg-[#181d26]">Cả năm</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Khối lớp
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as any)}
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-sm text-white bg-[#222834] focus:border-[#3b82f6] outline-none"
              >
                <option value="10" className="bg-[#181d26]">Khối 10</option>
                <option value="11" className="bg-[#181d26]">Khối 11</option>
                <option value="12" className="bg-[#181d26]">Khối 12</option>
                <option value="all" className="bg-[#181d26]">Tất cả các khối</option>
              </select>
            </div>

          </div>

          {/* File Upload & Google Drive Link */}
          <div className="p-4 rounded-2xl bg-[#222834] border border-[#374355] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Đính kèm tệp tin & Liên kết trực tuyến
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-800/40">
                Tối đa 2 MB / tệp
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* File upload picker */}
              <div className="relative">
                <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#374355] hover:border-[#3b82f6] rounded-xl bg-[#181d26] cursor-pointer transition-colors group">
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-blue-400 mb-1 transition-colors" />
                  <span className="text-xs font-medium text-slate-200 text-center line-clamp-1">
                    {uploading ? 'Đang xử lý tệp...' : fileName ? fileName : 'Chọn hoặc kéo thả tệp tại đây'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">Dung lượng ≤ 2 MB (Word, PDF, Excel, PPTX)</span>
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*"
                  />
                </label>
              </div>

              {/* Google Drive Link */}
              <div className="flex flex-col justify-between space-y-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Liên kết Google Drive / OneDrive
                  </label>
                  <div className="relative">
                    <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={driveLink}
                      onChange={(e) => setDriveLink(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#374355] bg-[#181d26] text-white placeholder-slate-500 focus:border-[#3b82f6] outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Loại file
                    </label>
                    <select
                      value={fileType}
                      onChange={(e) => setFileType(e.target.value as FileType)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#374355] bg-[#181d26] text-white focus:border-[#3b82f6] outline-none"
                    >
                      <option value="pdf" className="bg-[#181d26]">PDF</option>
                      <option value="docx" className="bg-[#181d26]">Word (.docx)</option>
                      <option value="xlsx" className="bg-[#181d26]">Excel (.xlsx)</option>
                      <option value="pptx" className="bg-[#181d26]">PowerPoint (.pptx)</option>
                      <option value="link" className="bg-[#181d26]">Liên kết Drive</option>
                      <option value="text" className="bg-[#181d26]">Văn bản soạn</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      Dung lượng
                    </label>
                    <input
                      type="text"
                      value={fileSize}
                      onChange={(e) => setFileSize(e.target.value)}
                      placeholder="1.2 MB"
                      className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-[#374355] bg-[#181d26] text-white placeholder-slate-500 focus:border-[#3b82f6] outline-none"
                    />
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Mô tả tóm tắt
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú về mục tiêu, chuẩn CV 5512, tích hợp CNTT hoặc cấu trúc đề thi..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-xs sm:text-sm text-white bg-[#222834] placeholder-slate-500 focus:border-[#3b82f6] outline-none resize-none"
            />
          </div>

          {/* Detailed Content / Outline */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Nội dung chi tiết / Kế hoạch bài dạy
              </label>
              <span className="text-[11px] text-slate-400">Hỗ trợ định dạng văn bản / Markdown</span>
            </div>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="# KẾ HOẠCH BÀI DẠY...&#10;I. MỤC TIÊU&#10;II. THIẾT BỊ DẠY HỌC&#10;III. TIẾN TRÌNH DẠY HỌC..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#374355] text-xs sm:text-sm font-mono text-slate-200 bg-[#222834] placeholder-slate-500 focus:border-[#3b82f6] outline-none"
            />
          </div>

          {/* Tags & Pinned */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Từ khóa / Nhãn (Cách nhau dấu phẩy)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="CV 5512, Toán 10, KNTT, Đề thi..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#374355] text-xs sm:text-sm text-white bg-[#222834] placeholder-slate-500 focus:border-[#3b82f6] outline-none"
              />
            </div>

            <div className="pt-4 sm:pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 rounded text-[#1d62ed] focus:ring-blue-500 border-[#374355] bg-[#222834]"
                />
                <span className="text-xs font-bold text-slate-200 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  Ghim tài liệu quan trọng lên đầu trang
                </span>
              </label>
            </div>

          </div>

          {/* Footer Save Actions */}
          <div className="pt-4 border-t border-[#313a4a] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-slate-300 hover:bg-[#222834] transition-colors cursor-pointer"
            >
              Hủy bỏ
            </button>

            <button
              id="form-submit-save-btn"
              type="submit"
              disabled={isSaving || uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#1d62ed] hover:bg-[#1853cc] active:bg-[#1444a7] shadow-sm shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {uploading
                  ? 'Đang xử lý tệp...'
                  : isSaving
                  ? 'Đang lưu trữ...'
                  : editingDoc
                  ? 'Lưu thay đổi'
                  : 'Lưu tài liệu'}
              </span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

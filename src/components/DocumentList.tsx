import React, { useState, useMemo } from 'react';
import { 
  Filter, 
  Grid, 
  List, 
  ArrowUpDown, 
  FileQuestion, 
  Plus, 
  FolderOpen,
  Calendar,
  Layers,
  Sparkles,
  CheckCircle2,
  FileText,
  Star,
  Edit,
  Trash2,
  ExternalLink,
  Printer,
  Eye
} from 'lucide-react';
import { DocumentItem, ModuleId, FileType } from '../types';
import { MODULES } from '../data/modules';
import { DocumentCard } from './DocumentCard';
import { exportDocumentToWord, exportDocumentToPdf, downloadOriginalDocument } from '../utils/documentExport';
import { Download } from 'lucide-react';

interface DocumentListProps {
  documents: DocumentItem[];
  selectedModuleId: ModuleId | 'all' | 'pinned';
  selectedSubCategoryId: string | 'all';
  searchQuery: string;
  isAdmin: boolean;
  onView: (doc: DocumentItem) => void;
  onEdit: (doc: DocumentItem) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenAddModal: () => void;
  onClearFilters: () => void;
}

export const DocumentList: React.FC<DocumentListProps> = ({
  documents,
  selectedModuleId,
  selectedSubCategoryId,
  searchQuery,
  isAdmin,
  onView,
  onEdit,
  onDelete,
  onTogglePin,
  onOpenAddModal,
  onClearFilters,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [schoolYearFilter, setSchoolYearFilter] = useState<string>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [fileTypeFilter, setFileTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'title' | 'pinned'>('date-desc');

  // Extract all distinct school years from documents for multi-year management
  const availableSchoolYears = useMemo(() => {
    const years = new Set<string>();
    years.add('2026 - 2027');
    years.add('2025 - 2026');
    years.add('2024 - 2025');
    years.add('2023 - 2024');
    years.add('2022 - 2023');
    years.add('2021 - 2022');
    documents.forEach((d) => {
      if (d.schoolYear && d.schoolYear.trim()) {
        years.add(d.schoolYear.trim());
      }
    });
    return Array.from(years).sort().reverse();
  }, [documents]);

  // Find active module metadata
  const activeModule = useMemo(() => {
    if (selectedModuleId === 'all' || selectedModuleId === 'pinned') return null;
    return MODULES.find((m) => m.id === selectedModuleId);
  }, [selectedModuleId]);

  const activeSubCategory = useMemo(() => {
    if (!activeModule || selectedSubCategoryId === 'all') return null;
    return activeModule.subCategories.find((s) => s.id === selectedSubCategoryId);
  }, [activeModule, selectedSubCategoryId]);

  // Filtered & Sorted documents
  const filteredDocuments = useMemo(() => {
    return documents
      .filter((doc) => {
        // Module filter
        if (selectedModuleId === 'pinned') {
          if (!doc.pinned) return false;
        } else if (selectedModuleId !== 'all') {
          if (doc.moduleId !== selectedModuleId) return false;
        }

        // Subcategory filter
        if (selectedSubCategoryId !== 'all') {
          if (doc.subCategoryId !== selectedSubCategoryId) return false;
        }

        // School Year filter
        if (schoolYearFilter !== 'all') {
          if (doc.schoolYear && doc.schoolYear !== schoolYearFilter) return false;
        }

        // Grade filter
        if (gradeFilter !== 'all') {
          if (doc.grade && doc.grade !== gradeFilter) return false;
        }

        // Semester filter
        if (semesterFilter !== 'all') {
          if (doc.semester && doc.semester !== semesterFilter) return false;
        }

        // File type filter
        if (fileTypeFilter !== 'all') {
          if (doc.fileType !== fileTypeFilter) return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchTitle = doc.title.toLowerCase().includes(q);
          const matchDesc = doc.description?.toLowerCase().includes(q) || false;
          const matchSub = doc.subCategoryName.toLowerCase().includes(q);
          const matchTags = doc.tags?.some((t) => t.toLowerCase().includes(q)) || false;
          const matchContent = doc.content?.toLowerCase().includes(q) || false;
          const matchFile = doc.fileName?.toLowerCase().includes(q) || false;
          if (!matchTitle && !matchDesc && !matchSub && !matchTags && !matchContent && !matchFile) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'pinned') {
          if (a.pinned && !b.pinned) return -1;
          if (!a.pinned && b.pinned) return 1;
        }
        if (sortBy === 'date-desc') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'date-asc') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'title') {
          return a.title.localeCompare(b.title, 'vi');
        }
        return 0;
      });
  }, [
    documents,
    selectedModuleId,
    selectedSubCategoryId,
    schoolYearFilter,
    gradeFilter,
    semesterFilter,
    fileTypeFilter,
    searchQuery,
    sortBy,
  ]);

  // Section heading text
  const getSectionTitle = () => {
    if (selectedModuleId === 'pinned') return 'Tài liệu đã ghim nổi bật';
    if (activeSubCategory) return activeSubCategory.name;
    if (activeModule) return activeModule.name;
    return 'Tất cả tài liệu và hồ sơ';
  };

  const getSectionDescription = () => {
    if (selectedModuleId === 'pinned') return 'Danh sách các kế hoạch giáo dục, giáo án và đề thi quan trọng được đánh dấu sao.';
    if (activeSubCategory) return activeSubCategory.description || '';
    if (activeModule) return activeModule.description;
    return 'Toàn bộ giáo án các khối 10, 11, 12, chuyên đề, hồ sơ cá nhân và ngân hàng đề thi.';
  };

  return (
    <div className="space-y-6">
      
      {/* Category Title & Controls Bar */}
      <div className="bg-[#181d26] rounded-2xl p-5 sm:p-6 border border-[#313a4a] shadow-md space-y-4">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {getSectionTitle()}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-950/70 text-blue-300 border border-blue-800/80">
                {filteredDocuments.length} tài liệu
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl">
              {getSectionDescription()}
            </p>
          </div>

          {/* View Mode & Add Button */}
          <div className="flex items-center gap-2.5 self-start md:self-auto">
            
            {/* Grid / Table switch */}
            <div className="flex items-center p-1 bg-[#222834] rounded-xl border border-[#374355]">
              <button
                id="view-mode-grid-btn"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#1d62ed] text-white shadow-xs font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Dạng lưới thẻ"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                id="view-mode-table-btn"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-[#1d62ed] text-white shadow-xs font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Dạng danh sách bảng"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Add Document button */}
            <button
              id="list-add-doc-btn"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1d62ed] hover:bg-[#1853cc] active:bg-[#1444a7] text-white shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm mới</span>
            </button>

          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="pt-3 border-t border-[#313a4a] flex flex-wrap items-center justify-between gap-3 text-xs">
          
          <div className="flex flex-wrap items-center gap-2">
            
            {/* School Year Filter */}
            <select
              id="filter-schoolyear-select"
              value={schoolYearFilter}
              onChange={(e) => setSchoolYearFilter(e.target.value)}
              className="bg-[#222834] hover:bg-[#28313f] text-slate-200 font-medium px-3 py-1.5 rounded-xl border border-[#374355] outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="all">Tất cả Năm học</option>
              {availableSchoolYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            {/* Grade Filter */}
            <select
              id="filter-grade-select"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              className="bg-[#222834] hover:bg-[#28313f] text-slate-200 font-medium px-3 py-1.5 rounded-xl border border-[#374355] outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="all">Tất cả Khối</option>
              <option value="10">Khối 10</option>
              <option value="11">Khối 11</option>
              <option value="12">Khối 12</option>
            </select>

            {/* Semester Filter */}
            <select
              id="filter-semester-select"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="bg-[#222834] hover:bg-[#28313f] text-slate-200 font-medium px-3 py-1.5 rounded-xl border border-[#374355] outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="all">Tất cả Học kỳ</option>
              <option value="Học kỳ I">Học kỳ I</option>
              <option value="Học kỳ II">Học kỳ II</option>
              <option value="Cả năm">Cả năm</option>
            </select>

            {/* File Type Filter */}
            <select
              id="filter-filetype-select"
              value={fileTypeFilter}
              onChange={(e) => setFileTypeFilter(e.target.value)}
              className="bg-[#222834] hover:bg-[#28313f] text-slate-200 font-medium px-3 py-1.5 rounded-xl border border-[#374355] outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="all">Định dạng file</option>
              <option value="pdf">PDF</option>
              <option value="docx">Word (.docx)</option>
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="pptx">PowerPoint</option>
              <option value="link">Google Drive</option>
            </select>

            {/* Clear filters button if active */}
            {(schoolYearFilter !== 'all' || gradeFilter !== 'all' || semesterFilter !== 'all' || fileTypeFilter !== 'all' || searchQuery) && (
              <button
                onClick={() => {
                  setSchoolYearFilter('all');
                  setGradeFilter('all');
                  setSemesterFilter('all');
                  setFileTypeFilter('all');
                  onClearFilters();
                }}
                className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded-lg hover:bg-rose-950/40 cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            )}

          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-1.5 ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              id="sort-by-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#222834] text-slate-200 font-medium py-1 px-2 rounded-lg border border-[#374355] outline-none cursor-pointer focus:ring-1 focus:ring-blue-500"
            >
              <option value="date-desc">Mới nhất trước</option>
              <option value="date-asc">Cũ nhất trước</option>
              <option value="pinned">Ghim lên đầu</option>
              <option value="title">Tên A-Z</option>
            </select>
          </div>

        </div>

      </div>

      {/* Main Content Area: Cards or Table */}
      {filteredDocuments.length === 0 ? (
        <div className="bg-[#181d26] rounded-2xl p-12 text-center border border-[#313a4a] shadow-md space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-950/70 text-blue-400 border border-blue-800/80 flex items-center justify-center mx-auto">
            <FolderOpen className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Không tìm thấy tài liệu nào</h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Không có tài liệu nào phù hợp với danh mục hoặc từ khóa tìm kiếm hiện tại.
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              onClick={() => {
                setGradeFilter('all');
                setSemesterFilter('all');
                setFileTypeFilter('all');
                onClearFilters();
              }}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-200 bg-[#222834] hover:bg-[#28313f] border border-[#374355] transition-colors cursor-pointer"
            >
              Xóa tất cả bộ lọc
            </button>
            <button
              onClick={onOpenAddModal}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#1d62ed] hover:bg-[#1853cc] transition-colors cursor-pointer"
            >
              Thêm tài liệu mới
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredDocuments.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              isAdmin={isAdmin}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onTogglePin={onTogglePin}
            />
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-[#181d26] rounded-2xl border border-[#313a4a] shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-200">
              <thead className="bg-[#222834] text-xs font-bold text-slate-300 uppercase border-b border-[#313a4a]">
                <tr>
                  <th className="py-3.5 px-4">Tên tài liệu / Kế hoạch</th>
                  <th className="py-3.5 px-3">Danh mục</th>
                  <th className="py-3.5 px-3">Học kỳ</th>
                  <th className="py-3.5 px-3">Năm học</th>
                  <th className="py-3.5 px-3">Định dạng</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a3444]">
                {filteredDocuments.map((doc) => (
                  <tr 
                    key={doc.id}
                    className={`hover:bg-[#222834]/80 transition-colors ${doc.pinned ? 'bg-amber-950/20' : ''}`}
                  >
                    <td className="py-3 px-4 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        {doc.pinned && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />}
                        <span 
                          onClick={() => onView(doc)}
                          className="cursor-pointer hover:text-blue-400 line-clamp-1"
                        >
                          {doc.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-xs px-2 py-0.5 rounded-md bg-[#222834] text-slate-300 font-medium border border-[#374355]">
                        {doc.subCategoryName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400">
                      {doc.semester || 'Cả năm'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400">
                      {doc.schoolYear}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-md bg-blue-950/70 text-blue-300 border border-blue-800/80">
                        {doc.fileType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onView(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold text-blue-300 bg-blue-950/70 hover:bg-blue-900/80 border border-blue-800/80 cursor-pointer"
                          title="Mở cửa sổ xem trước tài liệu (Word / PDF)"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Xem trước</span>
                        </button>

                        {/* Download Original if uploaded, otherwise Word */}
                        <button
                          onClick={() => downloadOriginalDocument(doc)}
                          className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          title={doc.fileUrl ? `Tải tệp gốc: ${doc.fileName || doc.title}` : 'Tải xuống tài liệu'}
                        >
                          <Download className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => exportDocumentToWord(doc)}
                          className="p-1 text-slate-400 hover:text-blue-400 cursor-pointer"
                          title="Xuất file Word (.doc)"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => exportDocumentToPdf(doc)}
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="In / Lưu PDF"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {doc.driveLink && (
                          <a
                            href={doc.driveLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-blue-400 cursor-pointer"
                            title="Mở Google Drive"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => onEdit(doc)}
                              className="p-1 text-slate-400 hover:text-blue-400 cursor-pointer"
                              title="Sửa"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => onDelete(doc.id)}
                              className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

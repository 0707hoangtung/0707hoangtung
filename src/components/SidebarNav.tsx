import React from 'react';
import { 
  BookOpen, 
  BookMarked, 
  GraduationCap, 
  FolderKanban, 
  FileSpreadsheet, 
  LayoutGrid, 
  ChevronRight,
  ChevronDown,
  Star,
  FileText
} from 'lucide-react';
import { ModuleId, DocumentItem } from '../types';
import { MODULES } from '../data/modules';

interface SidebarNavProps {
  selectedModuleId: ModuleId | 'all' | 'pinned';
  selectedSubCategoryId: string | 'all';
  onSelectCategory: (moduleId: ModuleId | 'all' | 'pinned', subCategoryId?: string) => void;
  documents: DocumentItem[];
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  selectedModuleId,
  selectedSubCategoryId,
  onSelectCategory,
  documents,
  isOpenMobile,
  onCloseMobile,
}) => {
  // Compute counts
  const totalDocs = documents.length;
  const pinnedCount = documents.filter((d) => d.pinned).length;

  const getModuleCount = (moduleId: ModuleId) => {
    return documents.filter((d) => d.moduleId === moduleId).length;
  };

  const getSubCategoryCount = (subId: string) => {
    return documents.filter((d) => d.subCategoryId === subId).length;
  };

  // Helper icon selector
  const getModuleIcon = (id: ModuleId) => {
    switch (id) {
      case 'giao-an-10':
        return <BookOpen className="w-4 h-4 text-[#1d62ed]" />;
      case 'giao-an-11':
        return <BookMarked className="w-4 h-4 text-indigo-600" />;
      case 'giao-an-12':
        return <GraduationCap className="w-4 h-4 text-blue-600" />;
      case 'ho-so-ca-nhan':
        return <FolderKanban className="w-4 h-4 text-amber-600" />;
      case 'tai-lieu':
        return <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
    }
  };

  const content = (
    <div className="flex flex-col h-full bg-[#181d26] border-r lg:border border-[#313a4a] w-full sm:w-72 lg:w-80 shadow-lg lg:rounded-2xl overflow-hidden">
      
      {/* Top Quick Filters */}
      <div className="p-4 border-b border-[#313a4a] space-y-1">
        <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-3 mb-1">
          Chế độ xem
        </div>

        <button
          id="nav-all-documents-btn"
          onClick={() => {
            onSelectCategory('all', 'all');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
            selectedModuleId === 'all'
              ? 'bg-[#1d62ed] text-white font-bold shadow-xs'
              : 'text-slate-300 hover:bg-[#222834] hover:text-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <LayoutGrid className={`w-4 h-4 ${selectedModuleId === 'all' ? 'text-white' : 'text-slate-400'}`} />
            <span>Tất cả tài liệu</span>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
            selectedModuleId === 'all' ? 'bg-white/20 text-white' : 'bg-[#28313f] text-slate-300'
          }`}>
            {totalDocs}
          </span>
        </button>

        <button
          id="nav-pinned-documents-btn"
          onClick={() => {
            onSelectCategory('pinned', 'all');
            onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer ${
            selectedModuleId === 'pinned'
              ? 'bg-amber-500 text-white font-bold shadow-xs'
              : 'text-slate-300 hover:bg-amber-950/30 hover:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Star className={`w-4 h-4 ${selectedModuleId === 'pinned' ? 'text-white fill-white' : 'text-amber-400 fill-amber-400'}`} />
            <span>Đã ghim quan trọng</span>
          </div>
          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
            selectedModuleId === 'pinned' ? 'bg-white/20 text-white' : 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
          }`}>
            {pinnedCount}
          </span>
        </button>
      </div>

      {/* Primary Modules List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-3">
          Danh mục Modul chính
        </div>

        <div className="space-y-3">
          {MODULES.map((mod) => {
            const isSelected = selectedModuleId === mod.id;
            const count = getModuleCount(mod.id);

            return (
              <div key={mod.id} className="rounded-xl overflow-hidden border border-[#313a4a] bg-[#222834] shadow-xs">
                {/* Module Header Button */}
                <button
                  id={`nav-module-${mod.id}-btn`}
                  onClick={() => {
                    onSelectCategory(mod.id, 'all');
                    onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-950/70 font-bold text-blue-300 shadow-xs border-b border-blue-800/80'
                      : 'hover:bg-[#28313f] text-slate-200 font-semibold'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-lg bg-[#181d26] shadow-xs border border-[#374355] shrink-0">
                      {getModuleIcon(mod.id)}
                    </div>
                    <div className="truncate">
                      <div className="text-sm font-bold text-white">{mod.name}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#181d26] border border-[#374355] text-slate-300">
                      {count}
                    </span>
                    {isSelected ? (
                      <ChevronDown className="w-4 h-4 text-blue-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Subcategories (Expanded view) */}
                <div className="p-1.5 space-y-1 bg-[#1c222c]">
                  {/* Option: View All in this module */}
                  <button
                    id={`nav-sub-${mod.id}-all-btn`}
                    onClick={() => {
                      onSelectCategory(mod.id, 'all');
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      isSelected && selectedSubCategoryId === 'all'
                        ? 'bg-[#1d62ed] text-white font-bold shadow-xs'
                        : 'text-slate-300 hover:bg-[#28313f] hover:text-white font-medium'
                    }`}
                  >
                    <span>Tất cả {mod.shortName}</span>
                    <span className={`text-[11px] ${isSelected && selectedSubCategoryId === 'all' ? 'text-white' : 'text-slate-400'}`}>
                      {count}
                    </span>
                  </button>

                  {/* SubCategory items */}
                  {mod.subCategories.map((sub) => {
                    const isSubSelected = isSelected && selectedSubCategoryId === sub.id;
                    const subCount = getSubCategoryCount(sub.id);

                    return (
                      <button
                        key={sub.id}
                        id={`nav-sub-${sub.id}-btn`}
                        onClick={() => {
                          onSelectCategory(mod.id, sub.id);
                          onCloseMobile();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                          isSubSelected
                            ? 'bg-blue-900/60 text-blue-200 font-bold border border-blue-700/80'
                            : 'text-slate-300 hover:bg-[#28313f] hover:text-white font-medium'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate pr-1">
                          <FileText className={`w-3.5 h-3.5 shrink-0 ${isSubSelected ? 'text-blue-300' : 'text-slate-400'}`} />
                          <span className="truncate">{sub.name}</span>
                        </div>
                        <span className={`text-[11px] font-semibold shrink-0 ${isSubSelected ? 'text-blue-300' : 'text-slate-400'}`}>
                          {subCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer info */}
      <div className="p-4 border-t border-[#313a4a] text-xs text-slate-400 bg-[#181d26]">
        <div className="flex items-center justify-between">
          <span>Chuẩn GDPT 2018 & CV 5512</span>
          <span className="font-semibold text-blue-400">v2.5 Pro</span>
        </div>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block sticky top-20 h-[calc(100vh-5rem)] shrink-0">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity" 
            onClick={onCloseMobile} 
          />
          <div className="relative z-10 w-4/5 max-w-xs h-full shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
};

export type ModuleId = 
  | 'giao-an-10'
  | 'giao-an-11'
  | 'giao-an-12'
  | 'ho-so-ca-nhan'
  | 'tai-lieu';

export interface ModuleConfig {
  id: ModuleId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  accentColor: string;
  subCategories: SubCategoryConfig[];
}

export interface SubCategoryConfig {
  id: string;
  name: string;
  description?: string;
  grade?: '10' | '11' | '12' | 'all';
  type?: 'giao-an' | 'ho-so' | 'de-thi' | 'tltk';
}

export type FileType = 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'link' | 'text';

export interface DocumentItem {
  id: string;
  title: string;
  moduleId: ModuleId;
  subCategoryId: string;
  subCategoryName: string;
  grade?: '10' | '11' | '12' | 'all';
  schoolYear: string;
  semester?: 'Học kỳ I' | 'Học kỳ II' | 'Cả năm';
  fileType: FileType;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string; // base64 data url or hosted link
  fileId?: string; // cloud firestore binary file storage identifier
  driveLink?: string; // Google drive or onedrive link
  description?: string;
  content?: string; // markdown or detailed note/outline
  previewHtml?: string; // rich HTML extracted from uploaded docx
  pinned?: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  author: string;
}

export interface TeacherProfile {
  name: string;
  title: string;
  subject: string;
  school: string;
  academicYear: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  bio: string;
  homeroomClass?: string;
  address?: string;
}

export interface AppStats {
  totalDocuments: number;
  totalGiaoAn10: number;
  totalGiaoAn11: number;
  totalGiaoAn12: number;
  totalHoSo: number;
  totalTaiLieu: number;
  lastUpdated: string;
}

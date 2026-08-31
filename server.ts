import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { INITIAL_DOCUMENTS, INITIAL_TEACHER_PROFILE } from './src/data/initialData.ts';
import { DocumentItem, TeacherProfile } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

// Middleware for parsing JSON with generous payload limit for file attachments/base64
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Persistent Database Directory & File
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Multer storage for direct binary multipart file uploads
const multerStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    let originalName = file.originalname || 'document.bin';
    try {
      // Decode utf-8 name properly from headers if needed
      originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    } catch {}
    const ext = path.extname(originalName) || '.bin';
    const safeBase = path.basename(originalName, ext).replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    const uniqueFileName = `${Date.now()}_${safeBase}${ext}`;
    cb(null, uniqueFileName);
  },
});

const uploadMiddleware = multer({
  storage: multerStorage,
  limits: { fileSize: 30 * 1024 * 1024 }, // 30 MB server-side limit
});

const MIME_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
};

// Serve uploaded files statically with explicit headers
app.use('/uploads', express.static(UPLOADS_DIR, {
  setHeaders: (res, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    if (MIME_TYPES[ext]) {
      res.setHeader('Content-Type', MIME_TYPES[ext]);
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));

interface DatabaseSchema {
  documents: DocumentItem[];
  profile: TeacherProfile;
  adminPassword?: string;
  lastUpdated: string;
}

const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Tunganh7787';

function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data.documents)) {
        if (!data.adminPassword) {
          data.adminPassword = DEFAULT_ADMIN_PASSWORD;
        }
        if (!data.profile) {
          data.profile = INITIAL_TEACHER_PROFILE;
        }
        return data;
      }
    }
  } catch (err) {
    console.error('Error reading database file, resetting to initial state:', err);
  }

  const initialData: DatabaseSchema = {
    documents: INITIAL_DOCUMENTS,
    profile: INITIAL_TEACHER_PROFILE,
    adminPassword: DEFAULT_ADMIN_PASSWORD,
    lastUpdated: new Date().toISOString(),
  };
  saveDatabase(initialData);
  return initialData;
}

function saveDatabase(data: DatabaseSchema): void {
  try {
    data.lastUpdated = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

// Memory cache loaded on startup
let db = loadDatabase();

// Middleware to check admin authorization
function checkAdminAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader ? authHeader.replace(/^Bearer\s+/i, '') : '';
  const bodyPassword = req.body?.adminPassword;
  const currentPass = db.adminPassword || DEFAULT_ADMIN_PASSWORD;

  if (
    token === currentPass ||
    token === DEFAULT_ADMIN_PASSWORD ||
    token === 'admin-session-tunganh7787' ||
    token === 'Tunganh7787' ||
    (typeof token === 'string' && token.startsWith('admin-session-')) ||
    bodyPassword === currentPass ||
    bodyPassword === DEFAULT_ADMIN_PASSWORD
  ) {
    return next();
  }
  return res.status(401).json({ error: 'Mật khẩu quản trị viên không chính xác hoặc đã hết hạn.' });
}

// ----------------- API ROUTES -----------------

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', serverTime: new Date().toISOString() });
});

// 2. Auth endpoint
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  const currentPass = db.adminPassword || DEFAULT_ADMIN_PASSWORD;
  if (password === currentPass) {
    res.json({
      success: true,
      token: 'admin-session-tunganh7787',
      role: 'admin',
      name: db.profile.name,
      message: 'Đăng nhập quyền Quản trị viên thành công.',
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Mật khẩu quản trị viên không chính xác. Vui lòng thử lại!',
    });
  }
});

// 2.1 Change Password endpoint
app.post('/api/auth/change-password', checkAdminAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const storedPass = db.adminPassword || DEFAULT_ADMIN_PASSWORD;

  if (!newPassword || newPassword.trim().length < 4) {
    return res.status(400).json({
      success: false,
      message: 'Mật khẩu mới phải có ít nhất 4 ký tự.',
    });
  }

  // If currentPassword was supplied, check it
  if (currentPassword && currentPassword !== storedPass) {
    return res.status(400).json({
      success: false,
      message: 'Mật khẩu hiện tại không chính xác.',
    });
  }

  db.adminPassword = newPassword.trim();
  saveDatabase(db);

  res.json({
    success: true,
    message: 'Đổi mật khẩu quản trị viên thành công!',
  });
});

// 3. Get all documents
app.get('/api/documents', (req, res) => {
  res.json({
    documents: db.documents,
    lastUpdated: db.lastUpdated,
  });
});

// 4. Create a new document (Admin)
app.post('/api/documents', checkAdminAuth, (req, res) => {
  const newDoc: DocumentItem = {
    ...req.body,
    id: req.body.id || `doc-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    createdAt: req.body.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // Prevent duplicate IDs in server database
  db.documents = [newDoc, ...db.documents.filter(d => d.id !== newDoc.id)];
  saveDatabase(db);
  res.status(201).json({ success: true, document: newDoc });
});

// 5. Update an existing document (Admin)
app.put('/api/documents/:id', checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const index = db.documents.findIndex(d => d.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Không tìm thấy tài liệu cần cập nhật.' });
  }

  db.documents[index] = {
    ...db.documents[index],
    ...req.body,
    id, // protect id
    updatedAt: new Date().toISOString(),
  };

  saveDatabase(db);
  res.json({ success: true, document: db.documents[index] });
});

// 6. Delete a document (Admin)
app.delete('/api/documents/:id', checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const initialLength = db.documents.length;
  db.documents = db.documents.filter(d => d.id !== id);

  saveDatabase(db);
  res.json({ 
    success: true, 
    message: db.documents.length < initialLength ? 'Đã xóa tài liệu thành công.' : 'Tài liệu đã được xóa.',
    id 
  });
});

// 7. Toggle pin status (Admin)
app.patch('/api/documents/:id/pin', checkAdminAuth, (req, res) => {
  const { id } = req.params;
  const doc = db.documents.find(d => d.id === id);
  if (!doc) {
    return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  }
  doc.pinned = !doc.pinned;
  doc.updatedAt = new Date().toISOString();
  saveDatabase(db);
  res.json({ success: true, pinned: doc.pinned, document: doc });
});

// 8. Upload file handler (Supports direct multipart/form-data upload AND base64 JSON upload)
app.post('/api/upload', uploadMiddleware.single('file'), (req, res) => {
  try {
    // 1. Direct binary multipart file upload (Recommended, handles 1MB - 20MB files fast and safely)
    if (req.file) {
      let originalName = req.file.originalname || 'document.bin';
      try {
        originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
      } catch {}

      const fileUrl = `/uploads/${req.file.filename}`;
      return res.json({
        success: true,
        fileUrl,
        fileName: originalName,
        storedFileName: req.file.filename,
        originalName: originalName,
        fileSize: req.file.size > 1024 * 1024 
          ? `${(req.file.size / (1024 * 1024)).toFixed(2)} MB` 
          : `${Math.round(req.file.size / 1024)} KB`,
      });
    }

    // 2. Base64 JSON fallback payload
    const { fileName, fileData, fileType } = req.body || {};
    if (!fileData || !fileName) {
      return res.status(400).json({ error: 'Thiếu dữ liệu file để tải lên.' });
    }

    // Clean file name and preserve extension
    const ext = path.extname(fileName) || (fileType ? `.${fileType}` : '.bin');
    const safeBase = path.basename(fileName, ext).replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    const uniqueFileName = `${Date.now()}_${safeBase}${ext}`;
    const filePath = path.join(UPLOADS_DIR, uniqueFileName);

    // If fileData is base64 string
    const base64Data = fileData.includes(';base64,') ? fileData.split(';base64,').pop() : fileData;
    const fileBuffer = Buffer.from(base64Data, 'base64');

    fs.writeFileSync(filePath, fileBuffer);

    const fileUrl = `/uploads/${uniqueFileName}`;
    res.json({
      success: true,
      fileUrl,
      fileName: fileName,
      storedFileName: uniqueFileName,
      originalName: fileName,
      fileSize: fileBuffer.length > 1024 * 1024
        ? `${(fileBuffer.length / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.round(fileBuffer.length / 1024)} KB`,
    });
  } catch (err) {
    console.error('File upload error:', err);
    res.status(500).json({ error: 'Lỗi trong quá trình lưu trữ file.' });
  }
});

// Serve static uploaded files directly
app.use('/uploads', express.static(UPLOADS_DIR, {
  setHeaders: (res, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.removeHeader('X-Frame-Options');
  },
}));

// 8.1 Direct File Download with Original Filename
app.get('/api/download/:fileName', (req, res) => {
  try {
    const rawFileName = decodeURIComponent(req.params.fileName || '');
    const requestedName = (req.query.name as string) || rawFileName;
    const safeStoredName = path.basename(rawFileName);
    let filePath = path.join(UPLOADS_DIR, safeStoredName);

    if (!fs.existsSync(filePath)) {
      // Try searching for file matching basename in UPLOADS_DIR
      const files = fs.readdirSync(UPLOADS_DIR);
      const matched = files.find(f => f === safeStoredName || f.endsWith(safeStoredName) || safeStoredName.endsWith(f));
      if (matched) {
        filePath = path.join(UPLOADS_DIR, matched);
      }
    }

    if (fs.existsSync(filePath)) {
      return res.download(filePath, requestedName);
    }
    return res.status(404).send('Không tìm thấy tệp tin trên máy chủ.');
  } catch (err) {
    console.error('Download error:', err);
    res.status(500).send('Lỗi khi tải tệp tin.');
  }
});

// 8.2 Direct File Preview with proper Content-Type
app.get('/api/preview-file/:fileName', (req, res) => {
  try {
    const rawFileName = decodeURIComponent(req.params.fileName || '');
    const safeStoredName = path.basename(rawFileName);
    let filePath = path.join(UPLOADS_DIR, safeStoredName);

    if (!fs.existsSync(filePath)) {
      // Try fuzzy search in UPLOADS_DIR
      const files = fs.readdirSync(UPLOADS_DIR);
      const matched = files.find(f => f === safeStoredName || f.endsWith(safeStoredName) || safeStoredName.endsWith(f));
      if (matched) {
        filePath = path.join(UPLOADS_DIR, matched);
      }
    }

    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Accept-Ranges', 'bytes');
      res.removeHeader('X-Frame-Options');
      return res.sendFile(filePath);
    }
    return res.status(404).send('Không tìm thấy tệp tin trên máy chủ.');
  } catch (err) {
    console.error('Preview error:', err);
    res.status(500).send('Lỗi khi xem trước tệp tin.');
  }
});

// 9. Profile management
app.get('/api/profile', (req, res) => {
  res.json(db.profile);
});

app.put('/api/profile', checkAdminAuth, (req, res) => {
  db.profile = {
    ...db.profile,
    ...req.body,
  };
  saveDatabase(db);
  res.json({ success: true, profile: db.profile });
});

// 10. Backup export & restore
app.get('/api/backup/export', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename=HoSoGiaoVien_Backup_${new Date().toISOString().slice(0, 10)}.json`);
  res.send(JSON.stringify(db, null, 2));
});

app.post('/api/backup/import', checkAdminAuth, (req, res) => {
  const { data } = req.body;
  if (!data || !Array.isArray(data.documents)) {
    return res.status(400).json({ error: 'Định dạng dữ liệu sao lưu không hợp lệ.' });
  }

  db = {
    documents: data.documents,
    profile: data.profile || db.profile,
    lastUpdated: new Date().toISOString(),
  };
  saveDatabase(db);
  res.json({ success: true, message: 'Khôi phục dữ liệu hồ sơ thành công!', count: db.documents.length });
});

// 11. Reset to initial default data (Admin only)
app.post('/api/database/reset', checkAdminAuth, (req, res) => {
  db = {
    documents: INITIAL_DOCUMENTS,
    profile: INITIAL_TEACHER_PROFILE,
    lastUpdated: new Date().toISOString(),
  };
  saveDatabase(db);
  res.json({ success: true, message: 'Đã khôi phục dữ liệu mẫu ban đầu thành công.' });
});

// ----------------- VITE MIDDLEWARE SETUP -----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hồ Sơ Cá Nhân Giáo Viên Server running at http://localhost:${PORT}`);
  });
}

startServer();

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { 
  getFirestore, 
  Firestore, 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy,
  Unsubscribe,
  enableIndexedDbPersistence
} from 'firebase/firestore';
import firebaseConfigJson from '../../firebase-applet-config.json';
import { DocumentItem, TeacherProfile } from '../types';
import { INITIAL_DOCUMENTS, INITIAL_TEACHER_PROFILE } from '../data/initialData';

const firebaseConfig = {
  projectId: firebaseConfigJson.projectId,
  appId: firebaseConfigJson.appId,
  apiKey: firebaseConfigJson.apiKey,
  authDomain: firebaseConfigJson.authDomain,
  storageBucket: firebaseConfigJson.storageBucket,
  messagingSenderId: firebaseConfigJson.messagingSenderId,
};

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

export const db: Firestore = firebaseConfigJson.firestoreDatabaseId && firebaseConfigJson.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, firebaseConfigJson.firestoreDatabaseId)
  : getFirestore(app);

// Enable offline persistence if supported in browser environment
if (typeof window !== 'undefined') {
  try {
    enableIndexedDbPersistence(db).catch((err) => {
      if (err.code === 'failed-precondition') {
        console.warn('Firestore persistence failed: Multiple tabs open');
      } else if (err.code === 'unimplemented') {
        console.warn('Firestore persistence not supported in this browser');
      }
    });
  } catch (e) {
    // Ignore if already enabled or not supported
  }
}

const DOCUMENTS_COLLECTION = 'documents';
const SETTINGS_COLLECTION = 'settings';
const PROFILE_DOC_ID = 'teacherProfile';
const SYSTEM_STATE_DOC_ID = 'systemState';

// Utility to sanitize object for Firestore (removes all undefined values and guards against 1MB Firestore limit)
function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      if (key === 'fileUrl' && typeof value === 'string' && value.startsWith('data:') && value.length > 50000) {
        // Exclude raw base64 data URLs that would exceed Firestore limit
        result[key] = '';
      } else if (key === 'previewHtml' && typeof value === 'string' && value.length > 80000) {
        result[key] = value.slice(0, 80000) + '...';
      } else if (key === 'content' && typeof value === 'string' && value.length > 20000) {
        result[key] = value.slice(0, 20000);
      } else if (Array.isArray(value)) {
        result[key] = value
          .map(item => (typeof item === 'object' && item !== null ? sanitizeForFirestore(item) : item))
          .filter(item => item !== undefined);
      } else if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
        result[key] = sanitizeForFirestore(value);
      } else {
        result[key] = value;
      }
    }
  }
  return result;
}

export const firebaseService = {
  // Real-time synchronization for documents
  subscribeToDocuments(
    onSuccess: (docs: DocumentItem[]) => void, 
    onError?: (err: Error) => void
  ): Unsubscribe {
    const q = query(collection(db, DOCUMENTS_COLLECTION));
    
    return onSnapshot(
      q, 
      (snapshot) => {
        const docs: DocumentItem[] = [];
        const seenIds = new Set<string>();
        snapshot.forEach((snap) => {
          const data = snap.data() as DocumentItem;
          if (data && data.id && !seenIds.has(data.id)) {
            seenIds.add(data.id);
            docs.push(data);
          }
        });
        
        // Sort: pinned first, then by createdAt / updatedAt descending
        docs.sort((a, b) => {
          if (a.pinned && !b.pinned) return -1;
          if (!a.pinned && b.pinned) return 1;
          const timeA = new Date(a.createdAt || a.updatedAt || 0).getTime();
          const timeB = new Date(b.createdAt || b.updatedAt || 0).getTime();
          return timeB - timeA;
        });

        onSuccess(docs);
      },
      (error) => {
        console.error('Firestore document subscription error:', error);
        if (onError) onError(error);
      }
    );
  },

  // Real-time synchronization for profile
  subscribeToProfile(
    onSuccess: (profile: TeacherProfile) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    const profileRef = doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID);
    return onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          onSuccess(snap.data() as TeacherProfile);
        } else {
          onSuccess(INITIAL_TEACHER_PROFILE);
        }
      },
      (error) => {
        console.error('Firestore profile subscription error:', error);
        if (onError) onError(error);
      }
    );
  },

  // One-time fetch of documents
  async getDocuments(): Promise<DocumentItem[]> {
    try {
      const snap = await getDocs(collection(db, DOCUMENTS_COLLECTION));
      if (snap.empty) {
        return [];
      }
      const docs: DocumentItem[] = [];
      const seenIds = new Set<string>();
      snap.forEach((d) => {
        const data = d.data() as DocumentItem;
        if (data && data.id && !seenIds.has(data.id)) {
          seenIds.add(data.id);
          docs.push(data);
        }
      });
      docs.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        const timeA = new Date(a.createdAt || a.updatedAt || 0).getTime();
        const timeB = new Date(b.createdAt || b.updatedAt || 0).getTime();
        return timeB - timeA;
      });
      return docs;
    } catch (err) {
      console.error('Error fetching documents from Firestore:', err);
      throw err;
    }
  },

  // Save or update document
  async saveDocument(document: DocumentItem): Promise<void> {
    try {
      const cleanDoc = sanitizeForFirestore({
        ...document,
        updatedAt: new Date().toISOString()
      });

      const docRef = doc(db, DOCUMENTS_COLLECTION, document.id);
      await setDoc(docRef, cleanDoc, { merge: true });
      
      // Mark system as initialized
      const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
      await setDoc(stateRef, { isInitialized: true, lastUpdated: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.error('Error saving document to Firestore:', err);
      throw err;
    }
  },

  // Delete document permanently
  async deleteDocument(id: string): Promise<void> {
    try {
      const docRef = doc(db, DOCUMENTS_COLLECTION, id);
      await deleteDoc(docRef);

      // Keep initialized flag true so empty document state is respected and never auto-seeded
      const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
      await setDoc(stateRef, { isInitialized: true, lastUpdated: new Date().toISOString() }, { merge: true });
    } catch (err) {
      console.error('Error deleting document from Firestore:', err);
      throw err;
    }
  },

  // Get Teacher Profile
  async getProfile(): Promise<TeacherProfile | null> {
    try {
      const snap = await getDoc(doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID));
      if (snap.exists()) {
        return snap.data() as TeacherProfile;
      }
      return null;
    } catch (err) {
      console.error('Error fetching profile from Firestore:', err);
      return null;
    }
  },

  // Save Teacher Profile
  async saveProfile(profile: TeacherProfile): Promise<void> {
    try {
      const cleanProfile = sanitizeForFirestore(profile);
      const profileRef = doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID);
      await setDoc(profileRef, cleanProfile, { merge: true });
    } catch (err) {
      console.error('Error saving profile to Firestore:', err);
      throw err;
    }
  },

  // Initialize seed database only once on fresh deployment
  async seedInitialDataIfEmpty(): Promise<boolean> {
    try {
      const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
      const stateSnap = await getDoc(stateRef);
      if (stateSnap.exists() && stateSnap.data()?.isInitialized) {
        // Already initialized previously; do not restore deleted documents
        return false;
      }

      const snap = await getDocs(collection(db, DOCUMENTS_COLLECTION));
      if (snap.empty) {
        console.log('Fresh setup detected. Initializing default documents...');
        for (const item of INITIAL_DOCUMENTS) {
          await setDoc(doc(db, DOCUMENTS_COLLECTION, item.id), item);
        }
        await setDoc(doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID), INITIAL_TEACHER_PROFILE);
      }
      await setDoc(stateRef, { isInitialized: true, initializedAt: new Date().toISOString() });
      return true;
    } catch (err) {
      console.warn('Failed to seed initial data to Firestore:', err);
      return false;
    }
  },

  // Reset/restore sample data on Firebase (only when user explicitly clicks Restore)
  async restoreSampleData(): Promise<void> {
    const snap = await getDocs(collection(db, DOCUMENTS_COLLECTION));
    for (const d of snap.docs) {
      await deleteDoc(doc(db, DOCUMENTS_COLLECTION, d.id));
    }
    for (const item of INITIAL_DOCUMENTS) {
      await setDoc(doc(db, DOCUMENTS_COLLECTION, item.id), item);
    }
    await setDoc(doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID), INITIAL_TEACHER_PROFILE);
    const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
    await setDoc(stateRef, { isInitialized: true, restoredAt: new Date().toISOString() });
  }
};

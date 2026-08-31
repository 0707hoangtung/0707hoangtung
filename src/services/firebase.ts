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
        if (snapshot.empty) {
          onSuccess([]);
          return;
        }
        const docs: DocumentItem[] = [];
        snapshot.forEach((snap) => {
          docs.push(snap.data() as DocumentItem);
        });
        
        // Sort: pinned first, then by createdAt / updatedAt descending
        docs.sort((a, b) => {
          if (a.pinned && !b.pinned) return -1;
          if (!a.pinned && b.pinned) return 1;
          return new Date(b.createdAt || b.updatedAt || 0).getTime() - new Date(a.createdAt || a.updatedAt || 0).getTime();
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
      snap.forEach((d) => {
        docs.push(d.data() as DocumentItem);
      });
      docs.sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.createdAt || b.updatedAt || 0).getTime() - new Date(a.createdAt || a.updatedAt || 0).getTime();
      });
      return docs;
    } catch (err) {
      console.error('Error fetching documents from Firestore:', err);
      throw err;
    }
  },

  // Save or update document
  async saveDocument(document: DocumentItem): Promise<void> {
    const docRef = doc(db, DOCUMENTS_COLLECTION, document.id);
    await setDoc(docRef, {
      ...document,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    
    // Mark system as initialized
    const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
    await setDoc(stateRef, { isInitialized: true, lastUpdated: new Date().toISOString() }, { merge: true });
  },

  // Delete document permanently
  async deleteDocument(id: string): Promise<void> {
    const docRef = doc(db, DOCUMENTS_COLLECTION, id);
    await deleteDoc(docRef);

    // Keep initialized flag true so empty document state is respected and never auto-seeded
    const stateRef = doc(db, SETTINGS_COLLECTION, SYSTEM_STATE_DOC_ID);
    await setDoc(stateRef, { isInitialized: true, lastUpdated: new Date().toISOString() }, { merge: true });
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
    const profileRef = doc(db, SETTINGS_COLLECTION, PROFILE_DOC_ID);
    await setDoc(profileRef, profile, { merge: true });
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

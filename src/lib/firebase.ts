import {initializeApp} from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {ProfileDraft, UserProfile, WeightLog} from '../types';
import {
  DATE_PATTERN,
  ID_MAX_LENGTH,
  ID_PATTERN,
  LIMITS,
  NOTE_MAX_LENGTH,
  clampNumber,
} from './bmi';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

function assertValidId(id: string) {
  if (!id || id.length > ID_MAX_LENGTH || !ID_PATTERN.test(id)) {
    throw new Error('ID dokumen tidak valid.');
  }
}

function sanitizeDraft(draft: ProfileDraft): ProfileDraft {
  return {
    heightCm: clampNumber(
      Number(draft.heightCm),
      LIMITS.heightCm.min,
      LIMITS.heightCm.max,
    ),
    startWeightKg: clampNumber(
      Number(draft.startWeightKg),
      LIMITS.weightKg.min,
      LIMITS.weightKg.max,
    ),
    currentWeightKg: clampNumber(
      Number(draft.currentWeightKg),
      LIMITS.weightKg.min,
      LIMITS.weightKg.max,
    ),
    targetWeightKg: clampNumber(
      Number(draft.targetWeightKg),
      LIMITS.weightKg.min,
      LIMITS.weightKg.max,
    ),
    age: Math.round(
      clampNumber(Number(draft.age), LIMITS.age.min, LIMITS.age.max),
    ),
    gender: draft.gender === 'female' ? 'female' : 'male',
    weeklyPaceKg: clampNumber(
      Number(draft.weeklyPaceKg),
      LIMITS.weeklyPaceKg.min,
      LIMITS.weeklyPaceKg.max,
    ),
  };
}

export async function fetchUserProfile(
  uid: string,
): Promise<UserProfile | null> {
  assertValidId(uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  draft: ProfileDraft,
  existsAlready: boolean,
): Promise<void> {
  assertValidId(uid);
  const clean = sanitizeDraft(draft);
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  try {
    if (existsAlready) {
      await updateDoc(ref, {
        heightCm: clean.heightCm,
        startWeightKg: clean.startWeightKg,
        currentWeightKg: clean.currentWeightKg,
        targetWeightKg: clean.targetWeightKg,
        age: clean.age,
        gender: clean.gender,
        weeklyPaceKg: clean.weeklyPaceKg,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        heightCm: clean.heightCm,
        startWeightKg: clean.startWeightKg,
        currentWeightKg: clean.currentWeightKg,
        targetWeightKg: clean.targetWeightKg,
        age: clean.age,
        gender: clean.gender,
        weeklyPaceKg: clean.weeklyPaceKg,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsAlready ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function syncCurrentWeight(
  uid: string,
  currentWeightKg: number,
): Promise<void> {
  assertValidId(uid);
  const cleanWeight = clampNumber(
    Number(currentWeightKg),
    LIMITS.weightKg.min,
    LIMITS.weightKg.max,
  );
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      currentWeightKg: cleanWeight,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createWeightLog(
  uid: string,
  entry: {weightKg: number; date: string; note?: string},
): Promise<string> {
  assertValidId(uid);
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  assertValidId(logId);

  const cleanWeight = clampNumber(
    Number(entry.weightKg),
    LIMITS.weightKg.min,
    LIMITS.weightKg.max,
  );
  if (!DATE_PATTERN.test(entry.date)) {
    throw new Error('Format tanggal harus YYYY-MM-DD.');
  }
  const trimmedNote = (entry.note ?? '').trim().slice(0, NOTE_MAX_LENGTH);

  const payload: {
    ownerId: string;
    weightKg: number;
    date: string;
    note?: string;
    createdAt: ReturnType<typeof serverTimestamp>;
  } = {
    ownerId: uid,
    weightKg: cleanWeight,
    date: entry.date,
    createdAt: serverTimestamp(),
  };

  if (trimmedNote.length > 0) {
    payload.note = trimmedNote;
  }

  const path = `users/${uid}/weightLogs/${logId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'weightLogs', logId), payload);
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeWeightLog(
  uid: string,
  logId: string,
): Promise<void> {
  assertValidId(uid);
  assertValidId(logId);
  const path = `users/${uid}/weightLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'weightLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToWeightLogs(
  uid: string,
  onData: (logs: WeightLog[]) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  assertValidId(uid);
  const path = `users/${uid}/weightLogs`;
  const q = query(
    collection(db, 'users', uid, 'weightLogs'),
    where('ownerId', '==', uid),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: WeightLog[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WeightLog, 'id'>),
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    },
  );
}

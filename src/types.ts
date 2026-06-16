export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  photoURL: string; // Base64 profile image or pre-defined styled icon
  createdAt: string;
  bestScore?: number;
}

export interface TapSession {
  sessionId?: string;
  userId: string;
  userName: string;
  userPhoto: string;
  tapCount: number;
  tappedAt: any; // Firestore Timestamp or string date
}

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

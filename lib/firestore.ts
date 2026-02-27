import { firestore } from "@/firebase/admin";

type WhereInput = {
  field: string;
  op: FirebaseFirestore.WhereFilterOp;
  value: unknown;
};

export async function createDoc<T extends Record<string, unknown>>(collection: string, data: T) {
  const ref = firestore.collection(collection).doc();
  const now = new Date().toISOString();
  const payload = {
    _id: ref.id,
    ...data,
    createdAt: now,
    updatedAt: now
  };
  await ref.set(payload);
  return payload;
}

export async function updateDoc(collection: string, id: string, data: Record<string, unknown>) {
  const ref = firestore.collection(collection).doc(id);
  await ref.set({ ...data, updatedAt: new Date().toISOString() }, { merge: true });
  const snap = await ref.get();
  return snap.exists ? snap.data() : null;
}

export async function getDoc(collection: string, id: string) {
  const snap = await firestore.collection(collection).doc(id).get();
  return snap.exists ? snap.data() : null;
}

export async function listDocs<T = Record<string, unknown>>(params: {
  collection: string;
  wheres?: WhereInput[];
  orderByField?: string;
  orderDirection?: "asc" | "desc";
  limit?: number;
}) {
  const { collection, wheres = [], orderByField, orderDirection = "desc", limit } = params;

  let query: FirebaseFirestore.Query = firestore.collection(collection);

  for (const where of wheres) {
    query = query.where(where.field, where.op, where.value);
  }

  if (orderByField) {
    query = query.orderBy(orderByField, orderDirection);
  }

  if (limit) {
    query = query.limit(limit);
  }

  const snap = await query.get();
  return snap.docs.map((doc) => doc.data() as T);
}

export async function deleteDoc(collection: string, id: string) {
  await firestore.collection(collection).doc(id).delete();
}

export async function deleteDocsByWhere(collection: string, wheres: WhereInput[]) {
  let query: FirebaseFirestore.Query = firestore.collection(collection);

  for (const where of wheres) {
    query = query.where(where.field, where.op, where.value);
  }

  const snap = await query.get();
  const batch = firestore.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

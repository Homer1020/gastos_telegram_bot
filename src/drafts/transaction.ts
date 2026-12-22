export type Draft = {
  type: 'gasto' | 'ingreso';
  amount: number;
  description: string;
  createdAt: number;
};

const TTL_MS = 10 * 60 * 1000; // 10 minutos
const drafts = new Map<number, Draft>();

export function setDraft(userId: number, draft: Omit<Draft, 'createdAt'>) {
  drafts.set(userId, { ...draft, createdAt: Date.now() });
}

export function getDraft(userId: number): Draft | undefined {
  const draft = drafts.get(userId);
  if (!draft) return undefined;
  if (Date.now() - draft.createdAt > TTL_MS) {
    drafts.delete(userId);
    return undefined;
  }
  return draft;
}

export function clearDraft(userId: number) {
  drafts.delete(userId);
}
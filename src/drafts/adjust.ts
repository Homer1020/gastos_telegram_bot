export type AdjustDraft = {
    account: {
        name: string,
        currency: string,
        id: number
    }
    awaitingNewBalance: boolean
}

const adjustDraft = new Map<number, AdjustDraft|undefined>();


export function setAdjustDraft(userId: number, draft: AdjustDraft) {
  adjustDraft.set(userId, draft);
}

export function clearAdjustDraft(userId: number) {
  adjustDraft.delete(userId);
}

export function getAdjustDraft(userId: number): AdjustDraft | undefined {
  return adjustDraft.get(userId);
}
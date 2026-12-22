export type TransferDraft = {
  amountOut: number;
  amountIn: number;
  fromId?: number;
  toId?: number;
  awaitingNewAmount?: boolean;
}

const transferDrafts = new Map<number, TransferDraft|undefined>();

export function setTransferDraft(userId: number, draft: TransferDraft) {
  transferDrafts.set(userId, draft);
}

export function clearTransferDraft(userId: number) {
  transferDrafts.delete(userId);
}

export function getTransferDraft(userId: number): TransferDraft | undefined {
  return transferDrafts.get(userId);
}
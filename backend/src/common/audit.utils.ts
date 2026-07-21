export function withCreatedBy(userId: string | undefined) {
  return userId ? { createdById: userId } : {};
}

export function withUpdatedBy(userId: string | undefined) {
  return userId ? { updatedById: userId } : {};
}

export function withAudit(userId: string | undefined) {
  return {
    ...withCreatedBy(userId),
    ...withUpdatedBy(userId),
  };
}

/**
 * Placeholder outbound email transport for Phase 8. Replace with Gmail API / nodemailer
 * when OAuth tokens and provider wiring exist.
 */
export function createStubProviderMessageId(): string {
  return `stub_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

export async function sendOutboundEmailStub(payload: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ providerMessageId: string; providerThreadId?: string }> {
  void payload;
  return {
    providerMessageId: createStubProviderMessageId(),
    providerThreadId: undefined,
  };
}

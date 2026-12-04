export async function runIdempotentWebhook(eventKey, claimEvent, processEvent) {
  const claimed = await claimEvent(eventKey);
  if (!claimed) return { processed: false, duplicate: true };
  try {
    await processEvent();
    return { processed: true, duplicate: false };
  } catch (error) {
    await claimed.release();
    throw error;
  }
}

import { logger } from "./logger";

// Placeholder for email/SMS notifications
// These will be wired up once Resend and Twilio integrations are connected
export async function notifySubAssigned(params: {
  subEmail: string;
  subPhone?: string | null;
  subName: string;
  school: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
}): Promise<void> {
  logger.info({ subEmail: params.subEmail }, "Would send assignment notification");
  // TODO: Wire up Resend for email and Twilio for SMS
}

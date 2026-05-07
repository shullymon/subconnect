import { Resend } from "resend";
import { logger } from "./logger";

const CARRIER_GATEWAYS: Record<string, string> = {
  att: "txt.att.net",
  verizon: "vtext.com",
  tmobile: "tmomail.net",
  cricket: "sms.cricketwireless.net",
  sprint: "messaging.sprintpcs.com",
  boost: "sms.myboostmobile.com",
  metro: "mymetropcs.com",
  uscellular: "email.uscc.net",
};

function smsAddress(phone: string, carrier: string): string | null {
  const gateway = CARRIER_GATEWAYS[carrier.toLowerCase()];
  if (!gateway) return null;
  const digits = phone.replace(/\D/g, "").slice(-10);
  return `${digits}@${gateway}`;
}

export async function notifySubAssigned(params: {
  subEmail: string;
  subPhone?: string | null;
  subCarrier?: string | null;
  subName: string;
  school: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn("RESEND_API_KEY not set — skipping notification");
    return;
  }

  const resend = new Resend(apiKey);
  const from = process.env.RESEND_FROM_EMAIL ?? "notifications@subconnect.app";

  const subject = `You've been assigned: ${params.subject} at ${params.school}`;
  const text = [
    `Hi ${params.subName},`,
    "",
    `You have been assigned to a substitute teaching position:`,
    `  School:  ${params.school}`,
    `  Subject: ${params.subject}`,
    `  Date:    ${params.date}`,
    `  Time:    ${params.startTime} – ${params.endTime}`,
    "",
    "Please log in to SubConnect to view full details.",
  ].join("\n");

  const to: string[] = [params.subEmail];

  if (params.subPhone && params.subCarrier) {
    const sms = smsAddress(params.subPhone, params.subCarrier);
    if (sms) to.push(sms);
  }

  try {
    await resend.emails.send({ from, to, subject, text });
    logger.info({ to }, "Assignment notification sent");
  } catch (err) {
    logger.error({ err }, "Failed to send assignment notification");
  }
}

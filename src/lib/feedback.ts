import { call, read } from "./remote";
import { installGuideFor, isInstalled, type InstallGuide } from "./install";

/* Feedback: what people tell us from the app, and the list moderators read it in. */

/** The most that can be sent at once, as the database allows. */
export const LONGEST = 2000;

const DEVICES: Record<InstallGuide, string> = {
  "ios-safari": "iPhone or iPad, Safari",
  "ios-other": "iPhone or iPad, another browser",
  "android-chrome": "Android, Chrome",
  "android-samsung": "Android, Samsung Internet",
  "android-firefox": "Android, Firefox",
  "android-other": "Android, another browser",
  "in-app": "A browser inside another app",
  computer: "A computer",
};

/**
 * The kind of device, in a few words, such as "Android, Chrome, installed". Enough to
 * find what went wrong, and nothing that says who someone is.
 */
export const describeDevice = (userAgent: string, touchPoints: number, installed: boolean) =>
  DEVICES[installGuideFor(userAgent, touchPoints)] + (installed ? ", installed" : "");

export const thisDevice = () =>
  describeDevice(navigator.userAgent, navigator.maxTouchPoints, isInstalled());

export const sendFeedback = (message: string, replyTo: string) =>
  read<null>("send_feedback", {
    message,
    reply_to: replyTo,
    page: location.pathname,
    device: thisDevice(),
  });

export interface Feedback {
  id: string;
  message: string;
  reply_to: string;
  page: string;
  device: string;
  created_at: string;
  /** The name on the account it came from, or "". */
  name: string;
}

/** For moderators: the latest, newest first. */
export const readFeedback = () => call<Feedback[]>("feedback_list");

/** For moderators: deletes it. */
export const markFeedbackDone = (id: string) => call("feedback_done", { item: id });

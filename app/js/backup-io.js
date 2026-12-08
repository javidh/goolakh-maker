// Browser glue for backups: the share sheet (iOS: Mail, Files, AirDrop), else download + a mailto draft; reading a
// picked file. Logic (format, validation, merge) is in backup.js.

export const MAIL_SUBJECT = "Goolakh Maker backup";

/** mailto: link for the fallback (a mailto cannot carry an attachment, so the body says to attach the file). */
export function mailtoHref(filename, dateText = "") {
  const body = `Attach the file ${filename} from your Downloads.`;
  return `mailto:?subject=${encodeURIComponent((MAIL_SUBJECT + " " + dateText).trim())}&body=${encodeURIComponent(body)}`;
}

/**
 * Send a backup. Returns "shared", "cancelled" (user closed the sheet) or "downloaded" (fallback: the file is
 * downloaded and, unless opts.mail === false, a mail draft is opened).
 */
export async function sendBackup({ filename, text, mime }, opts = {}) {
  const nav = opts.navigator || navigator;
  const doc = opts.document || document;
  const file = typeof File !== "undefined" ? new File([text], filename, { type: mime }) : null;
  if (file && nav.share && nav.canShare && nav.canShare({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: MAIL_SUBJECT, text: opts.shareText || MAIL_SUBJECT });
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelled";
      // other errors (NotAllowedError when not from a tap, etc.): fall back to a download
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = doc.createElement("a");
  a.href = url; a.download = filename; a.style.display = "none";
  doc.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  if (opts.mail !== false) setTimeout(() => { (opts.location || location).href = mailtoHref(filename, opts.dateText); }, 500);
  return "downloaded";
}

export function readFileText(file) {
  if (file.text) return file.text();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(file); });
}

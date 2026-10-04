// Saves a Blob the app already fetched (e.g. via authFetchBlob) as a file —
// a real user-initiated in-app download of the user's own data, distinct
// from a script-driven download of someone else's content. The object URL
// is revoked right after the click; browsers keep the download alive off
// that.
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

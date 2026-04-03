import type { WatchlistEntry } from '../services/storage';

/**
 * Triggers a browser file download with the given JSON content.
 */
export function downloadJson(entries: WatchlistEntry[], filename?: string): void {
  const json = JSON.stringify(entries, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const date = new Date().toISOString().slice(0, 10);
  const name = filename ?? `chaingazer-watchlist-${date}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation to allow the browser to start the download
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Reads and parses a JSON file selected by the user.
 * Returns the parsed data (unknown -- must be validated separately).
 */
export function readJsonFile(file: File): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        resolve(data);
      } catch {
        reject(new Error('Failed to parse JSON file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

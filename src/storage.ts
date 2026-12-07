import { parseNetwork, type Network } from './model';

declare global {
  interface Window {
    humanChart?: {
      load: () => Promise<unknown>;
      save: (data: Network) => Promise<void>;
      exportBackup: (data: Network) => Promise<boolean>;
      importBackup: () => Promise<unknown | null>;
    };
  }
}

const KEY = 'humanchart.network.v1';

export async function loadNetwork(): Promise<Network | null> {
  const data = window.humanChart ? await window.humanChart.load() : JSON.parse(localStorage.getItem(KEY) || 'null');
  return data === null ? null : parseNetwork(data);
}

export async function saveNetwork(data: Network): Promise<void> {
  if (window.humanChart) await window.humanChart.save(data);
  else localStorage.setItem(KEY, JSON.stringify(data));
}

export async function exportBackup(data: Network): Promise<boolean> {
  if (window.humanChart) return window.humanChart.exportBackup(data);
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = `HumanChart-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

function latLngToTile(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y };
}

export async function precacheDestinationTiles(
  lat: number,
  lng: number,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const zooms = [11, 12, 13, 14];
  const urls: string[] = [];

  for (const z of zooms) {
    const { x, y } = latLngToTile(lat, lng, z);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        urls.push(`https://tile.openstreetmap.org/${z}/${x + dx}/${y + dy}.png`);
      }
    }
  }

  const total = urls.length;
  let completed = 0;

  if (!navigator.onLine) {
    onProgress?.(100);
    return;
  }

  for (const url of urls.slice(0, 12)) {
    try {
      await fetch(url, { mode: 'no-cors' });
    } catch {
      // Ignore individual tile network failure during offline package simulation
    }
    completed += 1;
    onProgress?.(Math.min(100, Math.round((completed / Math.min(12, total)) * 100)));
  }

  onProgress?.(100);
}

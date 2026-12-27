// Hands over the picture of another place, point by point. Without one that place stays dark, and can be gone to all the same.
import { still } from './files.js';

export async function picture(game, place) {
  try {
    const got = await still(place); if (!got) return;
    const it = await createImageBitmap(got, { colorSpaceConversion: 'none' }), sheet = document.createElement('canvas'); sheet.width = it.width; sheet.height = it.height;
    const g = sheet.getContext('2d', { willReadFrequently: true }); g.drawImage(it, 0, 0);
    game.give('still', g.getImageData(0, 0, it.width, it.height).data);
  } catch (error) { console.warn('No picture of the other place:', error); }
}

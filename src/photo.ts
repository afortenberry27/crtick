import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const MAX = 640;

/** Shrink a picked photo on web so it fits comfortably in local storage. */
function shrinkOnWeb(uri: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new (globalThis as unknown as { Image: new () => HTMLImageElement }).Image();
    img.onload = () => {
      const k = Math.min(1, MAX / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * k);
      canvas.height = Math.round(img.height * k);
      canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });
}

/**
 * Let you pick (or on a phone, take) a photo of your Banger. Returns a data URI that survives a restart,
 * or null if you cancelled or said no to access.
 */
export async function pickDishPhoto(source: 'library' | 'camera' = 'library'): Promise<string | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.5, base64: Platform.OS !== 'web' };
  if (source === 'camera' && Platform.OS !== 'web') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return null;
  }
  const res = source === 'camera' && Platform.OS !== 'web' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]) return null;
  const a = res.assets[0];
  if (Platform.OS === 'web') return shrinkOnWeb(a.uri);
  return a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
}

import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

async function compressImage(asset, { maxWidth = 800, compress = 0.55, prefix = 'missao' } = {}) {
  const actions = [];
  if (!asset.width || asset.width > maxWidth) {
    actions.push({ resize: { width: maxWidth } });
  }

  const manipulated = await ImageManipulator.manipulateAsync(asset.uri, actions, {
    compress,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });

  return {
    uri: manipulated.uri,
    base64: manipulated.base64 || null,
    width: manipulated.width,
    height: manipulated.height,
    name: `${prefix}_${Date.now()}.jpg`,
    type: 'image/jpeg',
  };
}

async function launchSource(source, aspect) {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Precisamos da permissão da câmera para tirar a foto.');
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect,
      quality: 0.75,
    });

    if (result.canceled || !result.assets?.length) {
      return null;
    }
    return result.assets[0];
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Precisamos de acesso à galeria para escolher uma foto.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.75,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }
  return result.assets[0];
}

export async function pickTaskPhoto(source = 'camera') {
  const asset = await launchSource(source, [4, 3]);
  if (!asset) return null;
  return compressImage(asset, { maxWidth: 800, compress: 0.55, prefix: 'missao' });
}

export async function pickProfilePhoto(source = 'gallery') {
  const asset = await launchSource(source, [1, 1]);
  if (!asset) return null;
  return compressImage(asset, { maxWidth: 420, compress: 0.65, prefix: 'avatar' });
}

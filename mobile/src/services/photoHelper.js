import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

/**
 * Redimensiona e comprime a foto em baixa resolucao (max 800px largura, JPEG 55%)
 * para economizar banda e espaco no servidor Hostinger (~60-120 KB).
 */
async function compressToLowRes(asset) {
  const actions = [];
  if (asset.width && asset.width > 800) {
    actions.push({ resize: { width: 800 } });
  } else if (!asset.width) {
    actions.push({ resize: { width: 800 } });
  }

  const manipulated = await ImageManipulator.manipulateAsync(asset.uri, actions, {
    compress: 0.55,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  return {
    uri: manipulated.uri,
    width: manipulated.width,
    height: manipulated.height,
    name: `missao_${Date.now()}.jpg`,
    type: 'image/jpeg',
  };
}

export async function pickTaskPhoto(source = 'camera') {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Precisamos da permissão da câmera para tirar a foto da missão.');
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });

    if (result.canceled || !result.assets?.length) {
      return null;
    }

    return compressToLowRes(result.assets[0]);
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Precisamos de acesso à galeria para escolher uma foto.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  return compressToLowRes(result.assets[0]);
}

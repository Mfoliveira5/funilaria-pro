import imageCompression from 'browser-image-compression';

export async function comprimirImagem(arquivo) {
  if (!arquivo.type.startsWith('image/')) {
    throw new Error('O arquivo selecionado não é uma imagem.');
  }

  const comprimida = await imageCompression(arquivo, {
    maxSizeMB: 0.8,
    maxWidthOrHeight: 1600,
    initialQuality: 0.82,
    fileType: 'image/jpeg',
    useWebWorker: true,
  });

  const nomeBase = arquivo.name.replace(/\.[^.]+$/, '') || 'foto';
  return new File([comprimida], `${nomeBase}.jpg`, { type: 'image/jpeg' });
}
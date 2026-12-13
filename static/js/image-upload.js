document.addEventListener('DOMContentLoaded', () => {
  const input = document.querySelector('input[type="file"][name="images"]');
  if (!input) return;
  let status = document.getElementById('image-upload-status');
  if (!status) {
    status = document.createElement('p');
    status.id = 'image-upload-status';
    status.setAttribute('aria-live', 'polite');
    input.insertAdjacentElement('afterend', status);
  }

  input.addEventListener('change', async () => {
    const chosen = Array.from(input.files || []);
    if (chosen.length > 5) {
      input.value = '';
      status.textContent = '게시물당 이미지는 최대 5장까지 선택할 수 있습니다.';
      return;
    }
    if (!('createImageBitmap' in window) || !('DataTransfer' in window)) return;
    status.textContent = '이미지 용량과 크기를 확인하는 중입니다.';
    try {
      const compressed = [];
      for (const file of chosen) compressed.push(await prepare(file));
      const transfer = new DataTransfer();
      compressed.forEach(file => transfer.items.add(file));
      input.files = transfer.files;
      status.textContent = compressed.some((file, index) => file.size < chosen[index].size)
        ? '이미지를 업로드에 맞게 줄였습니다. 서버에서도 크기와 파일 형식을 다시 검사합니다.'
        : '이미지 선택 완료. 서버에서 크기와 파일 형식을 다시 검사합니다.';
    } catch (error) {
      input.value = '';
      status.textContent = error instanceof Error ? error.message : '이미지를 처리하지 못했습니다.';
    }
  });

  async function prepare(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('JPEG, PNG, WebP 이미지만 올릴 수 있습니다.');
    }
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    try {
      const scale = Math.min(1, 4096 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d', { alpha: true });
      if (!context) throw new Error('이미지를 처리하지 못했습니다.');
      context.drawImage(bitmap, 0, 0, width, height);
      const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
      let blob;
      for (const quality of [0.86, 0.78, 0.68, 0.58, 0.48]) {
        blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('이미지를 압축하지 못했습니다.')), type, quality));
        if (blob.size <= 2.7 * 1024 * 1024) break;
      }
      if (!blob || blob.size > 3 * 1024 * 1024) throw new Error('압축 후에도 파일이 3 MiB보다 큽니다. 더 작은 이미지를 선택해 주세요.');
      const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
      return new File([blob], `${crypto.randomUUID()}.${extension}`, { type: blob.type, lastModified: Date.now() });
    } finally {
      bitmap.close();
    }
  }
});

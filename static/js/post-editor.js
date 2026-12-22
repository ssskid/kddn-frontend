(() => {
  const textarea = document.querySelector('#post-body');
  if (!textarea) return;
  if (!window.CKEDITOR?.ClassicEditor) {
    textarea.insertAdjacentHTML('beforebegin', '<p class="error-message" role="alert">편집기 파일을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>');
    return;
  }

  const MAX_LONG_EDGE = 2048;
  const FALLBACK_LONG_EDGE = 1600;
  const SOFT_BYTES = 500 * 1024;
  const MAX_BYTES = 3 * 1024 * 1024;
  const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const INLINE_MEDIA_RE = /^\/media\/i\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const EXTERNAL_IMAGE_NOTICE = '외부 사이트 이미지는 가져오지 않습니다. 파일로 저장한 뒤 붙여 넣어 주세요.';

  const form = textarea.closest('form');

  const showInlineNotice = (message) => {
    const noticeEl = document.querySelector('#inline-image-notice');
    if (noticeEl) {
      noticeEl.textContent = message;
      noticeEl.hidden = false;
    }
  };

  const normalizeMime = (type) => {
    const lower = (type || '').toLowerCase();
    return lower === 'image/jpg' ? 'image/jpeg' : lower;
  };

  const decodeImage = async (file) => {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
      } catch (_) {
        try {
          const bitmap = await createImageBitmap(file);
          return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
        } catch (_) {
          // Fall through to <img> decoding.
        }
      }
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('이미지를 읽을 수 없습니다.'));
        el.src = url;
      });
      return {
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        release: () => URL.revokeObjectURL(url)
      };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  };

  const canvasToBlob = (canvas, type, quality) => new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || null), type, quality);
  });

  const renderToCanvasBlob = async (source, srcWidth, srcHeight, maxEdge, mimeType, quality) => {
    const longEdge = Math.max(srcWidth, srcHeight);
    const scale = longEdge > maxEdge ? maxEdge / longEdge : 1;
    const width = Math.max(1, Math.round(srcWidth * scale));
    const height = Math.max(1, Math.round(srcHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { alpha: mimeType !== 'image/jpeg' });
    if (!ctx) throw new Error('이미지를 처리하지 못했습니다.');
    if (mimeType === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(source, 0, 0, width, height);
    return canvasToBlob(canvas, mimeType, quality);
  };

  const encodeWebpOrJpeg = async (source, srcWidth, srcHeight, maxEdge, quality) => {
    const webp = await renderToCanvasBlob(source, srcWidth, srcHeight, maxEdge, 'image/webp', quality);
    if (webp && webp.type === 'image/webp' && webp.size > 0) return webp;
    return renderToCanvasBlob(source, srcWidth, srcHeight, maxEdge, 'image/jpeg', quality);
  };

  const prepareImageForUpload = async (file) => {
    const mime = normalizeMime(file.type);
    if (!ACCEPTED_TYPES.has(mime)) {
      throw new Error('JPEG, PNG, WebP 또는 GIF 이미지만 본문에 넣을 수 있습니다.');
    }
    const decoded = await decodeImage(file);
    try {
      const { source, width, height } = decoded;
      if (!width || !height) throw new Error('이미지 크기를 확인할 수 없습니다.');
      const longEdge = Math.max(width, height);
      const isGif = mime === 'image/gif';
      // Small JPEG/PNG/WebP within 2048px and 500 KB (including transparent PNG) can upload directly; server still re-encodes.
      if (!isGif && longEdge <= MAX_LONG_EDGE && file.size <= SOFT_BYTES) {
        return { blob: file, name: file.name || 'image' };
      }

      let blob = await encodeWebpOrJpeg(source, width, height, MAX_LONG_EDGE, 0.85);
      if (blob && blob.size > MAX_BYTES) {
        blob = await encodeWebpOrJpeg(source, width, height, MAX_LONG_EDGE, 0.7);
      }
      if (blob && blob.size > MAX_BYTES) {
        blob = await encodeWebpOrJpeg(source, width, height, FALLBACK_LONG_EDGE, 0.7);
      }
      if (!blob || blob.size === 0 || blob.size > MAX_BYTES) {
        throw new Error('이미지 용량이 3 MiB를 넘어 올릴 수 없습니다. 크기를 줄여서 다시 시도해 주세요.');
      }
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      return { blob, name: `inline-image.${ext}` };
    } finally {
      decoded.release();
    }
  };

  class KddnInlineImageUploadAdapter {
    constructor(loader) {
      this.loader = loader;
      this.controller = null;
      this.aborted = false;
    }

    async upload() {
      const file = await this.loader.file;
      if (this.aborted) throw new Error('업로드가 취소되었습니다.');
      const prepared = await prepareImageForUpload(file);
      if (this.aborted) throw new Error('업로드가 취소되었습니다.');

      const csrfToken = form?.querySelector('input[name="_csrf"]')?.value || '';
      const data = new FormData();
      data.append('upload', prepared.blob, prepared.name);

      this.loader.uploadTotal = prepared.blob.size || 1;
      this.loader.uploaded = 0;

      const controller = new AbortController();
      this.controller = controller;
      let response;
      try {
        response = await fetch('/posts/inline-images', {
          method: 'POST',
          body: data,
          headers: csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {},
          credentials: 'same-origin',
          signal: controller.signal
        });
      } catch (err) {
        if (err && err.name === 'AbortError') throw new Error('업로드가 취소되었습니다.');
        throw new Error('네트워크 오류로 이미지를 올리지 못했습니다.');
      } finally {
        this.controller = null;
      }

      let payload = null;
      try { payload = await response.json(); } catch (_) { /* Non-JSON error body */ }
      if (!response.ok) {
        const message = payload?.error?.message
          || (response.status === 401 || response.status === 403
            ? '로그인이 만료되었거나 권한이 없습니다. 페이지를 새로고침해 주세요.'
            : '이미지를 올리지 못했습니다.');
        throw new Error(message);
      }
      if (!payload?.url) {
        throw new Error('서버에서 이미지 주소를 받지 못했습니다.');
      }
      this.loader.uploaded = this.loader.uploadTotal;
      return { default: payload.url };
    }

    abort() {
      this.aborted = true;
      if (this.controller) this.controller.abort();
    }
  }

  function KddnInlineUploadAdapterPlugin(editorInstance) {
    editorInstance.plugins.get('FileRepository').createUploadAdapter = (loader) =>
      new KddnInlineImageUploadAdapter(loader);
  }

  const normalizePastedImageSrc = (rawSrc) => {
    if (!rawSrc) return null;
    const src = rawSrc.trim();
    if (/^(?:data|blob):/i.test(src)) return src;
    if (INLINE_MEDIA_RE.test(src)) return src;
    try {
      const parsed = new URL(src, location.origin);
      if (parsed.origin === location.origin && INLINE_MEDIA_RE.test(parsed.pathname) && !parsed.search && !parsed.hash) {
        return parsed.pathname;
      }
    } catch (_) {
      return null;
    }
    return null;
  };

  if (window.CKEDITOR_TRANSLATIONS?.ko?.dictionary) {
    Object.assign(window.CKEDITOR_TRANSLATIONS.ko.dictionary, {
      'Insert media': '유튜브',
      'Media embed': '유튜브 영상 넣기',
      'Media URL': '유튜브 주소',
      'Paste the media URL in the input.': '유튜브 영상이나 쇼츠 주소를 넣어 주세요.',
      'Tip: Paste the URL into the content to embed faster.': '유튜브 영상이나 쇼츠 주소를 넣어 주세요.',
      'This media URL is not supported.': '유튜브 영상 주소만 넣을 수 있습니다.'
    });
  }

  let editor;
  window.CKEDITOR.ClassicEditor.create(textarea, {
    licenseKey: 'GPL',
    language: 'ko',
    plugins: [
      window.CKEDITOR.Essentials, window.CKEDITOR.Paragraph, window.CKEDITOR.Heading,
      window.CKEDITOR.Bold, window.CKEDITOR.Italic, window.CKEDITOR.Underline,
      window.CKEDITOR.Strikethrough, window.CKEDITOR.Subscript, window.CKEDITOR.Superscript,
      window.CKEDITOR.Link, window.CKEDITOR.List, window.CKEDITOR.BlockQuote,
      window.CKEDITOR.Code, window.CKEDITOR.Indent, window.CKEDITOR.Table,
      window.CKEDITOR.TableToolbar, window.CKEDITOR.Font,
      window.CKEDITOR.Image, window.CKEDITOR.ImageUpload, window.CKEDITOR.ImageToolbar,
      window.CKEDITOR.ImageTextAlternative,
      window.CKEDITOR.MediaEmbedEditing, window.CKEDITOR.MediaEmbedUI
    ],
    extraPlugins: [KddnInlineUploadAdapterPlugin],
    toolbar: {
      items: ['heading', 'fontFamily', '|', 'bold', 'italic', 'underline', 'strikethrough', 'subscript', 'superscript', '|',
        'link', 'bulletedList', 'numberedList', 'blockQuote', 'code', 'insertTable', 'uploadImage', 'mediaEmbed', 'undo', 'redo'],
      shouldNotGroupWhenFull: true
    },
    image: {
      toolbar: ['imageTextAlternative'],
      upload: { types: ['jpeg', 'png', 'webp', 'gif'] }
    },
    mediaEmbed: {
      previewsInData: false,
      providers: [
        {
          name: 'youtube-shorts',
          url: /^(?:(?:m|music)\.)?youtube\.com\/shorts\/[A-Za-z0-9_-]{11}(?:[/?#][^\s"'<>]*)?$/i,
          html: () => '<div class="video-embed video-embed-short"><span class="video-embed-play">유튜브 영상</span><small>세로 영상(쇼츠)</small></div>'
        },
        {
          name: 'youtube',
          url: [
            /^(?:(?:m|music)\.)?youtube\.com\/watch\?(?:[^\s#"'<>]*?&)??v=[A-Za-z0-9_-]{11}(?:[&#][^\s"'<>]*)?$/i,
            /^(?:(?:m|music)\.)?youtube\.com\/(?:live|embed)\/[A-Za-z0-9_-]{11}(?:[/?#][^\s"'<>]*)?$/i,
            /^youtu\.be\/[A-Za-z0-9_-]{11}(?:[/?#][^\s"'<>]*)?$/i
          ],
          html: () => '<div class="video-embed"><span class="video-embed-play">유튜브 영상</span><small>가로 영상</small></div>'
        }
      ]
    },
    table: { contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'] },
    fontFamily: { options: [
      'default',
      { title: '맑은 고딕', model: 'Malgun Gothic, sans-serif', view: { name: 'span', styles: { 'font-family': 'Malgun Gothic, sans-serif' } } },
      { title: '굴림', model: 'Gulim, sans-serif', view: { name: 'span', styles: { 'font-family': 'Gulim, sans-serif' } } },
      { title: '돋움', model: 'Dotum, sans-serif', view: { name: 'span', styles: { 'font-family': 'Dotum, sans-serif' } } },
      { title: '명조', model: 'Batang, serif', view: { name: 'span', styles: { 'font-family': 'Batang, serif' } } },
      { title: '궁서', model: 'Gungsuh, serif', view: { name: 'span', styles: { 'font-family': 'Gungsuh, serif' } } }
    ] },
    heading: { options: [
      { model: 'paragraph', title: '본문', class: 'ck-heading_paragraph' },
      { model: 'heading2', view: 'h2', title: '제목 2', class: 'ck-heading_heading2' },
      { model: 'heading3', view: 'h3', title: '제목 3', class: 'ck-heading_heading3' }
    ] },
    link: { addTargetToExternalLinks: false }
  }).then(instance => {
    editor = instance;
    if (!form) throw new Error('게시글 저장 폼을 찾을 수 없습니다.');
    // Show the button name next to its icon.
    instance.ui.view.toolbar.items.find((item) => item.label === '유튜브')?.set('withText', true);

    // Strip external (http/https/other-origin) images on paste before they enter the editor.
    if (instance.plugins.has('ClipboardPipeline')) {
      const clipboard = instance.plugins.get('ClipboardPipeline');
      clipboard.on('inputTransformation', (_evt, data) => {
        if (!data?.content) return;
        const toRemove = [];
        const toNormalize = [];
        const walk = (node) => {
          if (!node) return;
          if (node.is && node.is('element', 'img')) {
            const rawSrc = node.getAttribute('src');
            const allowedSrc = normalizePastedImageSrc(rawSrc);
            if (!allowedSrc) {
              toRemove.push(node);
            } else if (allowedSrc !== rawSrc) {
              toNormalize.push([node, allowedSrc]);
            }
            return;
          }
          if (typeof node.getChildren === 'function') {
            for (const child of Array.from(node.getChildren())) {
              walk(child);
            }
          }
        };
        walk(data.content);
        if (toRemove.length > 0 || toNormalize.length > 0) {
          const writer = new window.CKEDITOR.UpcastWriter(instance.editing.view.document);
          for (const [imgEl, normalizedSrc] of toNormalize) {
            writer.setAttribute('src', normalizedSrc, imgEl);
          }
          for (const imgEl of toRemove) {
            const parent = imgEl.parent;
            writer.remove(imgEl);
            if (parent && parent.is && parent.is('element', 'figure') && parent.childCount === 0) {
              writer.remove(parent);
            }
          }
          if (toRemove.length > 0) {
            showInlineNotice(EXTERNAL_IMAGE_NOTICE);
          }
        }
      }, { priority: 'high' });
    }

    const notice = document.querySelector('#draft-notice');
    const restore = document.querySelector('#restore-draft');
    const clear = document.querySelector('#clear-draft');
    const draftKey = `kddn-draft:${notice?.dataset.user || ''}:${location.pathname}:${location.search}`;
    const titleInput = form.querySelector('[name=title]');
    let existingDraft = null;
    try { existingDraft = JSON.parse(sessionStorage.getItem(draftKey) || 'null'); } catch (_) { /* Storage may be disabled. */ }
    if (existingDraft) { restore.hidden = false; clear.hidden = false; }
    const storeDraft = () => {
      try { sessionStorage.setItem(draftKey, JSON.stringify({title:titleInput.value, body:instance.getData()})); clear.hidden = false; }
      catch (_) { notice.firstElementChild.textContent = '이 브라우저에서 임시 보관을 사용할 수 없습니다. 내용을 따로 저장해 주세요.'; }
    };
    restore.addEventListener('click', () => { if (existingDraft) { titleInput.value=existingDraft.title || ''; instance.setData(existingDraft.body || ''); restore.hidden=true; } });
    clear.addEventListener('click', () => { try { sessionStorage.removeItem(draftKey); } catch (_) {} existingDraft=null; restore.hidden=true; clear.hidden=true; });
    titleInput.addEventListener('input', storeDraft);
    instance.model.document.on('change:data', storeDraft);
    setTimeout(() => { document.querySelector('#session-warning').hidden=false; }, 25 * 60 * 1000);
    const formulaTools = document.querySelector('#formula-tools');
    const toolbarItems = instance.ui.view.toolbar.element.querySelector('.ck-toolbar__items');
    if (toolbarItems && formulaTools) toolbarItems.append(formulaTools);
    textarea.removeAttribute('required');
    const saveButton = document.querySelector('#post-save-button');
    const saveError = document.querySelector('#post-save-error');
    const uploadStatus = document.querySelector('#inline-image-upload-status');
    const pendingActions = instance.plugins.has('PendingActions') ? instance.plugins.get('PendingActions') : null;
    const fileRepository = instance.plugins.has('FileRepository') ? instance.plugins.get('FileRepository') : null;
    let submitting = false;

    const isUploadPending = () => {
      if (pendingActions?.hasAny) return true;
      if (fileRepository) {
        for (const loader of fileRepository.loaders) {
          if (loader.status === 'idle' || loader.status === 'reading' || loader.status === 'uploading') {
            return true;
          }
        }
      }
      return false;
    };

    const syncUploadUi = () => {
      const uploading = isUploadPending();
      if (saveButton && !submitting) saveButton.disabled = uploading;
      if (uploadStatus) uploadStatus.hidden = !uploading;
    };

    if (pendingActions) pendingActions.on('change:hasAny', syncUploadUi);
    if (fileRepository) {
      fileRepository.on('change:uploaded', syncUploadUi);
      fileRepository.on('change:uploadTotal', syncUploadUi);
      fileRepository.loaders.on('change', syncUploadUi);
    }

    form.addEventListener('submit', event => {
      if (isUploadPending()) {
        event.preventDefault();
        syncUploadUi();
        return;
      }
      const data = instance.getData();
      textarea.value = data;
      const text = data.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;|&#xA0;/gi, ' ').replace(/&(?:amp|lt|gt|quot|#39);/gi, '').trim();
      const hasInlineImage = /<img\b[^>]*\bsrc="\/media\/i\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"/i.test(data);
      const hasYoutubeEmbed = /<oembed\b/i.test(data);
      if (!text && !hasInlineImage && !hasYoutubeEmbed) {
        event.preventDefault();
        if (saveError) saveError.hidden = false;
        instance.editing.view.focus();
        return;
      }
      if (saveError) saveError.hidden = true;
      submitting = true;
      if (saveButton) { saveButton.disabled = true; saveButton.textContent = '저장 중…'; }
    });
    const dialog = document.querySelector('#formula-dialog');
    const source = document.querySelector('#formula-source');
    const title = document.querySelector('#formula-title');
    const label = document.querySelector('#formula-label');
    const example = document.querySelector('#formula-example');
    let kind = 'math';
    let savedSelection;

    const openFormulaDialog = (nextKind) => {
      kind = nextKind;
      const chemical = kind === 'chem';
      title.textContent = chemical ? '화학식 입력' : '수식 입력';
      label.textContent = chemical ? '화학식 / 반응식 (mhchem)' : '수식 (LaTeX)';
      source.placeholder = chemical ? '예: H2 + O2 -> H2O' : '예: x^2 + y^2 = z^2';
      example.textContent = chemical
        ? '숫자는 아래첨자로, ->는 반응 화살표로 표시됩니다.'
        : 'LaTeX 문법으로 입력합니다. 본문에는 렌더링 가능한 수식이 삽입됩니다.';
      source.value = '';
      savedSelection = editor.model.createSelection(editor.model.document.selection);
      dialog.showModal();
      source.focus();
    };

    document.querySelector('#insert-math').addEventListener('click', () => openFormulaDialog('math'));
    document.querySelector('#insert-chem').addEventListener('click', () => openFormulaDialog('chem'));
    document.querySelector('#formula-cancel').addEventListener('click', () => dialog.close());
    document.querySelector('#formula-insert').addEventListener('click', () => {
      const value = source.value.trim();
      if (!value || value.length > 2000) { source.focus(); return; }
      const expression = kind === 'chem' ? `\\(\\ce{${value}}\\)` : `\\(${value}\\)`;
      editor.model.change(writer => {
        writer.setSelection(savedSelection);
        writer.insertText(expression, editor.model.document.selection.getFirstPosition());
      });
      dialog.close();
      editor.editing.view.focus();
    });
  }).catch(error => {
    console.error('CKEditor 초기화 실패', error);
    const saveError = document.querySelector('#post-save-error');
    if (saveError) { saveError.hidden = false; saveError.textContent = '편집기를 불러오지 못했습니다. 새로고침 후 다시 시도해 주세요.'; }
    const saveButton = document.querySelector('#post-save-button');
    if (saveButton) saveButton.disabled = true;
  });
})();

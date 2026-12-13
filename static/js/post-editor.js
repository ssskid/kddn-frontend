(() => {
  const textarea = document.querySelector('#post-body');
  if (!textarea) return;
  if (!window.CKEDITOR?.ClassicEditor) {
    textarea.insertAdjacentHTML('beforebegin', '<p class="error-message" role="alert">편집기 파일을 불러오지 못했습니다. 페이지를 새로고침해 주세요.</p>');
    return;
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
      window.CKEDITOR.TableToolbar, window.CKEDITOR.Font
    ],
    toolbar: {
      items: ['heading', 'fontFamily', '|', 'bold', 'italic', 'underline', 'strikethrough', 'subscript', 'superscript', '|',
        'link', 'bulletedList', 'numberedList', 'blockQuote', 'code', 'insertTable', 'undo', 'redo'],
      shouldNotGroupWhenFull: true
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
    const form = textarea.closest('form');
    if (!form) throw new Error('게시글 저장 폼을 찾을 수 없습니다.');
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
    form.addEventListener('submit', event => {
      const data = instance.getData();
      textarea.value = data;
      const text = data.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;|&#xA0;/gi, ' ').replace(/&(?:amp|lt|gt|quot|#39);/gi, '').trim();
      if (!text) {
        event.preventDefault();
        if (saveError) saveError.hidden = false;
        instance.editing.view.focus();
        return;
      }
      if (saveError) saveError.hidden = true;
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

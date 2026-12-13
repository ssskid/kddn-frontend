document.querySelectorAll('[data-icon-picker]').forEach((picker) => {
  const input = picker.querySelector('[data-icon-input]');
  const clear = picker.querySelector('[data-icon-clear]');
  const name = picker.querySelector('[data-icon-name]');
  if (!input || !clear || !name) return;
  const update = () => {
    const selected = input.files && input.files.length > 0;
    clear.hidden = !selected;
    const tooLarge = selected && input.files[0].size > 3 * 1024 * 1024;
    const message = tooLarge ? '이미지는 3 MiB 이하여야 합니다. 크기를 줄이거나 다른 파일을 선택해 주세요.' : '';
    input.setCustomValidity(message);
    name.textContent = selected ? `선택됨: ${input.files[0].name}${message ? ' — ' + message : ''}` : '';
  };
  input.addEventListener('change', update);
  clear.addEventListener('click', () => { input.value = ''; update(); input.focus(); });
  update();
});

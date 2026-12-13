const phoneInput = document.querySelector('input[name="Phone number"]');

phoneInput.addEventListener('input', () => {
  const caret = phoneInput.selectionStart;
  const valueBeforeCaret = phoneInput.value.slice(0, caret);
  const digitCountBeforeCaret = (valueBeforeCaret.match(/[0-9]/g) || []).length;
  const digits = phoneInput.value.replace(/\D/g, '').slice(0, 10);
  let formatted = '';

  if (digits.length > 0) {
    formatted = `(${digits.slice(0, 3)}`;
    if (digits.length > 3) formatted += `) ${digits.slice(3, 6)}`;
    if (digits.length > 6) formatted += `-${digits.slice(6)}`;
  }

  phoneInput.value = formatted;
  if (digitCountBeforeCaret >= digits.length) {
    phoneInput.setSelectionRange(formatted.length, formatted.length);
    return;
  }

  let position = 0;
  let digitsSeen = 0;
  while (position < formatted.length && digitsSeen < digitCountBeforeCaret) {
    if (/[0-9]/.test(formatted[position])) digitsSeen++;
    position++;
  }
  while (position < formatted.length && !/[0-9]/.test(formatted[position])) position++;
  phoneInput.setSelectionRange(position, position);
});

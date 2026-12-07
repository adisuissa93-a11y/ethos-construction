/**
 * Enquiry forms: accessible validation and honest states.
 *   idle → (invalid: inline errors, focus first problem) → submitting → success | error
 * Without a configured endpoint (data-endpoint empty) the form is in demo mode:
 * it validates, then states plainly that nothing has been sent.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[+()\d\s.-]{7,}$/;

function messageFor(input: HTMLInputElement | HTMLTextAreaElement): string {
  const value = input.value.trim();
  const name = input.dataset.label || 'This field';
  if (input.required && !value) return `${name} is required.`;
  if (value && input.type === 'email' && !EMAIL.test(value)) return 'Enter an email address in the format name@example.com.';
  if (value && input.type === 'tel' && (!PHONE.test(value) || value.replace(/\D/g, '').length < 7)) return 'Enter a telephone number, for example 020 8961 1342.';
  return '';
}

function setError(input: HTMLInputElement | HTMLTextAreaElement, msg: string) {
  const err = document.getElementById(`${input.id}-error`);
  if (err) err.textContent = msg;
  if (msg) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

for (const form of document.querySelectorAll<HTMLFormElement>('[data-enquiry-form]')) {
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const buttonLabel = button.textContent;
  const endpoint = form.dataset.endpoint || '';
  const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type="hidden"]):not([tabindex="-1"]), textarea'));
  form.noValidate = true;

  for (const input of fields) {
    // Validate on blur once the visitor has interacted, and clear errors as they type.
    input.addEventListener('blur', () => input.value && setError(input, messageFor(input)));
    input.addEventListener('input', () => input.getAttribute('aria-invalid') && setError(input, messageFor(input)));
  }

  const setStatus = (state: string, text: string) => {
    status.dataset.state = state;
    status.textContent = text;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let firstInvalid: HTMLElement | null = null;
    for (const input of fields) {
      const msg = messageFor(input);
      setError(input, msg);
      if (msg && !firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) {
      setStatus('error', 'Please check the highlighted fields.');
      firstInvalid.focus();
      return;
    }

    const honeypot = form.querySelector<HTMLInputElement>('input[name="website"]');
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    button.textContent = 'Sending…';
    setStatus('submitting', '');

    try {
      if (!endpoint) {
        await new Promise((r) => setTimeout(r, 450));
        setStatus('demo', form.dataset.demoMessage || 'Preview only: this form is not connected, so nothing has been sent.');
        return;
      }
      if (honeypot?.value) {
        setStatus('success', form.dataset.successMessage || 'Thank you. Your request has been sent.');
        form.reset();
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, form: form.dataset.formName, page: location.pathname }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('success', form.dataset.successMessage || 'Thank you. Your request has been sent.');
      form.reset();
    } catch {
      setStatus('error', form.dataset.errorMessage || 'Sorry, your request could not be sent. Please try again.');
    } finally {
      button.disabled = false;
      form.removeAttribute('aria-busy');
      button.textContent = buttonLabel;
    }
  });
}

export {};

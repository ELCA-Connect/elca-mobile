import { useState } from 'react';

import { useSession } from '@/hooks/use-session';
import type { AuthResult } from '@/services/auth';
import type { FieldErrors } from '@/utils/auth-validation';

export function useAuthForm<V extends Record<string, string>>(
  initial: V,
  validate: (values: V) => FieldErrors<keyof V & string>,
  request: (values: V) => Promise<AuthResult>,
) {
  type Key = keyof V & string;

  const { signIn } = useSession();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<Key>>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function change(key: Key, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    setFormError(undefined);
    // Only a field already showing an error is re-checked while the user types.
    setErrors((current) =>
      current[key] ? { ...current, [key]: validate({ ...values, [key]: value })[key] } : current,
    );
  }

  /** Sends a request without validating the form. Opens the auth gate on success. */
  async function send(pending: () => Promise<AuthResult>) {
    if (submitting) return;
    setSubmitting(true);
    setFormError(undefined);
    let result: AuthResult;
    try {
      result = await pending();
    } catch {
      setSubmitting(false);
      setFormError('Không kết nối được. Vui lòng thử lại.');
      return;
    }

    // The gate unmounts this screen, so there is no state left to reset on success.
    if (result.ok) return signIn();

    setSubmitting(false);
    if (result.field && result.field in initial) {
      setErrors({ [result.field]: result.message } as FieldErrors<Key>);
    } else {
      setFormError(result.message);
    }
  }

  /** Validates, then submits. Returns the first invalid field, or undefined when submitted. */
  function submit(): Key | undefined {
    const found = validate(values);
    setErrors(found);
    const invalid = (Object.keys(initial) as Key[]).find((key) => found[key]);
    if (!invalid) send(() => request(values));
    return invalid;
  }

  return { values, errors, formError, submitting, change, submit, send };
}

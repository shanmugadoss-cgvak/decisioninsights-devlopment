import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CircleAlert, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { isAppError } from '@/api';
import { DemoAccountsSlot } from '@/app/devTools';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/PasswordField';
import { TextField } from '@/components/ui/TextField';
import { signInSchema, type SignInValues } from '../schema';

type FieldMessageKey =
  'auth.errors.emailRequired' | 'auth.errors.emailInvalid' | 'auth.errors.passwordRequired';

/**
 * Sign-in form (prototype `form.login-card`, prototype-new.js 739–774; DI-FR-LG-01 … 04, 08).
 * Errors: 401 → "incorrect"; 423 / 429 → retry hint; network and others → a safe message.
 * Only safe messages are shown (FedRAMP SI-11). Fields start empty; in development builds
 * with mocked sign-in the Demo accounts panel can fill them.
 */
export function LoginForm({
  onSignIn,
}: {
  readonly onSignIn: (email: string, password: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    shouldFocusError: true,
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSignIn(values.email.trim(), values.password);
    } catch (error) {
      if (isAppError(error) && error.kind === 'unauthenticated')
        setFormError(t('auth.errors.incorrect'));
      else if (isAppError(error)) setFormError(t(error.messageKey));
      else setFormError(t('errors.unknown'));
    }
  });

  const fieldError = (key: string | undefined) => (key ? t(key as FieldMessageKey) : undefined);

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-describedby={formError ? 'sign-in-error' : undefined}
    >
      <TextField
        label={t('auth.email')}
        icon={Mail}
        size="lg"
        type="email"
        autoComplete="username"
        inputMode="email"
        spellCheck={false}
        required
        aria-required="true"
        error={fieldError(errors.email?.message)}
        {...register('email')}
      />
      <PasswordField
        label={t('auth.password')}
        size="lg"
        autoComplete="current-password"
        required
        aria-required="true"
        showLabel={t('auth.showPassword')}
        hideLabel={t('auth.hidePassword')}
        error={fieldError(errors.password?.message)}
        {...register('password')}
      />
      {formError && (
        <p
          id="sign-in-error"
          role="alert"
          className="-mt-1 mb-4 flex items-start gap-2 rounded-sm border border-red-line bg-red-bg px-3 py-2.5 text-[13px] leading-[1.45] font-semibold text-red-strong"
        >
          <CircleAlert aria-hidden="true" className="mt-px size-4 flex-none" />
          {formError}
        </p>
      )}
      <Button
        type="submit"
        loading={isSubmitting}
        disabled={isSubmitting}
        className="mt-1 min-h-[52px] w-full text-body"
      >
        {t('auth.submit')}
        <ArrowRight aria-hidden="true" />
      </Button>
      <p className="mt-4 flex items-center justify-center gap-[7px] text-xs leading-[1.5] font-medium text-muted">
        <ShieldCheck aria-hidden="true" className="size-[15px] text-accent-600" />
        {t('auth.securityNote')}
      </p>
      <DemoAccountsSlot
        onPick={(email, password) => {
          setFormError(null);
          clearErrors();
          setValue('email', email);
          setValue('password', password);
        }}
      />
    </form>
  );
}

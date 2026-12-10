import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import type {
  EventItem,
  RegistrationConfirmation,
  UsnRuleConfig,
} from '../types/fest';
import { validateRegistrationInput } from '../utils/validation';
import { ApiError, submitRegistration } from '../services/api';

interface RegistrationFormProps {
  event: EventItem;
  usnRule: UsnRuleConfig;
  existingConfirmation?: RegistrationConfirmation | null;
  onSuccess: (confirmation: RegistrationConfirmation) => void;
  onBack: () => void;
  onSwitchToRules?: () => void;
}

export function RegistrationForm({
  event,
  usnRule,
  existingConfirmation,
  onSuccess,
  onBack,
  onSwitchToRules,
}: RegistrationFormProps) {
  const [fullName, setFullName] = useState('');
  const [usn, setUsn] = useState('');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    usn?: string;
    email?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const paddedNumber = String(event.orderIndex).padStart(2, '0');

  if (existingConfirmation) {
    return (
      <div
        className="relative z-10 flex h-full flex-col justify-between gap-5"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-400/20 pb-4">
          <div>
            <p className="text-xs font-mono text-emerald-300">
              Event {paddedNumber} · Registration Confirmed
            </p>
            <h4 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
              {event.title}
            </h4>
          </div>
          <button
            type="button"
            onClick={onBack}
            aria-label={`Back to ${event.title}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/35 bg-transparent px-4 py-2 text-xs font-semibold text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/25 p-5 backdrop-blur-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <h5 className="font-display text-base font-bold text-white">
                Registration Confirmed
              </h5>
              <p className="mt-1 text-sm text-emerald-100/90">
                {existingConfirmation.message}
              </p>
              {existingConfirmation.emailNotice && (
                <p
                  className={`mt-2 text-xs ${
                    existingConfirmation.emailStatus === 'sent'
                      ? 'text-cyan-200'
                      : 'text-slate-300'
                  }`}
                >
                  {existingConfirmation.emailNotice}
                </p>
              )}
              <dl className="mt-4 grid grid-cols-1 gap-2 text-xs font-mono text-slate-200 sm:grid-cols-2">
                <div>
                  <dt className="inline text-slate-400">Participant: </dt>
                  <dd className="inline text-white">
                    {existingConfirmation.registration.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="inline text-slate-400">USN: </dt>
                  <dd className="inline text-cyan-300">
                    {existingConfirmation.registration.usn}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="inline text-slate-400">Event: </dt>
                  <dd className="inline text-white">
                    {existingConfirmation.registration.eventTitle}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-400/20 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-300">
            Policy: 1 USN = 1 Event across MUSTECH 2026
          </span>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-slate-400/35 bg-transparent px-4 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/60 hover:text-white transition cursor-pointer"
          >
            Return to Event
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateRegistrationInput(
      { fullName, usn, email },
      usnRule
    );

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const confirmation = await submitRegistration({
        eventId: event.id,
        fullName: validation.normalized.fullName,
        usn: validation.normalized.usn,
        email: validation.normalized.email,
      });
      onSuccess(confirmation);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
        }
        setSubmitError(err.message);
      } else {
        setSubmitError('Unable to complete registration. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="relative z-10 flex h-full flex-col justify-between gap-3"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/20 pb-2.5">
          <div>
            <p className="text-xs font-mono text-cyan-300">
              Event {paddedNumber} · Registration (1 USN = 1 Event)
            </p>
            <h4 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-white">
              {event.title}
            </h4>
          </div>

          <button
            type="button"
            onClick={onBack}
            aria-label={`Back to ${event.title}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/35 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-2.5 flex items-start gap-2 rounded-lg border border-rose-400/50 bg-rose-950/35 px-3 py-2 text-xs text-rose-100 backdrop-blur-sm"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`fullName-${event.id}`}
              className="block text-[11px] font-medium text-slate-100"
            >
              Full Name
            </label>
            <input
              id={`fullName-${event.id}`}
              name="fullName"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }
              }}
              placeholder="Full name"
              className="mt-1 w-full rounded-lg border border-slate-400/30 bg-slate-950/30 backdrop-blur-sm px-3 py-1.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
            {fieldErrors.fullName && (
              <p className="mt-0.5 text-[11px] text-rose-300">{fieldErrors.fullName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`usn-${event.id}`}
              className="block text-[11px] font-medium text-slate-100"
            >
              USN Number
            </label>
            <input
              id={`usn-${event.id}`}
              name="usn"
              type="text"
              required
              value={usn}
              onChange={(e) => {
                setUsn(e.target.value.toUpperCase());
                if (fieldErrors.usn) {
                  setFieldErrors((prev) => ({ ...prev, usn: undefined }));
                }
              }}
              placeholder="Enter USN"
              className="mt-1 w-full rounded-lg border border-slate-400/30 bg-slate-950/30 backdrop-blur-sm px-3 py-1.5 font-mono text-xs sm:text-sm uppercase text-white placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
              {usnRule.hint}
            </p>
            {fieldErrors.usn && (
              <p className="mt-0.5 text-[11px] text-rose-300">{fieldErrors.usn}</p>
            )}
          </div>

          <div>
            <label
              htmlFor={`email-${event.id}`}
              className="block text-[11px] font-medium text-slate-100"
            >
              Email Address
            </label>
            <input
              id={`email-${event.id}`}
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-slate-400/30 bg-slate-950/30 backdrop-blur-sm px-3 py-1.5 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
            />
            {fieldErrors.email && (
              <p className="mt-0.5 text-[11px] text-rose-300">{fieldErrors.email}</p>
            )}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-400/20 flex flex-wrap items-center justify-between gap-2.5">
        {onSwitchToRules ? (
          <button
            type="button"
            onClick={onSwitchToRules}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/30 bg-transparent px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Rules</span>
          </button>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-400/30 bg-transparent px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-300 hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            <span>{isSubmitting ? 'Submitting...' : 'Confirm Registration'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

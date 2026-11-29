import { useEffect, useState } from 'react';
import { LogOut, KeyRound, MailCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabase';
import PhoneInput from '@/components/PhoneInput';
import { isValidMobile, PHONE_ERROR, dobError, latestBirthDate, GENDER_OPTIONS } from '@/lib/validation';

export default function AccountPage({ onSignInClick }: { onSignInClick: () => void }) {
  const { user, role, loading, signOut, sendPasswordReset } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Load the saved phone number, date of birth and gender
  useEffect(() => {
    if (!user || role === 'business') return;
    supabase
      .from('user_profiles')
      .select('phone,date_of_birth,gender')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setPhone(data.phone ?? '');
          setDob(data.date_of_birth ?? '');
          setGender(data.gender ?? '');
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, role]);

  if (loading) {
    return <p className="text-center text-moss py-16 text-sm">Loading your account…</p>;
  }

  if (!user) {
    return (
      <div className="card p-8 text-center max-w-md mx-auto">
        <h2 className="text-xl font-bold text-forest-900 mb-2">Sign in to your account</h2>
        <p className="text-moss text-sm mb-5">
          Sign in or create an account to view and manage your profile.
        </p>
        <button onClick={onSignInClick} className="btn-primary lb-press">Sign in as Customer</button>
      </div>
    );
  }

  const fullName: string = user.user_metadata?.full_name ?? '';
  const email = user.email ?? '';
  const initial = (fullName || email).charAt(0).toUpperCase();

  const handleSaveProfile = async () => {
    setProfileError(null);
    setProfileMessage(null);
    if (role !== 'admin' && !isValidMobile(phone)) return setProfileError(PHONE_ERROR);
    const dError = dobError(dob);
    if (dError) return setProfileError(dError);
    setSavingProfile(true);
    const { error: rpcError } = await supabase.rpc('update_my_profile', {
      p_phone: phone || null,
      p_date_of_birth: dob || null,
      p_gender: gender || null,
    });
    setSavingProfile(false);
    if (rpcError) {
      setProfileError(rpcError.message || 'Could not save your details. Please try again.');
      return;
    }
    setProfileMessage('Your details have been saved.');
  };

  const handleReset = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await sendPasswordReset(email);
      setMessage(`We've sent a password reset link to ${email}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the reset email. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const roleLabel = role === 'business' ? 'Business Account' : role === 'admin' ? 'Admin' : 'Customer Account';

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl sm:text-3xl font-bold text-forest-900 mb-1">My Account</h1>
      <p className="text-moss text-sm mb-5">Manage your profile and sign-in details.</p>

      <div className="space-y-4">
        {/* Profile summary */}
        <div className="card flex items-center gap-4 p-4 sm:p-5">
          <div
            className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-lg font-bold text-white ring-4 ring-subtle ${
              role === 'business' ? 'bg-forest-900' : 'bg-orange-500'
            }`}
            aria-hidden="true"
          >
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-lg font-bold leading-tight text-forest-900">{fullName || 'Your account'}</h2>
            <p className="truncate text-sm text-moss">{email}</p>
          </div>
          <span
            className={`badge hidden flex-shrink-0 sm:inline-flex ${
              role === 'business' ? 'bg-forest-900 text-white' : 'bg-orange-50 text-orange-700 ring-1 ring-orange-200'
            }`}
          >
            {roleLabel}
          </span>
        </div>
        <span
          className={`badge -mt-2 sm:hidden ${
            role === 'business' ? 'bg-forest-900 text-white' : 'bg-orange-50 text-orange-700 ring-1 ring-orange-200'
          }`}
        >
          {roleLabel}
        </span>

        {role === 'business' && (
          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm text-forest-900">
            <p className="font-semibold text-orange-800 mb-1">Business Account</p>
            <p className="text-xs text-forest/75">
              This account is registered for business operations. You can manage your restaurant, surplus food listings, and pickup verifications in the Business Portal.
            </p>
          </div>
        )}

        {role !== 'business' && (
          <section className="card p-4 sm:p-6" aria-labelledby="account-details-heading">
            <h3 id="account-details-heading" className="font-sans font-bold text-forest-900">Personal details</h3>
            <p className="mt-0.5 mb-5 text-sm text-moss">
              Businesses use your mobile number to reach you about a pickup.
            </p>

            <div className="space-y-5">
              <div>
                <label htmlFor="account-phone" className="label-field">Mobile number</label>
                <PhoneInput id="account-phone" value={phone} onChange={setPhone} />
                <p className="mt-1.5 text-xs text-moss">10 digits, numbers only.</p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="account-dob" className="label-field">
                    Date of birth <span className="font-normal text-moss">(optional)</span>
                  </label>
                  <input
                    id="account-dob"
                    type="date"
                    value={dob}
                    max={latestBirthDate()}
                    onChange={(e) => setDob(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="account-gender" className="label-field">
                    Gender <span className="font-normal text-moss">(optional)</span>
                  </label>
                  <select
                    id="account-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Select</option>
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>{g.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {profileMessage && (
                <p role="status" className="flex animate-fade-in items-start gap-2 rounded-xl border border-green-300/60 bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">
                  <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" /> {profileMessage}
                </p>
              )}
              {profileError && (
                <p role="alert" className="flex items-start gap-2 rounded-xl border border-error-500/20 bg-error-100 px-3.5 py-2.5 text-sm text-error-700">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {profileError}
                </p>
              )}

              <button onClick={handleSaveProfile} disabled={savingProfile} className="btn-primary lb-press w-full sm:w-auto">
                {savingProfile ? 'Saving…' : 'Save details'}
              </button>
            </div>
          </section>
        )}

        {/* Sign-in and session actions */}
        <section className="card p-4 sm:p-6" aria-labelledby="account-security-heading">
          <h3 id="account-security-heading" className="font-sans font-bold text-forest-900">Account security</h3>
          <p className="mt-0.5 mb-4 text-sm text-moss">Reset your password or sign out of this device.</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <button onClick={handleReset} disabled={busy} className="btn-secondary lb-press w-full sm:w-auto">
              <KeyRound size={16} /> {busy ? 'Sending…' : 'Reset password'}
            </button>
            <button
              onClick={() => signOut()}
              className="btn-secondary lb-press w-full sm:w-auto hover:!text-error-700 hover:!border-error-500/40"
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>

          {message && (
            <p role="status" className="mt-4 flex animate-fade-in items-start gap-2 rounded-xl border border-green-300/60 bg-green-50 px-3.5 py-2.5 text-sm font-medium text-green-700">
              <MailCheck size={16} className="mt-0.5 shrink-0" /> {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-error-500/20 bg-error-100 px-3.5 py-2.5 text-sm text-error-700">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

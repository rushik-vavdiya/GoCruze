import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { resendVerification } from "../../api/auth.api.js";
import { useAuth } from "../../context/AuthContext.js";
import AuthPage, { Resend, useEnter } from "../../storefront/AuthPage.jsx";
import { CodeField, Field, OK, Submit, useForm } from "../../storefront/forms.jsx";
import { getErrorMessage } from "../../utils/errors.js";

export default function VerifyEmail() {
  const { verifyEmail } = useAuth();
  const { state } = useLocation();
  const enter = useEnter(), known = state?.email;
  const f = useForm({ email: known || "", otp: "" }, { email: OK.email, otp: (v) => (/^\d{6}$/.test(v) ? "" : "Enter all 6 digits") });
  const email = f.values.email.trim().toLowerCase();

  const submit = f.submit(async ({ otp }) => {
    enter.hold();
    try {
      const user = await verifyEmail(email, otp);
      toast.success("Email verified. You’re in.");
      enter.go(user);
    } catch (err) {
      enter.release();
      f.setValues((v) => ({ ...v, otp: "" }));
      f.setErrors({ otp: getErrorMessage(err) });
    }
  });
  const resend = async () => {
    const wrong = OK.email(email);
    if (wrong) { f.setErrors({ email: wrong }); return false; }
    await resendVerification(email);
  };

  return (
    <AuthPage title="Check your inbox" car="nexon" big="One last turn, then you’re in" progress={known ? f.values.otp.replace(/\s/g, "").length / 6 : f.done} leaving={enter.leaving}>
      <form className="stack" ref={f.form} onSubmit={submit} noValidate>
        {known ? <p>Enter the 6-digit code we sent to <b>{known}</b>.</p> : <><p>Enter your email and the 6-digit code we sent you.</p><Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...f.bind("email")} /></>}
        <CodeField value={f.values.otp} onChange={(v) => f.set("otp", v)} error={f.errors.otp} />
        <Submit busy={f.busy} failed={f.failed} wide>Verify email</Submit>
        <Resend send={resend} startWaiting={state?.codeSent} />
        <p>Wrong account? <Link to="/login" state={{ from: state?.from }}><b>Back to sign in</b></Link></p>
      </form>
    </AuthPage>
  );
}

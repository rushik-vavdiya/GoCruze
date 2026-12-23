import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { forgotPassword, resetPassword } from "../../api/auth.api.js";
import AuthPage, { Resend } from "../../storefront/AuthPage.jsx";
import { CodeField, Field, OK, PasswordField, Submit, useForm } from "../../storefront/forms.jsx";
import { getErrorCode, getErrorMessage } from "../../utils/errors.js";

// Step one: the email. Step two: the code and a new password.
export default function ForgotPassword() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [sentTo, setSentTo] = useState("");
  const ask = useForm({ email: state?.email || "" }, { email: OK.email });
  const change = useForm({ otp: "", password: "", again: "" }, {
    otp: (v) => (/^\d{6}$/.test(v) ? "" : "Enter all 6 digits"),
    password: OK.password,
    again: (v, all) => (v && v === all.password ? "" : "Passwords don’t match"),
  });
  const back = <Link to="/login" state={{ from: state?.from, email: sentTo || ask.values.email }}><b>Back to sign in</b></Link>;

  const send = ask.submit(async (v) => {
    const email = v.email.trim().toLowerCase();
    await forgotPassword(email);
    setSentTo(email);
  });
  const save = change.submit(async ({ otp, password }) => {
    try {
      await resetPassword({ email: sentTo, otp, password });
    } catch (err) {
      change.setValues((v) => ({ ...v, otp: "" }));
      if (!getErrorCode(err)?.startsWith("OTP")) throw err;
      return change.setErrors({ otp: getErrorMessage(err) });
    }
    toast.success("Password changed. Sign in with your new password.");
    navigate("/login", { state: { from: state?.from, email: sentTo } });
  });

  return (
    <AuthPage title={sentTo ? "Choose a new password" : "Reset your password"} car="bmw" big="Lost the key? We’ll cut a new one" progress={sentTo ? 0.4 + 0.6 * change.done : 0.4 * ask.done}>
      {!sentTo ? (
        <form className="stack" ref={ask.form} onSubmit={send} noValidate>
          <p>Enter the email you signed up with. We’ll send you a 6-digit code.</p>
          <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...ask.bind("email")} />
          <Submit busy={ask.busy} failed={ask.failed} wide>Send the code</Submit>
          <p>Remembered it? {back}</p>
        </form>
      ) : (
        <form className="stack" ref={change.form} onSubmit={save} noValidate>
          <p>If <b>{sentTo}</b> has an account, a 6-digit code is on its way. You’ll be signed out on your other devices.</p>
          <CodeField value={change.values.otp} onChange={(v) => change.set("otp", v)} error={change.errors.otp} />
          <PasswordField label="New password (8 or more, with a letter and a number)" autoComplete="new-password" meter {...change.bind("password")} />
          <PasswordField label="Confirm new password" autoComplete="new-password" {...change.bind("again")} />
          <Submit busy={change.busy} failed={change.failed} wide>Save new password</Submit>
          <Resend send={() => forgotPassword(sentTo)} startWaiting />
          <p>{back}</p>
        </form>
      )}
    </AuthPage>
  );
}

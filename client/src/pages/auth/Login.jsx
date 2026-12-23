import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import AuthPage, { useEnter } from "../../storefront/AuthPage.jsx";
import { Field, OK, PasswordField, Submit, useForm } from "../../storefront/forms.jsx";
import { getErrorCode, getErrorMessage, getFieldErrors } from "../../utils/errors.js";

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const enter = useEnter();
  const f = useForm({ email: state?.email || "", password: "" }, { email: OK.email, password: (v) => (v ? "" : "Enter your password") });

  const submit = f.submit(async ({ email, password }) => {
    enter.hold();
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}`);
      enter.go(user);
    } catch (err) {
      enter.release();
      if (getErrorCode(err) === "EMAIL_NOT_VERIFIED") {
        toast(getErrorMessage(err));
        return navigate("/verify-email", { state: { ...state, email: email.trim().toLowerCase(), codeSent: true } });
      }
      f.setErrors({ ...getFieldErrors(err), password: getErrorMessage(err) });
    }
  });

  return (
    <AuthPage title="Sign in" car="mini" big="Welcome back to the road" text="Your trips, saved cars and documents are waiting." progress={f.done} leaving={enter.leaving}>
      <form className="stack" ref={f.form} onSubmit={submit} noValidate>
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...f.bind("email")} />
        <PasswordField label="Password" autoComplete="current-password" {...f.bind("password")} />
        <Link to="/forgot-password" state={{ ...state, email: f.values.email }}><b>Forgot password?</b></Link>
        <Submit busy={f.busy} failed={f.failed} wide>Sign in</Submit>
        <p>New here? <Link to="/register" state={state}><b>Create an account</b></Link></p>
      </form>
    </AuthPage>
  );
}

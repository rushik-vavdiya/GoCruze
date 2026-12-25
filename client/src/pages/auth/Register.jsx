import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { registerUser } from "../../api/auth.api.js";
import AvatarPicker from "../../components/AvatarPicker.jsx";
import { ROLES, ROLE_INFO, SIGNUP_ROLES } from "../../config/roles.js";
import AuthPage from "../../storefront/AuthPage.jsx";
import { Field, OK, PasswordField, Submit, Tick, useForm } from "../../storefront/forms.jsx";
import PhoneField from "../../storefront/PhoneField.jsx";
import { Pick } from "../../storefront/ui.jsx";

export default function Register() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState(null);
  const f = useForm(
    { role: ROLES.USER, name: "", email: "", phone: "", password: "", again: "", agree: false },
    { name: OK.name, email: OK.email, phone: OK.phone, password: OK.password, again: (v, all) => (v && v === all.password ? "" : "Passwords don’t match"), agree: OK.yes("Please accept the terms to continue") }
  );

  const submit = f.submit(async (v) => {
    // multipart/form-data so the photo goes in the same request
    const body = new FormData();
    ["role", "name", "email", "phone", "password"].forEach((k) => body.append(k, v[k]));
    if (avatar) body.append("avatar", avatar);
    const result = await registerUser(body);
    navigate("/verify-email", { state: { ...state, email: result.email, codeSent: true } });
  });

  return (
    <AuthPage title="Create an account" car="thar" big="Your first drive is a minute away" text="Fill in your details and the car moves with you." progress={f.done}>
      <form className="stack" ref={f.form} onSubmit={submit} noValidate>
        {SIGNUP_ROLES.length > 1 && <Pick label="Account type" value={f.values.role} onChange={(r) => f.set("role", r)} options={SIGNUP_ROLES.map((r) => [r, `As a ${ROLE_INFO[r].label.toLowerCase()}`])} />}
        <Field label="Full name" autoComplete="name" {...f.bind("name")} />
        <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...f.bind("email")} />
        <PhoneField label="Mobile number" {...f.bind("phone")} />
        <PasswordField label="Password (8 or more, with a letter and a number)" autoComplete="new-password" meter {...f.bind("password")} />
        <PasswordField label="Confirm password" autoComplete="new-password" {...f.bind("again")} />
        <AvatarPicker file={avatar} onChange={setAvatar} />
        <Tick {...f.bind("agree")}>I agree to the Terms and Privacy Policy.</Tick>
        <Submit busy={f.busy} failed={f.failed} wide>Create account</Submit>
        <p>Already have an account? <Link to="/login" state={state}><b>Sign in</b></Link></p>
      </form>
    </AuthPage>
  );
}

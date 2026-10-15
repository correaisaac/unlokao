import { unmetPasswordRequirements } from '../../auth/passwordRules';

/**
 * Lista as regras que a senha ainda não cumpre; cada uma some da lista assim que a pessoa a
 * atende, e a lista inteira desaparece quando a senha já está forte.
 */
export default function PasswordChecklist({ password }: { password: string }) {
  const unmet = unmetPasswordRequirements(password);
  if (unmet.length === 0) return null;

  return (
    <ul className="password-checklist" aria-live="polite">
      {unmet.map((rule) => (
        <li key={rule.id}>{rule.label}</li>
      ))}
    </ul>
  );
}

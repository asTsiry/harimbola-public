"use client";

// Mobile: 032/033/034/037/038 + 7 digits — Fixed: 020 + 7 digits (e.g. 020 22 …)
export const MG_PHONE_REGEX = /^(?:3[2-8]|20)\d{7}$/;

export function operatorFor(local: string): string | null {
  if (!local) return null;
  if (local.startsWith("20")) return "Telma (fixe)";
  if (local.startsWith("32") || local.startsWith("37")) return "Orange";
  if (local.startsWith("33")) return "Airtel";
  if (local.startsWith("34") || local.startsWith("38")) return "Telma";
  if (local.startsWith("39")) return "Bip";
  return null;
}

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
};

export default function PhoneInput({ value, onChange, placeholder = "34 46 381 28", required, className = "" }: Props) {
  const local = (value || "").replace(/^\+?261/, "").replace(/^0/, "");
  const valid = !local || MG_PHONE_REGEX.test(local);
  const operator = valid ? operatorFor(local) : null;

  return (
    <div className={className}>
      <div
        className={`flex items-stretch rounded-xl overflow-hidden bg-white dark:bg-[#050302] border ${
          valid ? "border-[#e8a0a0]/30" : "border-red-400"
        } focus-within:border-[#c97b7b]`}
      >
        <span className="px-3 flex items-center bg-[#f0e0d4] dark:bg-[#1a120b] text-sm text-[#6b5a4a] dark:text-[#a89880] select-none">
          +261
        </span>
        <input
          value={local}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
            onChange(digits ? `+261${digits}` : "");
          }}
          placeholder={placeholder}
          required={required}
          inputMode="numeric"
          className="flex-1 min-w-0 px-3 py-2 text-sm bg-transparent text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none"
        />
        {operator && (
          <span className="px-3 flex items-center gap-1.5 text-[11px] font-medium text-[#8b5a2b] dark:text-[#d4a373] select-none whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#c97b7b]" />
            {operator}
          </span>
        )}
      </div>
      {!valid && <p className="text-xs text-red-500 mt-1">Numéro invalide (ex : +261 34 46 381 28 ou +261 20 22 …)</p>}
    </div>
  );
}

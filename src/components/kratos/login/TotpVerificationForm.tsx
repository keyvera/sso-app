/**
 * TOTP Verification Form Component
 * Displays a form for entering TOTP verification codes during login
 */

import { LoginFlow } from "@ory/kratos-client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export interface TotpVerificationFormProps {
  flow: LoginFlow;
  totpCode: string;
  onTotpCodeChange: (code: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export function TotpVerificationForm({
  totpCode,
  onTotpCodeChange,
  onSubmit,
  isSubmitting,
}: TotpVerificationFormProps) {
  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    onTotpCodeChange(value);
  };

  return (
    <div className="w-full max-w-lg justify-self-center flex flex-col gap-6">
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium mb-2 block">
            Enter verification code
          </label>
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={totpCode}
            onChange={handleCodeChange}
            placeholder="000000"
            className="text-center text-2xl tracking-widest"
            disabled={isSubmitting}
          />
        </div>
        <Button
          onClick={onSubmit}
          disabled={totpCode.length !== 6 || isSubmitting}
          className="w-full"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify"
          )}
        </Button>
      </div>
    </div>
  );
}

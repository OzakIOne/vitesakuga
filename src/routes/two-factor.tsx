import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import { LuShieldCheck } from "react-icons/lu";
import { Button } from "src/components/ui/button";
import { Checkbox, Field, Input } from "src/components/ui/field";
import { Box } from "src/components/ui/layout";
import { Heading, Text } from "src/components/ui/typography";
import {
  clearTwoFactorRedirectUrl,
  getTwoFactorRedirectUrl,
  useRefreshSignedInUser,
  useVerifyBackupCode,
  useVerifyTotp,
} from "src/lib/auth/two-factor.hooks";
import { css } from "src/styles/css";
import { seo } from "src/utils/seo";

const twoFactorPageClass = css.class({
  display: "flex",
  minHeight: "calc(100dvh - 8rem)",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  paddingInline: 4,
  paddingBlock: 8,
  sm: {
    paddingInline: 8,
  },
});

const twoFactorCardClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  width: "100%",
  maxWidth: "md",
  borderRadius: "2xl",
  paddingInline: 8,
  paddingBlock: 12,
  sm: {
    paddingInline: 12,
    paddingBlock: 14,
  },
});

const headerBlockClass = css.class({
  textAlign: "center",
});

const shieldIconClass = css.class({
  marginInline: "auto",
  marginBottom: 4,
  color: "$accent-600",
});

const verifyFormClass = css.class({
  display: "flex",
  flexDirection: "column",
  gap: 5,
});

const checkboxSelfStartClass = css.class({
  alignSelf: "flex-start",
});

const fullWidthClass = css.class({
  width: "100%",
});

const switchModeButtonClass = css.class({
  width: "100%",
  textAlign: "center",
  fontSize: "sm",
  color: "$accent-600",
  _dark: {
    color: "$accent-400",
  },
  _hover: {
    textDecoration: "underline",
  },
});

const errorTextClass = css.class({
  textAlign: "center",
  fontSize: "sm",
  color: "$danger-600",
  _dark: {
    color: "$danger-400",
  },
});

const backLinkClass = css.class({
  _hover: {
    textDecoration: "underline",
  },
});

export const Route = createFileRoute("/two-factor")({
  beforeLoad: ({ context }) => {
    if (context.user) {
      throw redirect({ to: "/" });
    }
  },
  component: TwoFactorVerifyPage,
  head: () => ({
    meta: seo({
      description:
        "Complete two-factor verification for your ViteSakuga account.",
      noIndex: true,
      title: "Two-factor verification · ViteSakuga",
    }),
  }),
});

function TwoFactorVerifyPage() {
  const refreshSignedInUser = useRefreshSignedInUser();
  const navigate = useNavigate();
  const verifyTotp = useVerifyTotp();
  const verifyBackupCode = useVerifyBackupCode();

  const [mode, setMode] = useState<"totp" | "backup-code">("totp");
  const [code, setCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState("");

  const isPending =
    mode === "totp" ? verifyTotp.isPending : verifyBackupCode.isPending;

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!code) {
      return;
    }
    setError("");
    try {
      if (mode === "totp") {
        await verifyTotp.mutateAsync({ code, trustDevice });
      } else {
        await verifyBackupCode.mutateAsync({ code, trustDevice });
      }
      const redirectUrl = getTwoFactorRedirectUrl();
      clearTwoFactorRedirectUrl();
      await refreshSignedInUser();
      await navigate({ to: redirectUrl });
    } catch (mutationError) {
      setError(
        mutationError instanceof Error
          ? mutationError.message
          : "Verification failed",
      );
    }
  };

  return (
    <Box className={twoFactorPageClass}>
      <div className={twoFactorCardClass}>
        <div className={headerBlockClass}>
          <LuShieldCheck
            aria-hidden="true"
            className={shieldIconClass}
            size={36}
          />
          <Heading as="h1" size="lg">
            Two-factor verification
          </Heading>
          <Text color="gray.500" fontSize="sm" mt={2}>
            {mode === "totp"
              ? "Enter the 6-digit code from your authenticator app to finish signing in."
              : "Enter one of your backup codes to finish signing in."}
          </Text>
        </div>

        <form className={verifyFormClass} onSubmit={handleSubmit}>
          <Field.Root id="verification-code" required>
            <Field.Label>
              {mode === "totp" ? "Authenticator code" : "Backup code"}
            </Field.Label>
            <Input
              autoComplete={mode === "totp" ? "one-time-code" : "off"}
              autoFocus
              inputMode={mode === "totp" ? "numeric" : "text"}
              maxLength={mode === "totp" ? 6 : undefined}
              name="code"
              onChange={(e) =>
                setCode(
                  mode === "totp"
                    ? e.target.value.replace(/\D/g, "")
                    : e.target.value,
                )
              }
              pattern={mode === "totp" ? "[0-9]*" : undefined}
              placeholder={mode === "totp" ? "000000" : "Enter backup code"}
              spellCheck={false}
              value={code}
            />
          </Field.Root>

          <Checkbox.Root
            checked={trustDevice}
            className={checkboxSelfStartClass}
            onCheckedChange={(details) =>
              setTrustDevice(details.checked === true)
            }
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>Trust this device for 30 days</Checkbox.Label>
          </Checkbox.Root>

          <Button
            className={fullWidthClass}
            colorPalette="blue"
            disabled={!code || isPending}
            type="submit"
          >
            {isPending ? "Verifying..." : "Verify"}
          </Button>

          <button
            className={switchModeButtonClass}
            onClick={() => {
              setMode(mode === "totp" ? "backup-code" : "totp");
              setCode("");
              setError("");
            }}
            type="button"
          >
            {mode === "totp"
              ? "Use a backup code instead"
              : "Use my authenticator app instead"}
          </button>

          {error && (
            <p className={errorTextClass} role="alert">
              {error}
            </p>
          )}
        </form>

        <Text color="gray.400" fontSize="sm" textAlign="center">
          <Link className={backLinkClass} to="/login">
            Back to login
          </Link>
        </Text>
      </div>
    </Box>
  );
}

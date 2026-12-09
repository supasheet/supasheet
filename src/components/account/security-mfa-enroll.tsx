import { useState } from "react"

import { useForm } from "@tanstack/react-form"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { ScanQrCodeIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "#/components/ui/button"
import { Input } from "#/components/ui/input"
import { Label } from "#/components/ui/label"
import { Separator } from "#/components/ui/separator"
import {
  enrollTotpMutationOptions,
  verifyTotpMutationOptions,
} from "#/lib/supabase/data/security"

type EnrollState =
  | { step: "idle" }
  | { step: "setup"; factorId: string; qrCode: string; secret: string }
  | { step: "verify"; factorId: string; qrCode: string; secret: string }

export function useMfaEnroll() {
  const queryClient = useQueryClient()
  const [enrollState, setEnrollState] = useState<EnrollState>({ step: "idle" })

  const verifyForm = useForm({
    defaultValues: { code: "" },
    onSubmit: ({ value }) => {
      if (enrollState.step === "setup" || enrollState.step === "verify") {
        verifyTotp({
          factorId: enrollState.factorId,
          code: value.code.replace(/\s/g, ""),
        })
      }
    },
  })

  const { mutate: enrollTotp, isPending: isEnrolling } = useMutation({
    ...enrollTotpMutationOptions,
    onSuccess: (data) => {
      setEnrollState({
        step: "setup",
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      })
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to start enrollment"
      )
    },
  })

  const { mutate: verifyTotp, isPending: isVerifying } = useMutation({
    ...verifyTotpMutationOptions,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["auth", "mfa-factors"] })
      setEnrollState({ step: "idle" })
      verifyForm.reset()
      toast.success("Two-factor authentication enabled")
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Invalid code")
    },
  })

  function cancelEnroll() {
    setEnrollState({ step: "idle" })
    verifyForm.reset()
  }

  return {
    enrollState,
    setEnrollState,
    isEnrolling,
    enrollTotp,
    verifyForm,
    isVerifying,
    cancelEnroll,
  }
}

type SecurityMfaEnrollPanelProps = Pick<
  ReturnType<typeof useMfaEnroll>,
  | "enrollState"
  | "setEnrollState"
  | "verifyForm"
  | "isVerifying"
  | "cancelEnroll"
>

export function SecurityMfaEnrollPanel({
  enrollState,
  setEnrollState,
  verifyForm,
  isVerifying,
  cancelEnroll,
}: SecurityMfaEnrollPanelProps) {
  if (enrollState.step === "idle") return null

  return (
    <>
      <Separator />
      <div className="space-y-4 px-6 py-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Set up authenticator app</p>
          <Button
            size="icon"
            variant="ghost"
            className="size-7"
            onClick={cancelEnroll}
          >
            <XIcon className="size-4" />
          </Button>
        </div>

        {enrollState.step === "setup" && (
          <>
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-lg border p-2">
                <img
                  src={enrollState.qrCode}
                  alt="Scan this QR code with your authenticator app"
                  className="size-40"
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Scan the QR code with your authenticator app, or enter the key
                manually.
              </p>
              <div className="w-full rounded-md bg-muted px-3 py-2 text-center font-mono text-xs tracking-widest select-all">
                {enrollState.secret}
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() =>
                setEnrollState({
                  step: "verify",
                  factorId: enrollState.factorId,
                  qrCode: enrollState.qrCode,
                  secret: enrollState.secret,
                })
              }
            >
              <ScanQrCodeIcon className="size-3.5" />
              I've scanned the QR code
            </Button>
          </>
        )}

        {enrollState.step === "verify" && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void verifyForm.handleSubmit()
            }}
            className="space-y-3"
          >
            <verifyForm.Field
              name="code"
              validators={{
                onChange: ({ value }) =>
                  !value
                    ? "Code is required"
                    : value.length < 6
                      ? "Enter all 6 digits"
                      : undefined,
              }}
            >
              {(field) => (
                <div className="space-y-1.5">
                  <Label htmlFor={field.name}>
                    Enter the 6-digit code from your app
                  </Label>
                  <Input
                    id={field.name}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) =>
                      field.handleChange(e.target.value.replace(/\D/g, ""))
                    }
                    className="font-mono tracking-widest"
                  />
                </div>
              )}
            </verifyForm.Field>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setEnrollState({
                    step: "setup",
                    factorId: enrollState.factorId,
                    qrCode: enrollState.qrCode,
                    secret: enrollState.secret,
                  })
                }
              >
                Back
              </Button>
              <verifyForm.Subscribe selector={(s) => s.values.code}>
                {(code) => (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={code.length < 6 || isVerifying}
                    className="flex-1"
                  >
                    {isVerifying ? "Verifying…" : "Verify & enable"}
                  </Button>
                )}
              </verifyForm.Subscribe>
            </div>
          </form>
        )}
      </div>
    </>
  )
}

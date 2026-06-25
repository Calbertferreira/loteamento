"use client"

import type React from "react"
import { Input } from "@/components/ui/input"

type MaskKind = "phone" | "cpf" | "cnpj" | "cpfCnpj"

function onlyDigits(value: string) {
  return value.replace(/\D/g, "")
}

function applyMask(value: string, mask: MaskKind): string {
  const digits = onlyDigits(value)

  if (mask === "cpf") {
    return digits
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
  }

  if (mask === "cnpj") {
    return digits
      .slice(0, 14)
      .replace(/(\d{2})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1/$2")
      .replace(/(\d{4})(\d{1,2})$/, "$1-$2")
  }

  if (mask === "cpfCnpj") {
    return digits.length > 11 ? applyMask(digits, "cnpj") : applyMask(digits, "cpf")
  }

  const limited = digits.slice(0, 11)
  if (limited.length <= 10) {
    return limited
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d{1,4})$/, "$1-$2")
  }

  return limited
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2")
}

export function MaskedInput({
  mask,
  defaultValue,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "defaultValue"> & {
  mask: MaskKind
  defaultValue?: string | number | readonly string[] | null
}) {
  return (
    <Input
      {...props}
      defaultValue={
        typeof defaultValue === "string" ? applyMask(defaultValue, mask) : defaultValue ?? ""
      }
      onChange={(event) => {
        event.currentTarget.value = applyMask(event.currentTarget.value, mask)
        onChange?.(event)
      }}
    />
  )
}

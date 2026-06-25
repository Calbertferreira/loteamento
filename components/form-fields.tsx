import type { ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MaskedInput } from "@/components/masked-input"
import { cn } from "@/lib/utils"

export function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required,
  className,
  placeholder,
  mask,
}: {
  label: string
  name: string
  defaultValue?: string | number | null
  type?: string
  required?: boolean
  className?: string
  placeholder?: string
  mask?: "phone" | "cpf" | "cnpj" | "cpfCnpj"
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={name}>{label}{required ? " *" : ""}</Label>
      {mask ? (
        <MaskedInput
          id={name}
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue ?? ""}
          placeholder={placeholder}
          mask={mask}
        />
      ) : (
        <Input
          id={name}
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue ?? ""}
          placeholder={placeholder}
        />
      )}
    </div>
  )
}

export function TextAreaField({
  label,
  name,
  defaultValue,
  className,
}: {
  label: string
  name: string
  defaultValue?: string | null
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={name}>{label}</Label>
      <Textarea id={name} name={name} defaultValue={defaultValue ?? ""} />
    </div>
  )
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
  required,
  className,
}: {
  label: string
  name: string
  defaultValue?: string | number | null
  options: Array<{ value: string | number; label: ReactNode }>
  required?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={name}>{label}{required ? " *" : ""}</Label>
      <select
        id={name}
        name={name}
        required={required}
        defaultValue={defaultValue ?? ""}
        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {options.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function SubmitButton({ children = "Salvar" }: { children?: ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
    >
      {children}
    </button>
  )
}

export function SecondaryButton({ children }: { children: ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted"
    >
      {children}
    </button>
  )
}

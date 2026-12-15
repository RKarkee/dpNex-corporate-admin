"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";

import { isApiError } from "@/shared/api/errors";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";

import { useReportPayment } from "../../_hooks/use-payment-submissions";
import { formatInvoiceAmount } from "../../_lib/format-invoice";
import type { PaymentChannel, ReportPaymentInput } from "../../services/payment-submission.service";

const CHANNELS: { value: PaymentChannel; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "QR", label: "QR" },
  { value: "CHEQUE", label: "Cheque" },
];
const PROOF_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const PROOF_MAX_BYTES = 5 * 1024 * 1024;

type Field = "amount" | "payment_channel" | "bank_name" | "transaction_id" | "instrument_number" | "payment_date" | "remarks" | "proof";

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function newKey(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * "I have paid this" (QA FE-152). Tells DPNEX about a payment made outside
 * the portal; staff confirm or reject it. One idempotency key per opening, so
 * a double submit or a retry returns the first report instead of a second one.
 */
export function ReportPaymentDialog({
  open,
  onOpenChange,
  invoiceId,
  invoiceNo,
  currency,
  outstanding,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoiceId: number | string;
  invoiceNo: string;
  currency: string;
  /** What the bill still owes, as the API sends it. */
  outstanding: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report a payment</DialogTitle>
          <DialogDescription>
            For bill {invoiceNo}. DPNEX checks it against the bank and confirms it; the bill is
            not marked paid until then.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open: every opening starts blank with a new key. */}
        {open ? (
          <ReportPaymentForm
            invoiceId={invoiceId}
            currency={currency}
            outstanding={outstanding}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ReportPaymentForm({
  invoiceId,
  currency,
  outstanding,
  onDone,
}: {
  invoiceId: number | string;
  currency: string;
  outstanding: string;
  onDone: () => void;
}) {
  const report = useReportPayment(invoiceId);
  const [key] = React.useState(newKey);
  const [form, setForm] = React.useState<Omit<ReportPaymentInput, "idempotency_key">>({
    amount: String(Number(outstanding) > 0 ? Number(outstanding).toFixed(2) : ""),
    payment_channel: "BANK_TRANSFER",
    bank_name: "",
    transaction_id: "",
    instrument_number: "",
    payment_date: today(),
    remarks: "",
    proof: null,
  });
  const [errors, setErrors] = React.useState<Partial<Record<Field, string>>>({});
  const [topError, setTopError] = React.useState<string | null>(null);
  const formRef = React.useRef<HTMLFormElement>(null);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const cheque = form.payment_channel === "CHEQUE";

  function validate(): Partial<Record<Field, string>> {
    const e: Partial<Record<Field, string>> = {};
    const amount = Number(form.amount);
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) e.amount = "Enter the amount you paid.";
    else if (Number(outstanding) > 0 && amount > Number(outstanding))
      e.amount = `At most ${formatInvoiceAmount(outstanding, currency)} is owed on this bill.`;
    if (!form.transaction_id.trim()) e.transaction_id = "Enter the reference number from your bank or app.";
    if (cheque && !form.instrument_number.trim()) e.instrument_number = "Enter the cheque number.";
    if (!form.payment_date) e.payment_date = "Enter the date you paid.";
    else if (form.payment_date > today()) e.payment_date = "The date cannot be in the future.";
    if (form.proof) {
      if (!PROOF_TYPES.includes(form.proof.type)) e.proof = "Attach a JPG, PNG or PDF file.";
      else if (form.proof.size > PROOF_MAX_BYTES) e.proof = "The file must be 5 MB or smaller.";
    }
    return e;
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (report.isPending) return;
    setTopError(null);
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    report.mutate(
      { ...form, idempotency_key: key },
      {
        onSuccess: onDone,
        onError: (error) => {
          if (!isApiError(error) || !error.isValidationError) return;
          const mapped: Partial<Record<Field, string>> = {};
          const fields: Field[] = ["amount", "payment_channel", "bank_name", "transaction_id", "instrument_number", "payment_date", "remarks", "proof"];
          for (const f of fields) {
            const text = error.fieldError(f);
            if (text) mapped[f] = text;
          }
          setErrors(mapped);
          // A message with no field (e.g. "status") goes once at the top.
          if (Object.keys(mapped).length === 0) setTopError(error.message);
        },
      },
    );
  };

  const busy = report.isPending;

  return (
    <form onSubmit={submit} noValidate className="space-y-4" ref={formRef}>
      {topError ? (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {topError}
        </p>
      ) : null}

      <Row id="pay-amount" label={`Amount (${currency})`} required error={errors.amount}
        hint={`Owed: ${formatInvoiceAmount(outstanding, currency)}`}>
        <Input id="pay-amount" inputMode="decimal" value={form.amount} disabled={busy} aria-invalid={Boolean(errors.amount)}
          onChange={(e) => set("amount", e.target.value.replace(/[^\d.]/g, ""))} />
      </Row>

      <Row id="pay-channel" label="Paid by" required error={errors.payment_channel}>
        <NativeSelect id="pay-channel" value={form.payment_channel} disabled={busy} options={CHANNELS}
          onChange={(e) => set("payment_channel", e.target.value as PaymentChannel)} />
      </Row>

      <Row id="pay-bank" label="Bank" error={errors.bank_name}>
        <Input id="pay-bank" value={form.bank_name} maxLength={255} disabled={busy} aria-invalid={Boolean(errors.bank_name)}
          onChange={(e) => set("bank_name", e.target.value)} placeholder="e.g. NIC Asia" />
      </Row>

      <Row id="pay-ref" label="Reference number" required error={errors.transaction_id}
        hint="The transaction or receipt number from your bank or app">
        <Input id="pay-ref" value={form.transaction_id} maxLength={255} disabled={busy} aria-invalid={Boolean(errors.transaction_id)}
          onChange={(e) => set("transaction_id", e.target.value)} />
      </Row>

      {cheque ? (
        <Row id="pay-cheque" label="Cheque number" required error={errors.instrument_number}>
          <Input id="pay-cheque" value={form.instrument_number} maxLength={255} disabled={busy} aria-invalid={Boolean(errors.instrument_number)}
            onChange={(e) => set("instrument_number", e.target.value)} />
        </Row>
      ) : null}

      <Row id="pay-date" label="Date paid" required error={errors.payment_date}>
        <Input id="pay-date" type="date" max={today()} value={form.payment_date} disabled={busy} aria-invalid={Boolean(errors.payment_date)}
          onChange={(e) => set("payment_date", e.target.value)} />
      </Row>

      <Row id="pay-proof" label="Receipt" error={errors.proof} hint="Optional. JPG, PNG or PDF, up to 5 MB">
        <Input id="pay-proof" type="file" accept=".jpg,.jpeg,.png,.pdf" disabled={busy} aria-invalid={Boolean(errors.proof)}
          onChange={(e) => set("proof", e.target.files?.[0] ?? null)} />
      </Row>

      <Row id="pay-remarks" label="Remarks" error={errors.remarks}>
        <Textarea id="pay-remarks" rows={2} value={form.remarks} disabled={busy}
          onChange={(e) => set("remarks", e.target.value)} />
      </Row>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone} disabled={busy}>Cancel</Button>
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Report payment
        </Button>
      </DialogFooter>
    </form>
  );
}

function Row({ id, label, required, hint, error, children }: {
  id: string; label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive" aria-hidden> *</span> : null}
      </Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

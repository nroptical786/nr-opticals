import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CalendarPlus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Field, Editor, SaveButton } from "./controls";
import { useStore } from "@/lib/store";
import type { Customer } from "@/lib/types";
export function ProfileForm({
  customer,
  close,
  onCreated,
}: {
  customer?: Customer;
  close: () => void;
  onCreated?: (customer: Customer) => void;
}) {
  const s = useStore();
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    age: customer?.age !== undefined && customer?.age !== null ? String(customer.age) : "",
    address: customer?.address ?? customer?.city ?? "",
    notes: customer?.notes ?? "",
  });
  const [error, setError] = useState("");
  const [existingId, setExistingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError("");
        setExistingId(null);
        if (f.name.trim().length < 2 || !/^[+\d][\d\s-]{8,}$/.test(f.phone.trim())) {
          setError("Enter a full name and a valid phone number.");
          return;
        }
        const parsedAge = f.age ? parseInt(f.age, 10) : undefined;
        if (f.age && (isNaN(parsedAge!) || parsedAge! < 1 || parsedAge! > 120)) {
          setError("Please enter a valid age between 1 and 120.");
          return;
        }
        const payload = {
          name: f.name.trim(),
          phone: f.phone.trim(),
          age: parsedAge,
          address: f.address.trim(),
          city: f.address.trim().split(",").pop()?.trim() || "Hyderabad",
          notes: f.notes.trim() || undefined,
        };
        setSubmitting(true);
        try {
          if (customer) {
            const res = await s.updateCustomer({ ...customer, ...payload });
            if (!res.success) {
              if (res.error?.includes("already exists")) {
                setError("A customer with this name and mobile number already exists.");
              } else {
                toast.error(res.error || "Failed to update customer profile");
              }
              return;
            }
            toast.success("Customer profile updated");
            close();
          } else {
            const res = (await s.addCustomer(payload)) as {
              success: boolean;
              id?: string;
              error?: string;
              existingCustomerId?: string;
            };
            if (!res.success) {
              if (res.error?.includes("already exists")) {
                setError("A customer with this name and mobile number already exists.");
                if (res.existingCustomerId) {
                  setExistingId(res.existingCustomerId);
                }
              } else {
                toast.error(res.error || "Failed to register customer");
              }
              return;
            }
            const newCust: Customer = {
              ...payload,
              id: res.id || "",
              joinedAt: new Date().toISOString().slice(0, 10),
            };
            toast.success("Customer profile registered successfully");
            close();
            if (onCreated) {
              onCreated(newCust);
            }
          }
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <Field
        label="Full name"
        name="name"
        value={f.name}
        onChange={(v) => setF({ ...f, name: v })}
        required
      />
      <Field
        label="Phone Number (10 digits)"
        name="phone"
        type="tel"
        value={f.phone}
        onChange={(v) => setF({ ...f, phone: v })}
        required
      />
      <Field
        label="Age (Years)"
        name="age"
        type="number"
        min={1}
        max={120}
        value={f.age}
        onChange={(v) => setF({ ...f, age: v })}
        required
      />
      <Field
        label="Full Residential / Contact Address"
        name="address"
        value={f.address}
        onChange={(v) => setF({ ...f, address: v })}
        placeholder="e.g. H.No 8-247, Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad"
      />
      {s.role === "admin" && (
        <div className="space-y-1.5">
          <Label htmlFor="notes">Shop notes</Label>
          <Textarea
            id="notes"
            value={f.notes}
            onChange={(e) => setF({ ...f, notes: e.target.value })}
          />
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3.5 space-y-2">
          <p role="alert" className="text-xs font-semibold text-destructive leading-relaxed">
            {error}
          </p>
          {existingId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full h-8 text-xs font-semibold text-primary border-primary/30 hover:bg-primary/10 shadow-2xs"
              onClick={() => {
                close();
                navigate({ to: "/admin/customers/$customerId", params: { customerId: existingId } });
              }}
            >
              Open Existing Customer Record
            </Button>
          )}
        </div>
      )}
      <SaveButton disabled={submitting}>
        {submitting ? "Saving changes…" : "Save changes"}
      </SaveButton>
    </form>
  );
}
export function ProfileEditor({ customer }: { customer: Customer }) {
  return (
    <Editor
      title="Edit profile"
      trigger={
        <Button variant="outline">
          <Pencil /> Edit profile
        </Button>
      }
    >
      {(close) => <ProfileForm customer={customer} close={close} />}
    </Editor>
  );
}
function AppointmentForm({ customerId, close }: { customerId: string; close: () => void }) {
  const s = useStore();
  const [f, setF] = useState({ date: "", time: "", purpose: "Eye checkup" });
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await s.requestAppointment({ customerId, ...f });
        if (!res.success) {
          toast.error(res.error || "Failed to schedule appointment");
          return;
        }
        toast.success("Appointment scheduled successfully");
        close();
      }}
    >
      <Field
        label="Date"
        name="appointment-date"
        type="date"
        min={new Date().toISOString().slice(0, 10)}
        value={f.date}
        onChange={(v) => setF({ ...f, date: v })}
      />
      <Field
        label="Time"
        name="appointment-time"
        type="time"
        value={f.time}
        onChange={(v) => setF({ ...f, time: v })}
      />
      <Field
        label="Purpose"
        name="appointment-purpose"
        value={f.purpose}
        onChange={(v) => setF({ ...f, purpose: v })}
      />
      <SaveButton>Request appointment</SaveButton>
    </form>
  );
}
export function AppointmentEditor({ customerId }: { customerId: string }) {
  return (
    <Editor
      title="Request an appointment"
      trigger={
        <Button>
          <CalendarPlus /> Book appointment
        </Button>
      }
    >
      {(close) => <AppointmentForm customerId={customerId} close={close} />}
    </Editor>
  );
}

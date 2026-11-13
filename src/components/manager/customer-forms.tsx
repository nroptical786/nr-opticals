import { useState } from "react";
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
  const [f, setF] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    city: customer?.city ?? "",
    notes: customer?.notes ?? "",
  });
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (f.name.trim().length < 2 || !/^[+\d][\d\s-]{8,}$/.test(f.phone.trim())) {
          setError("Enter a full name and a valid phone number.");
          return;
        }
        if (customer) {
          s.updateCustomer({ ...customer, ...f });
          toast.success("Customer profile updated");
          close();
        } else {
          const newId = s.addCustomer(f);
          const newCust: Customer = {
            ...f,
            id: newId,
            joinedAt: new Date().toISOString().slice(0, 10),
          };
          toast.success("Customer profile registered successfully");
          close();
          if (onCreated) {
            onCreated(newCust);
          }
        }
      }}
    >
      {(["name", "phone", "email", "city"] as const).map((k) => (
        <Field
          key={k}
          label={{ name: "Full name", phone: "Phone", email: "Email", city: "City" }[k]}
          name={k}
          value={f[k]}
          onChange={(v) => setF({ ...f, [k]: v })}
          type={k === "email" ? "email" : "text"}
          required={k !== "city"}
        />
      ))}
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
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <SaveButton />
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
      onSubmit={(e) => {
        e.preventDefault();
        s.requestAppointment({ customerId, ...f });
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

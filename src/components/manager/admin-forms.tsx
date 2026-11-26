import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Editor, Field, Picker, SaveButton } from "./controls";
import { useStore } from "@/lib/store";
import { validateEye, validPD, youtubeId } from "@/lib/format";
import type { Offer, Video, EyeValues, PaymentStatus } from "@/lib/types";
const today = () => new Date().toISOString().slice(0, 10);
export function PaymentForm({
  close,
  customerId,
}: {
  close: () => void;
  customerId?: string | undefined;
}) {
  const s = useStore();
  const [f, setF] = useState({
    customerId: customerId ?? s.customers[0]?.id ?? "",
    amount: String(s.settings.membershipPrice || 20),
    date: today(),
    status: "paid" as PaymentStatus,
    purpose: "Membership",
  });
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!f.customerId) return;
        const res = await s.recordPayment({ ...f, amount: Number(f.amount) });
        if (!res.success) {
          toast.error(res.error || "Failed to record payment");
          return;
        }
        toast.success("Payment record added");
        close();
      }}
    >
      <Label>Customer</Label>
      <Picker
        label="Customer"
        value={f.customerId}
        onChange={(v) => setF({ ...f, customerId: v })}
        options={s.customers.map((c) => ({ value: c.id, label: c.name }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Amount (₹)"
          name="amount"
          type="number"
          min={1}
          step={1}
          value={f.amount}
          onChange={(v) => setF({ ...f, amount: v })}
        />
        <Field
          label="Payment date"
          name="payment-date"
          type="date"
          value={f.date}
          onChange={(v) => setF({ ...f, date: v })}
        />
      </div>
      <Field
        label="Purpose"
        name="purpose"
        value={f.purpose}
        onChange={(v) => setF({ ...f, purpose: v })}
      />
      <Label>Status</Label>
      <Picker
        label="Payment status"
        value={f.status}
        onChange={(v) => setF({ ...f, status: v as PaymentStatus })}
        options={["paid", "pending", "failed"].map((v) => ({
          value: v,
          label: (v[0] ?? "").toUpperCase() + v.slice(1),
        }))}
      />
      <p className="text-xs text-muted-foreground">Recorded in store ledger.</p>
      <SaveButton>Record payment</SaveButton>
    </form>
  );
}
export function PaymentEditor({ customerId }: { customerId?: string | undefined }) {
  return (
    <Editor
      title="Record a payment"
      trigger={
        <Button>
          <Plus /> Record payment
        </Button>
      }
    >
      {(close) => <PaymentForm close={close} customerId={customerId} />}
    </Editor>
  );
}
function VisitForm({ customerId, close }: { customerId: string; close: () => void }) {
  const s = useStore();
  const [f, setF] = useState({ date: today(), type: "Eye checkup", staff: "", notes: "" });
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await s.addVisit({ customerId, ...f });
        if (!res.success) {
          toast.error(res.error || "Failed to add visit");
          return;
        }
        toast.success("Eye checkup visit recorded");
        close();
      }}
    >
      <Field
        label="Visit date"
        name="visit-date"
        type="date"
        value={f.date}
        onChange={(v) => setF({ ...f, date: v })}
      />
      <Field
        label="Visit type"
        name="visit-type"
        value={f.type}
        onChange={(v) => setF({ ...f, type: v })}
      />
      <Field
        label="Staff member"
        name="staff"
        value={f.staff}
        onChange={(v) => setF({ ...f, staff: v })}
      />
      <Label htmlFor="visit-notes">Notes</Label>
      <Textarea
        id="visit-notes"
        value={f.notes}
        onChange={(e) => setF({ ...f, notes: e.target.value })}
      />
      <SaveButton>Add visit</SaveButton>
    </form>
  );
}
export function VisitEditor({ customerId }: { customerId: string }) {
  return (
    <Editor
      title="Add a visit"
      trigger={
        <Button variant="outline">
          <Plus /> Add visit
        </Button>
      }
    >
      {(close) => <VisitForm customerId={customerId} close={close} />}
    </Editor>
  );
}
function PrescriptionForm({ customerId, close }: { customerId: string; close: () => void }) {
  const s = useStore();
  const [date, setDate] = useState(today());
  const [right, setRight] = useState<EyeValues>({ sph: 0, cyl: 0, axis: 0 });
  const [left, setLeft] = useState<EyeValues>({ sph: 0, cyl: 0, axis: 0 });
  const [pd, setPd] = useState(62);
  const [nearAdd, setNearAdd] = useState<string>("");
  const [optometrist, setOptometrist] = useState("Suresh K. (Optometrist)");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const messages = [
          ...Object.values(validateEye(right)),
          ...Object.values(validateEye(left)),
        ];
        if (messages.length || !validPD(pd)) {
          setError(messages[0] ?? "PD must be 40–80 mm");
          return;
        }
        const res = await s.addPrescription({
          customerId,
          date,
          right,
          left,
          pd,
          nearAdd: nearAdd ? Number(nearAdd) : undefined,
          prescribingOptometrist: optometrist,
          notes,
        });
        if (!res.success) {
          toast.error(res.error || "Failed to record prescription");
          return;
        }
        toast.success("Prescription lens powers recorded");
        close();
      }}
    >
      <Field label="Prescription Date" name="rx-date" type="date" value={date} onChange={setDate} />
      {(
        [
          ["Right Eye (OD)", right, setRight],
          ["Left Eye (OS)", left, setLeft],
        ] as const
      ).map(([label, eye, setEye]) => (
        <fieldset key={label} className="rounded-xl border border-border p-3">
          <legend className="px-1 text-xs font-semibold text-foreground">{label}</legend>
          <div className="grid grid-cols-3 gap-2">
            {(["sph", "cyl", "axis"] as const).map((k) => (
              <Field
                key={k}
                label={k.toUpperCase()}
                name={`${label}-${k}`}
                type="number"
                step={k === "axis" ? 1 : 0.25}
                min={k === "axis" ? 0 : k === "sph" ? -20 : -10}
                max={k === "axis" ? 180 : k === "sph" ? 20 : 10}
                value={eye[k]}
                onChange={(v) => setEye({ ...eye, [k]: Number(v) })}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Pupillary Distance PD (mm)"
          name="pd"
          type="number"
          min={40}
          max={80}
          step={0.5}
          value={pd}
          onChange={(v) => setPd(Number(v))}
        />
        <Field
          label="Near ADD (Reading)"
          name="near-add"
          type="number"
          step={0.25}
          min={0}
          max={4}
          value={nearAdd}
          onChange={setNearAdd}
          required={false}
        />
      </div>
      <Field
        label="Prescribing Optometrist"
        name="optometrist"
        value={optometrist}
        onChange={setOptometrist}
        required={false}
      />
      <Field
        label="Clinical Notes"
        name="rx-notes"
        value={notes}
        onChange={setNotes}
        required={false}
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <p className="text-[11px] text-muted-foreground">
        Administrative spectacle power record for lens edging and dispensing. Not a medical
        diagnosis.
      </p>
      <SaveButton>Save Prescription Record</SaveButton>
    </form>
  );
}
export function PrescriptionEditor({ customerId }: { customerId: string }) {
  return (
    <Editor
      title="Record Lens Prescription"
      trigger={
        <Button variant="outline" className="border-border hover:bg-secondary">
          <Plus className="mr-1.5 size-4" /> Add Prescription
        </Button>
      }
    >
      {(close) => <PrescriptionForm customerId={customerId} close={close} />}
    </Editor>
  );
}
function OfferForm({ offer, close }: { offer?: Offer | undefined; close: () => void }) {
  const s = useStore();
  const [f, setF] = useState<Offer>(
    offer ?? {
      id: s.newId("o"),
      title: "",
      description: "",
      validUntil: today(),
      active: true,
      membersOnly: false,
    },
  );
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await s.saveOffer(f);
        if (!res.success) {
          toast.error(res.error || "Failed to save offer");
          return;
        }
        toast.success("Offer saved");
        close();
      }}
    >
      <Field
        label="Offer title"
        name="offer-title"
        value={f.title}
        onChange={(v) => setF({ ...f, title: v })}
      />
      <Label htmlFor="offer-description">Description</Label>
      <Textarea
        id="offer-description"
        required
        value={f.description}
        onChange={(e) => setF({ ...f, description: e.target.value })}
      />
      <Field
        label="Valid until"
        name="offer-date"
        type="date"
        value={f.validUntil}
        onChange={(v) => setF({ ...f, validUntil: v })}
      />
      <div className="flex items-center justify-between">
        <Label htmlFor="offer-active">Published</Label>
        <Switch
          id="offer-active"
          checked={f.active}
          onCheckedChange={(v) => setF({ ...f, active: v })}
        />
      </div>
      <div className="flex items-center justify-between">
        <Label htmlFor="offer-members">Members only</Label>
        <Switch
          id="offer-members"
          checked={f.membersOnly}
          onCheckedChange={(v) => setF({ ...f, membersOnly: v })}
        />
      </div>
      <SaveButton>Save offer</SaveButton>
    </form>
  );
}
export function OfferEditor({ offer }: { offer?: Offer | undefined }) {
  return (
    <Editor
      title={offer ? "Edit offer" : "New offer"}
      trigger={
        offer ? (
          <Button variant="ghost" size="icon" aria-label={`Edit ${offer.title}`} title="Edit offer">
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus /> Add offer
          </Button>
        )
      }
    >
      {(close) => <OfferForm offer={offer} close={close} />}
    </Editor>
  );
}
function VideoForm({ video, close }: { video?: Video | undefined; close: () => void }) {
  const s = useStore();
  const [f, setF] = useState<Video>(video ?? { id: s.newId("y"), title: "", url: "" });
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!youtubeId(f.url)) {
          setError("Enter a valid YouTube watch, short or embed link.");
          return;
        }
        const res = await s.saveVideo(f);
        if (!res.success) {
          toast.error(res.error || "Failed to save video");
          return;
        }
        toast.success("Video saved");
        close();
      }}
    >
      <Field
        label="Video title"
        name="video-title"
        value={f.title}
        onChange={(v) => setF({ ...f, title: v })}
      />
      <Field
        label="YouTube URL"
        name="video-url"
        type="url"
        value={f.url}
        onChange={(v) => setF({ ...f, url: v })}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <SaveButton>Save video</SaveButton>
    </form>
  );
}
export function VideoEditor({ video }: { video?: Video | undefined }) {
  return (
    <Editor
      title={video ? "Edit video" : "New video"}
      trigger={
        video ? (
          <Button variant="ghost" size="icon" aria-label={`Edit ${video.title}`} title="Edit video">
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus /> Add video
          </Button>
        )
      }
    >
      {(close) => <VideoForm video={video} close={close} />}
    </Editor>
  );
}

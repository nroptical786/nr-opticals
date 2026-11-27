import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SkeletonList } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { formatDate } from "@/lib/format";

/** Eye-checkup requests sent from the public Contact page, newest first. */
export function CheckupRequests() {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["checkup_requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("checkup_requests")
        .select("id, name, phone, preferred_time, notes, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    refetchOnWindowFocus: true,
  });

  const markHandled = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("checkup_requests")
        .update({ status: "handled", handled_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Marked as handled");
      void qc.invalidateQueries({ queryKey: ["checkup_requests"] });
    },
    onError: (e: Error) => toast.error(`Not saved: ${e.message}`),
  });

  const open = (query.data || []).filter((r) => r.status === "new");

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">Website checkup requests</h2>
        <span className="text-xs font-semibold text-muted-foreground">{open.length} waiting</span>
      </div>
      {query.isLoading ? (
        <SkeletonList items={3} />
      ) : query.isError ? (
        <div className="flex items-center justify-between gap-2 text-sm text-destructive">
          <span>Could not load requests.</span>
          <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </div>
      ) : open.length === 0 ? (
        <p className="text-sm text-muted-foreground">No new requests from the Contact page.</p>
      ) : (
        <ul className="divide-y divide-border">
          {open.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(r.created_at.slice(0, 10))}
                  {r.preferred_time ? ` · prefers ${r.preferred_time}` : ""}
                </p>
                {r.notes && <p className="mt-1 text-xs text-foreground/80">{r.notes}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="outline">
                  <a href={`tel:${r.phone}`}>
                    <Phone className="mr-1 size-3.5" /> {r.phone}
                  </a>
                </Button>
                <Button
                  size="sm"
                  disabled={markHandled.isPending}
                  onClick={() => markHandled.mutate(r.id)}
                >
                  <CheckCircle2 className="mr-1 size-3.5" /> Handled
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

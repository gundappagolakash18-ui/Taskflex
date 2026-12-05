import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Clock, MapPin, RotateCcw, Send } from "lucide-react";

import { workersApi } from "@/api/workers";
import BidComposer from "@/components/marketplace/BidComposer";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { TASK_TYPE_ICONS, TASK_TYPE_LABELS } from "@/lib/constants";
import { errorMessage, formatMoney } from "@/lib/utils";
import type { OpenErrand } from "@/types";

export default function OpenErrandsBoard({ compact = false }: { compact?: boolean }) {
  const [selected, setSelected] = useState<OpenErrand | null>(null);
  const query = useQuery({
    queryKey: ["worker-open-errands"],
    queryFn: () => workersApi.openErrands(),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  if (query.isLoading) {
    return <Card className="p-4 text-sm text-slate-500">Loading open errands…</Card>;
  }

  const items = query.data?.items ?? [];
  const visibleItems = compact ? items.slice(0, 3) : items;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Open errands</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Newly released, paid errands are shared here with verified runners.
          </p>
        </div>
        {compact && <Link className="text-sm font-semibold text-primary-700 hover:underline" to="/worker/marketplace">View all</Link>}
        {!compact && <span className="text-sm text-slate-500">{items.length} available</span>}
      </div>

      {query.isError ? (
        <EmptyState icon="⚠️" title="Couldn't load open errands" description={errorMessage(query.error)} />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon="🧭"
          title="No open errands right now"
          description="New errands appear here after the customer confirms and secures payment. This list refreshes automatically."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visibleItems.map((errand) => (
            <Card key={errand.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-xl">
                    {TASK_TYPE_ICONS[errand.task_type] ?? "🧭"}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">{errand.title}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {TASK_TYPE_LABELS[errand.task_type] ?? errand.task_type}
                      {errand.area_name ? ` · ${errand.area_name}` : ""}
                      {errand.city ? `, ${errand.city}` : ""}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-slate-900">{formatMoney(errand.budget, errand.currency)}</p>
                  <p className="text-xs text-slate-400">~{errand.estimated_duration_minutes} min</p>
                </div>
              </div>

              <p className="line-clamp-2 text-sm text-slate-600">{errand.description}</p>

              <div className="flex flex-wrap gap-2 text-xs">
                <Badge className="bg-emerald-50 text-emerald-700">
                  <Clock className="h-3 w-3" aria-hidden /> Released to runners
                </Badge>
                {errand.area_name && <Badge className="bg-slate-100 text-slate-600"><MapPin className="h-3 w-3" aria-hidden />{errand.area_name}</Badge>}
                {errand.is_round_trip && <Badge className="bg-teal-50 text-teal-700"><RotateCcw className="h-3 w-3" aria-hidden /> Round trip</Badge>}
              </div>

              <Button
                className="w-full"
                disabled={Math.floor(errand.budget * 1.5) < Math.ceil(errand.budget + 10)}
                onClick={() => setSelected(errand)}
              >
                <Send className="h-4 w-4" aria-hidden /> Send counter-offer
              </Button>
              {Math.floor(errand.budget * 1.5) < Math.ceil(errand.budget + 10) && (
                <p className="text-center text-xs text-slate-500">This errand's budget is too small for a counter-offer.</p>
              )}
            </Card>
          ))}
        </div>
      )}

      {selected && <BidComposer task={selected} open onClose={() => setSelected(null)} />}
    </section>
  );
}

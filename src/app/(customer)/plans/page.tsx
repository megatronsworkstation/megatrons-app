"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, Crown } from "lucide-react";

import { fetchApi } from "@/lib/api";
import { formatKobo } from "@/lib/helpers";
import { Button } from "@/components/ui/button";
import { PlanType, Plan } from "@/types";
import { cn } from "@/lib/utils";
import { useCart } from "@/context/CartContext";
import { getPlanPerkIcon } from "@/lib/plan-icons";

const PLAN_TYPES: { id: PlanType; label: string }[] = [
  { id: "basic", label: "Basic" },
  { id: "vip", label: "VIP" },
  { id: "extras", label: "Extras" },
];

export default function PlansPage() {
  const [selectedType, setSelectedType] = useState<PlanType>("basic");
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { addItem } = useCart();

  useEffect(() => {
    async function loadPlans() {
      try {
        const res = await fetchApi<{ items: any[] }>("/plans");
        const mappedPlans: Plan[] = res.items
          .filter((p) => !p.title.toLowerCase().includes('add-on'))
          .map((p) => {
          let type: PlanType = "basic";
          const lowerTitle = p.title.toLowerCase();
          
          if (lowerTitle.includes("vip")) {
            type = "vip";
          } else if (lowerTitle.includes("custom") || lowerTitle.includes("hall") || lowerTitle.includes("capacity")) {
            type = "extras";
          }

          return {
            id: p.id,
            name: p.title,
            description: p.accessSummary,
            priceKobo: p.priceKobo,
            type: type,
            perks: p.perks,
            durationLabel: p.accessSummary,
          };
        });

        mappedPlans.push({
          id: 'extra_custom',
          name: 'Custom Package',
          type: 'extras',
          priceKobo: 0,
          description: 'Reach out to us directly to create a customized plan tailored perfectly to your specific requirements.',
          perks: ['Dedicated Account Manager', 'Customized Layout', 'Flexible Scheduling', 'Volume Discounts'],
          durationLabel: 'Custom',
        });

        setPlans(mappedPlans);
      } catch (err) {
        console.error("Failed to fetch plans", err);
      } finally {
        setLoading(false);
      }
    }
    loadPlans();
  }, []);

  const filteredPlans = plans.filter((plan) => plan.type === selectedType);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 pb-24">
      {/* Hero Section */}
      <section className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2 text-zinc-100">
          Power Your Hustle
          <Image
            src="/images/megatron-icon.png"
            alt=""
            width={24}
            height={24}
            className="object-contain"
          />
        </h1>
        <p className="text-zinc-400 text-sm">
          Select the best workspace pass for your productivity.
        </p>
      </section>

      {/* Plan Type Toggle */}
      <div className="bg-zinc-900 p-1 rounded-lg flex mb-6">
        {PLAN_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => {
              setSelectedType(type.id);
              setExpandedPlanId(null);
            }}
            className={cn(
              "flex-1 py-2.5 text-sm rounded-md transition-colors",
              selectedType === type.id
                ? type.id === "vip"
                  ? "bg-vip/15 text-vip font-semibold shadow-sm shadow-vip/20"
                  : "bg-brand text-brand-foreground font-semibold shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {loading && (
          <div className="text-center py-10 text-zinc-500 text-sm animate-pulse">
            Loading plans...
          </div>
        )}
        {filteredPlans.map((plan, index) => {
          const isExpanded = expandedPlanId === plan.id;
          
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "min-w-0 rounded-xl overflow-hidden",
                selectedType === "vip"
                  ? "bg-vip/5 border-2 border-vip shadow-lg shadow-vip/10"
                  : "bg-zinc-900 border border-zinc-800"
              )}
            >
              {/* Pill Header (always visible) */}
              <div 
                className="p-4 cursor-pointer flex flex-col gap-3"
                onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <h3 className="min-w-0 break-words font-bold text-zinc-100">{plan.name}</h3>
                      {selectedType === "vip" && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-vip/50 bg-vip/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-vip">
                          <Crown className="h-3 w-3" />
                          Premium
                        </span>
                      )}
                    </div>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </div>
                  <p className="text-xs text-zinc-400 line-clamp-1">{plan.description}</p>
                </div>
                
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 text-left">
                    <div className={cn("break-words font-bold", selectedType === "vip" ? "text-vip" : "text-brand")}>{plan.priceKobo === 0 ? 'Custom' : formatKobo(plan.priceKobo)}</div>
                    <div className="text-xs text-zinc-500">{plan.durationLabel}</div>
                  </div>
                  
                  <Button 
                    size="sm"
                    className="bg-brand hover:bg-brand-hover text-brand-foreground font-bold shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      addItem({ id: plan.id, name: plan.name, priceKobo: plan.priceKobo, type: 'plan' });
                    }}
                  >
                    Book
                  </Button>
                </div>
              </div>

              {/* Expandable Details */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-zinc-800/50 overflow-hidden"
                  >
                    <div className="p-4 bg-zinc-900/50">
                      <p className="text-sm text-zinc-300 mb-4 leading-relaxed">
                        {plan.description}
                      </p>
                      <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Included Perks</h4>
                      <ul className="space-y-2">
                        {plan.perks.map((feature: any, i: number) => (
                          <li key={i} className="flex items-start text-sm text-zinc-300">
                            {(() => {
                              const PerkIcon = getPlanPerkIcon(feature);
                              return <PerkIcon className={cn("w-4 h-4 mr-2.5 shrink-0 mt-0.5", selectedType === "vip" ? "text-vip" : "text-brand")} />;
                            })()}
                            <span>{typeof feature === 'string' ? feature : feature.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
        
        {filteredPlans.length === 0 && (
          <div className="text-center py-10 text-zinc-500 text-sm">
            No plans found for this category.
          </div>
        )}
      </div>
    </div>
  );
}

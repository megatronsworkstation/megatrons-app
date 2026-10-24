"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { Check, Sparkles, ChevronDown } from "lucide-react";

import { fetchApi } from "@/lib/api";
import { formatKobo, perkLabels } from "@/lib/helpers";
import { Button } from "@/components/ui/button";
import { PlanType, Plan } from "@/types";
import type { ApiPlan, Page } from "@/types/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { whatsappLink } from "@/lib/contact";

const CUSTOM_PACKAGE_ID = "extra_custom";

const PLAN_TYPES: { id: PlanType; label: string }[] = [
  { id: "basic", label: "Basic" },
  { id: "vip", label: "VIP" },
  { id: "extras", label: "Extras" },
];

export default function CatalogPage() {
  const [selectedType, setSelectedType] = useState<PlanType>("basic");
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();

  useEffect(() => {
    async function loadPlans() {
      try {
        const res = await fetchApi<Page<ApiPlan>>("/plans");
        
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
            description: '',
            priceKobo: p.priceKobo,
            type: type,
            perks: perkLabels(p.perks),
            durationLabel: p.accessSummary,
          };
        });

        // Add the custom package explicitly since it can't be in the DB (price = 0)
        mappedPlans.push({
          id: CUSTOM_PACKAGE_ID,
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
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      {/* Hero Section */}
      <section className="mb-8 text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight mb-2 flex items-center justify-center gap-2 text-fg">
          Power Your Hustle <Sparkles className="w-6 h-6 text-accent-fg" />
        </h1>
        <p className="text-fg-2 text-sm">
          Select the best workspace pass for your productivity.
        </p>
      </section>

      {/* Plan Type Toggle */}
      <div className="bg-surface border border-line p-1 rounded-xl flex mb-6">
        {PLAN_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => {
              setSelectedType(type.id);
              setExpandedPlanId(null);
            }}
            className={cn(
              "flex-1 py-2 text-sm rounded-[9px] transition-colors",
              selectedType === type.id
                ? "bg-accent text-on-accent font-semibold"
                : "text-fg-2 hover:text-fg"
            )}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      <div className="grid gap-3">
        {loading && (
          <div className="text-center py-10 text-fg-3 text-sm animate-pulse">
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
              className="bg-surface border border-line rounded-2xl overflow-hidden"
            >
              {/* Pill Header (always visible) */}
              <div 
                className="p-4 cursor-pointer flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                onClick={() => setExpandedPlanId(isExpanded ? null : plan.id)}
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-display font-semibold text-fg">{plan.name}</h3>
                    <ChevronDown className={`w-5 h-5 text-fg-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </div>
                  {plan.description && <p className="text-xs text-fg-2 line-clamp-1">{plan.description}</p>}
                </div>
                
                <div className="flex items-center justify-between sm:justify-end gap-4 mt-2 sm:mt-0">
                  <div className="text-left sm:text-right">
                    <div className="font-mono font-semibold text-fg">{plan.priceKobo === 0 ? 'Custom' : formatKobo(plan.priceKobo)}</div>
                    <div className="text-xs text-fg-3">{plan.durationLabel}</div>
                  </div>
                  
                  {isAuthenticated ? (
                    <Button 
                      size="sm"
                      className="shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        // The custom package has no price or plan id: it is arranged with the team directly.
                        if (plan.id === CUSTOM_PACKAGE_ID) {
                          window.open(whatsappLink("Hi, I'd like to arrange a Custom Package at Megatron's Workstation."), '_blank', 'noopener,noreferrer');
                          return;
                        }
                        addItem({ id: plan.id, name: plan.name, priceKobo: plan.priceKobo, type: 'plan' });
                      }}
                    >
                      Book
                    </Button>
                  ) : (
                    <Button 
                      asChild 
                      size="sm"
                      className="shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link href="/sign-in">
                        Get Started
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              {/* Expandable Details */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-line overflow-hidden"
                  >
                    <div className="p-4 bg-surface-2">
                      {plan.description && (
                        <p className="text-sm text-fg-2 mb-4 leading-relaxed">
                          {plan.description}
                        </p>
                      )}
                      <h4 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em] mb-3">Included Perks</h4>
                      <ul className="space-y-2">
                        {perkLabels(plan.perks).map((feature, i) => (
                          <li key={i} className="flex items-start text-sm text-fg-2">
                            <Check className="w-4 h-4 text-accent-fg mr-2.5 shrink-0 mt-0.5" />
                            <span>{feature}</span>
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
        
        {!loading && filteredPlans.length === 0 && (
          <div className="text-center py-10 text-fg-3 text-sm">
            No plans found for this category.
          </div>
        )}
      </div>
    </div>
  );
}

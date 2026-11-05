"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, SearchX } from "lucide-react";

import { fetchApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/state";
import {
  CUSTOM_PACKAGE_ID,
  PlanCard,
  PlanListSkeleton,
  PlanTypeToggle,
  cartLineFor,
  contactAboutCustomPackage,
  planPriceLabel,
  toCatalogPlans,
} from "@/components/plans/PlanCard";
import { PlanType, Plan } from "@/types";
import type { ApiPlan, Page } from "@/types/api";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function CatalogPage() {
  const [selectedType, setSelectedType] = useState<PlanType>("basic");
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const router = useRouter();

  const loadPlans = () =>
    fetchApi<Page<ApiPlan>>("/plans")
      .then((res) => {
        setPlans(toCatalogPlans(res.items, () => ''));
        setStatus('ready');
      })
      .catch((err) => {
        console.error("Failed to fetch plans", err);
        setStatus('error');
      });

  useEffect(() => {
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
      <PlanTypeToggle
        value={selectedType}
        onChange={(type) => {
          setSelectedType(type);
          setExpandedPlanId(null);
        }}
      />

      {/* Plan Cards */}
      {status === 'loading' && <PlanListSkeleton />}
      {status === 'error' && (
        <ErrorState
          title="Couldn't load plans"
          onRetry={() => {
            setStatus('loading');
            loadPlans();
          }}
        >
          Check your connection and try again.
        </ErrorState>
      )}
      {status === 'ready' && (
        <div className="grid gap-3">
          {filteredPlans.map((plan, index) => {
            const priceText = planPriceLabel(plan);
            return (
              <PlanCard
                key={plan.id}
                plan={plan}
                index={index}
                expanded={expandedPlanId === plan.id}
                onToggle={() => setExpandedPlanId(expandedPlanId === plan.id ? null : plan.id)}
                action={
                  isAuthenticated ? (
                    <Button
                      size="sm"
                      className="shrink-0 font-mono font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plan.id === CUSTOM_PACKAGE_ID) {
                          contactAboutCustomPackage();
                          return;
                        }
                        addItem(cartLineFor(plan));
                      }}
                    >
                      {priceText}
                    </Button>
                  ) : (
                    <Button
                      asChild
                      size="sm"
                      className="shrink-0 font-mono font-semibold"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (plan.id === CUSTOM_PACKAGE_ID) {
                          contactAboutCustomPackage();
                          return;
                        }
                        addItem(cartLineFor(plan));
                        if (typeof window !== 'undefined') {
                          localStorage.setItem('mg_open_cart_after_login', 'true');
                        }
                      }}
                    >
                      <Link href="/sign-in?from=purchase">
                        {priceText}
                      </Link>
                    </Button>
                  )
                }
              />
            );
          })}

          {filteredPlans.length === 0 && (
            <EmptyState icon={SearchX} title="No plans found for this category." />
          )}
        </div>
      )}
    </div>
  );
}

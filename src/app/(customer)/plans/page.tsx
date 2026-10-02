"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { MOCK_PLANS } from "@/lib/mock-data";
import { formatKobo, formatPlanDuration } from "@/lib/helpers";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

type PlanType = 'hourly' | 'daily' | 'monthly';

export default function PlansPage() {
  const [activeTab, setActiveTab] = useState<PlanType>('daily');

  // Filter plans based on the selected tab type
  const filteredPlans = MOCK_PLANS.filter((plan) => plan.type === activeTab);

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-100">Choose a Plan</h1>
        <p className="text-zinc-400 text-sm mt-1">Select the best pass for your productivity.</p>
      </div>

      {/* Plan Type Tabs */}
      <div className="flex bg-zinc-900 rounded-lg p-1 mb-6">
        {(['hourly', 'daily', 'monthly'] as PlanType[]).map((type) => (
          <button
            key={type}
            onClick={() => setActiveTab(type)}
            className={`flex-1 capitalize text-sm py-2.5 rounded-md transition-colors ${
              activeTab === type
                ? "bg-amber-500 text-zinc-950 font-semibold shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Plans List */}
      <div className="grid gap-4">
        {filteredPlans.map((plan, index) => {
          // Identify the most popular plan
          const isPopular = plan.type === 'monthly' && plan.name.toLowerCase().includes('resident');

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className={`relative overflow-hidden border ${isPopular ? 'border-amber-500/50 bg-amber-500/5' : 'border-zinc-800 bg-zinc-900'}`}>
                {isPopular && (
                  <div className="absolute top-0 right-0 bg-amber-500 text-zinc-950 text-[10px] font-bold px-3 py-1 rounded-bl-lg">
                    MOST POPULAR
                  </div>
                )}
                
                <CardHeader className="pb-2">
                  <CardTitle className="text-xl text-zinc-100">{plan.name}</CardTitle>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-zinc-100">{formatKobo(plan.priceKobo)}</span>
                    <span className="text-zinc-400 text-sm">/ {formatPlanDuration(plan.durationUnits, plan.type)}</span>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <ul className="space-y-2.5 mb-4">
                    {(plan.perks || []).map((feature: string, i: number) => (
                      <li key={i} className="flex items-start text-sm text-zinc-300">
                        <Check className="w-4 h-4 text-amber-500 mr-2.5 shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                
                <CardFooter>
                  <Link href={`/plans/checkout?planId=${plan.id}`} className="w-full">
                    <Button className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold">
                      Choose Plan
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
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

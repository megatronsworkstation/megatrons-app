"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, Sparkles, Tag } from "lucide-react";

import { MOCK_PLANS } from "@/lib/mock-data";
import { formatKobo, applyDiscount, formatPlanDuration } from "@/lib/helpers";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PlanType } from "@/types";
import { cn } from "@/lib/utils";

const PLAN_TYPES: { id: PlanType; label: string }[] = [
  { id: "hourly", label: "Hourly" },
  { id: "daily", label: "Daily" },
  { id: "monthly", label: "Monthly" },
];

export default function CatalogPage() {
  const [selectedType, setSelectedType] = useState<PlanType>("daily");

  const filteredPlans = MOCK_PLANS.filter((plan) => plan.type === selectedType);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      {/* Hero Section */}
      <section className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-2 flex items-center justify-center gap-2">
          Power Your Hustle <Sparkles className="w-6 h-6 text-amber-500" />
        </h1>
        <p className="text-zinc-400 text-sm flex items-center justify-center gap-1">
          <Tag className="w-4 h-4 text-amber-500" />
          Enjoy a 30% anniversary discount on all plans!
        </p>
      </section>

      {/* Plan Type Toggle */}
      <div className="bg-zinc-900 p-1 rounded-full flex mb-8">
        {PLAN_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={cn(
              "flex-1 py-2 text-sm font-medium rounded-full transition-colors",
              selectedType === type.id
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Plan Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="space-y-4"
        key={selectedType}
      >
        {filteredPlans.map((plan) => {
          const discountedPrice = applyDiscount(plan.priceKobo, 30);

          return (
            <motion.div variants={itemVariants} key={plan.id}>
              <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl mb-1">{plan.name}</CardTitle>
                      <CardDescription className="text-zinc-400">
                        {plan.description}
                      </CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border-amber-500/20">
                      30% OFF
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="mb-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">
                        {formatKobo(discountedPrice)}
                      </span>
                      <span className="text-sm text-zinc-500 line-through">
                        {formatKobo(plan.priceKobo)}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-500 mt-1">
                      {formatPlanDuration(plan.durationUnits, plan.type)}
                    </div>
                  </div>

                  <ul className="space-y-2">
                    {plan.perks.map((perk, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-zinc-300">
                        <Check className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button asChild className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold">
                    <Link href="/sign-in">Get Started</Link>
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}

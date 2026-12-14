"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Trip } from "@/types/transport";
import { useTransportStore } from "@/store/use-transport-store";
import { Plus } from "lucide-react";
import { toast } from "sonner";

interface TransportExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip | null;
}

export function TransportExpenseModal({ isOpen, onClose, trip }: TransportExpenseModalProps) {
  const { addTransportExpense } = useTransportStore();

  const [category, setCategory] = useState<string>("Fuel");
  const [amount, setAmount] = useState<number>(4500);
  const [description, setDescription] = useState("Diesel refill at highway fuel station");

  if (!trip) return null;

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      toast.error("Valid expense amount required.");
      return;
    }
    if (!description.trim()) {
      toast.error("Description is required.");
      return;
    }

    await addTransportExpense(trip.id, {
      category,
      amount: Number(amount),
      description,
    });

    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Record Trip Expense: ${trip.tripNumber}`}
      maxWidth="md"
    >
      <form onSubmit={handleExpenseSubmit} className="space-y-4 text-[13px] pt-1">
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950/60 space-y-1">
          <p className="font-semibold text-[#172033] dark:text-slate-100">
            Vehicle: {trip.vehicleNumber} • Carrier: {trip.vendorName}
          </p>
          <p className="text-[12px] text-[#64748B] dark:text-slate-400">
            Estimated: {trip.currency} {trip.estimatedCost.toLocaleString()} • Actual to Date:{" "}
            {trip.currency} {trip.actualCost.toLocaleString()}
          </p>
        </div>

        <Select
          label="Expense Category *"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[
            { label: "Fuel / Diesel Refill", value: "Fuel" },
            { label: "Expressway Toll Charges", value: "Toll" },
            { label: "Terminal / Parking Fee", value: "Parking" },
            { label: "Driver Allowance & Meals", value: "Driver Allowance" },
            { label: "Loading Labor Charges", value: "Loading" },
            { label: "Unloading Labor Charges", value: "Unloading" },
            { label: "Other Contingency Expense", value: "Other" },
          ]}
        />

        <Input
          type="number"
          label={`Expense Amount (${trip.currency}) *`}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          placeholder="4500"
        />

        <Input
          label="Expense Details & Receipt Reference *"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Fuel refill invoice #89201"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" icon={Plus}>
            Add Expense
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

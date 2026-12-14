import React from "react";
import { OperationalTimelineEvent } from "@/types/job";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimelineProps {
  events: OperationalTimelineEvent[];
  className?: string;
}

export function Timeline({ events, className }: TimelineProps) {
  if (!events || events.length === 0) {
    return (
      <p className="text-[13px] text-[#64748B] dark:text-slate-400 py-4 text-center">
        No activity history recorded yet.
      </p>
    );
  }

  return (
    <div
      className={cn(
        "space-y-5 relative before:absolute before:inset-0 before:left-3 before:w-px before:bg-[#E2E8F0] dark:before:bg-slate-800",
        className
      )}
    >
      {events.map((event) => {
        return (
          <div key={event.id} className="relative flex items-start gap-3.5">
            <div
              className={cn(
                "relative z-10 w-6 h-6 rounded-full flex items-center justify-center shrink-0 border",
                event.completed
                  ? "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800"
                  : event.isCurrent
                  ? "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE] dark:bg-blue-950 dark:text-blue-400 dark:border-blue-800"
                  : "bg-white dark:bg-slate-900 text-[#94A3B8] border-[#E2E8F0] dark:border-slate-700"
              )}
            >
              {event.completed ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : event.isCurrent ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                <Circle className="w-2.5 h-2.5" />
              )}
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4
                  className={cn(
                    "text-[13px] font-medium",
                    event.completed || event.isCurrent
                      ? "text-[#172033] dark:text-slate-100"
                      : "text-[#64748B] dark:text-slate-400"
                  )}
                >
                  {event.title}
                </h4>
                <span className="text-[12px] text-[#64748B] dark:text-slate-400 font-mono shrink-0">
                  {event.timestamp}
                </span>
              </div>
              <p className="text-[12px] text-[#64748B] dark:text-slate-400 mt-0.5">
                {event.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export { Timeline as ActivityTimeline };

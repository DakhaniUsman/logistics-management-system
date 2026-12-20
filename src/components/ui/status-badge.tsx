import React from "react";
import { LogisticsStatus } from "@/types/common";
import { cn } from "@/lib/utils";
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Ship,
  XCircle,
  AlertCircle,
  FileText,
} from "lucide-react";

interface StatusBadgeProps {
  status: LogisticsStatus | string;
  className?: string;
  showIcon?: boolean;
}

export function StatusBadge({ status, className, showIcon = true }: StatusBadgeProps) {
  let badgeStyle =
    "bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
  let IconComponent = FileText;

  switch (status) {
    // Success states (#15803D on #F0FDF4)
    case "Delivered":
    case "Completed":
    case "Paid":
    case "Verified":
    case "Cleared":
    case "Customs Cleared":
    case "Released":
    case "Arrived":
    case "Approved":
    case "Confirmed":
    case "Won":
    case "Won / Customer":
    case "Active Customer":
    case "Accepted":
    case "Active":
    case "Dispatched":
    case "Picked":
    case "Ready for Dispatch":
    case "Put Away":
    case "Exact Match":
    case "ITC Approved":
    case "Issued":
    case "Recorded Locally":
      badgeStyle =
        "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800";
      IconComponent = CheckCircle2;
      break;

    // Information / In-Flight states (#1D4ED8 on #EFF6FF)
    case "In Transit":
    case "Picked Up":
    case "Departed":
    case "Out for Delivery":
    case "Booked":
    case "Scheduled":
    case "Cargo Ready":
    case "At Origin":
    case "Gate In":
    case "Loaded":
    case "At Destination":
    case "Contacted":
    case "Contacted — First Touch":
    case "Interested":
    case "Meeting Completed":
    case "Qualified":
    case "Sent":
    case "Viewed":
    case "Filed":
    case "Submitted":
    case "Assigned":
    case "In Progress":
    case "Upcoming":
    case "Prepared Locally":
    case "DEMO IRN Generated":
    case "DEMO EWB Generated":
    case "Manual / External":
    case "Prospect":
    case "Active Prospect":
      badgeStyle =
        "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] dark:bg-blue-950/60 dark:text-blue-400 dark:border-blue-800";
      IconComponent = Ship;
      break;

    // Warning / Pending Review states (#B45309 on #FFFBEB)
    case "Pending":
    case "Booking Pending":
    case "Pending Confirmation":
    case "Pending Assignment":
    case "Pending Verification":
    case "Pending Approval":
    case "POD Pending":
    case "Under Review":
    case "Under Assessment":
    case "Under Verification":
    case "Examination Required":
    case "Query Raised":
    case "Needs Review":
    case "Not Reviewed":
    case "Partially Paid":
    case "Pending Review":
    case "Partial Match":
    case "Date Mismatch":
    case "ITC On Hold":
    case "Unpaid":
    case "Proposal":
    case "Proposal Sent":
    case "Meeting Scheduled":
    case "Waiting for Response":
    case "Negotiation":
    case "Amendment Requested":
    case "Amended":
    case "Requested":
    case "Empty":
    case "Empty Return Pending":
    case "Expiring Soon":
    case "On Hold":
    case "Discrepancy":
    case "Inspection Required":
      badgeStyle =
        "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800";
      IconComponent = AlertCircle;
      break;

    // Error / Alert states (#B91C1C on #FEF2F2)
    case "Delayed":
    case "Overdue":
    case "Missing":
    case "Customs Hold":
    case "Damaged":
    case "Critical Damage":
    case "Lost":
    case "Failed":
    case "Rejected":
    case "Expired":
    case "Broken":
    case "Tax Mismatch":
    case "Missing in Books":
    case "Missing in 2B":
    case "Duplicate":
    case "Ineligible":
    case "Reversed":
      badgeStyle =
        "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800";
      IconComponent = AlertTriangle;
      break;

    // Neutral / Draft / Inactive states
    case "Draft":
    case "Available":
    case "Returned":
    case "New":
    case "New / Cold Lead":
    case "To Do":
    case "Archived":
    case "Inactive Customer":
    case "Former Customer":
      badgeStyle =
        "bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";
      IconComponent = Clock;
      break;

    case "Cancelled":
      badgeStyle =
        "bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0] line-through dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800";
      IconComponent = XCircle;
      break;

    default:
      break;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 text-[12px] font-medium rounded-full border whitespace-nowrap",
        badgeStyle,
        className
      )}
    >
      {showIcon && <IconComponent className="w-3 h-3 shrink-0" />}
      <span>{status}</span>
    </span>
  );
}

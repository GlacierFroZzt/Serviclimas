"use client";

import { SignOutButton } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import { cn } from "@/core/utils/cn";

export function LogoutButton({
  label = "Salir",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <SignOutButton redirectUrl="/">
      <button
        type="button"
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-bold text-red-400 hover:text-red-300 transition cursor-pointer",
          className
        )}
      >
        <LogOut className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>
    </SignOutButton>
  );
}

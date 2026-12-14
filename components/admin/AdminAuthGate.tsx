"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { adminApi } from "@/lib/adminApi";
import { clearAuth, getAuthToken } from "@/lib/auth";
import AdminShell from "./AdminShell";

/**
 * Guards the admin console: unauthenticated visitors go to /admin/login and
 * the shell is only rendered for a verified staff token.
 */
export default function AdminAuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (isLogin) {
      setChecking(false);
      return;
    }
    const token = getAuthToken();
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    let active = true;
    setChecking(true);
    adminApi.getCurrentUser()
      .then(() => {
        if (active) setChecking(false);
      })
      .catch(() => {
        clearAuth();
        if (active) router.replace("/admin/login");
      });
    return () => {
      active = false;
    };
  }, [isLogin, router]);

  if (isLogin) {
    return <>{children}</>;
  }
  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 text-xs font-medium text-stone-500">
        Checking staff session…
      </div>
    );
  }
  return <AdminShell>{children}</AdminShell>;
}

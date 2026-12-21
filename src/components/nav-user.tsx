"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, CreditCard, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { initialsOf } from "@/components/admin/parts";
import { useAuth } from "@/lib/auth-context";
import { isManagerOrAdmin } from "@/lib/roles";
import { cn } from "@/lib/utils";

// The account button at the foot of the sidebar, in the shadcn sidebar "nav user" shape: avatar, name and email,
// a chevron pair, and a menu that opens to the side. `compact` is the icon-only rail, where only the avatar shows.
export function NavUser({ compact }: { compact: boolean }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  if (!user) return null;

  const person = (
    <>
      <Avatar className="size-8 rounded-lg">
        <AvatarFallback className="rounded-lg bg-secondary text-xs font-medium text-secondary-foreground">{initialsOf(user.name)}</AvatarFallback>
      </Avatar>
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
      </div>
    </>
  );

  return (
    <div className="border-t border-border p-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            className={cn(
              "flex h-12 w-full items-center gap-2 overflow-hidden rounded-lg p-2 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent",
              compact && "justify-center",
            )}
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-secondary text-xs font-medium text-secondary-foreground">{initialsOf(user.name)}</AvatarFallback>
            </Avatar>
            <div className={cn("grid flex-1 text-left text-sm leading-tight", compact ? "hidden" : "max-lg:hidden")}>
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </div>
            <ChevronsUpDown className={cn("ml-auto size-4 shrink-0", compact ? "hidden" : "max-lg:hidden")} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg" side="right" align="end" sideOffset={4}>
          <DropdownMenuLabel className="p-0 font-normal">
            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">{person}</div>
          </DropdownMenuLabel>
          {isManagerOrAdmin(user) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                  <Link href="/admin/settings">
                    <Settings />
                    Settings
                  </Link>
                </DropdownMenuItem>
                {user.isOwner && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/settings/billing">
                      <CreditCard />
                      Billing
                    </Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={async () => {
              await logout();
              router.replace("/login");
            }}
          >
            <LogOut />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

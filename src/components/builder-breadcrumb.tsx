import Link from "next/link";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

// One breadcrumb for every builder screen (course editor, lesson editor, AI Authoring, AI Course Studio, preview,
// new course): "Course builder › <course> › <screen>". The last crumb is the current page; earlier ones link.
export type Crumb = { label: string; href?: string };

export function BuilderBreadcrumb({ trail }: { trail: Crumb[] }) {
  const all: Crumb[] = [{ label: "Course builder", href: "/admin/courses" }, ...trail];
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList>
        {all.map((c, i) => {
          const last = i === all.length - 1;
          return (
            <span key={`${c.label}-${i}`} className="contents">
              <BreadcrumbItem className="min-w-0">
                {last || !c.href ? (
                  <BreadcrumbPage className="truncate">{c.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link href={c.href} className="truncate">
                      {c.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator />}
            </span>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

import type { Dictionary } from "@/dictionaries/en";

export function PublicFooter({ dict }: { dict: Dictionary }) {
  return (
    <footer className="border-t bg-muted py-6">
      <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground">
        &copy; {new Date().getFullYear()} Hospital Recruitment Platform
      </div>
    </footer>
  );
}

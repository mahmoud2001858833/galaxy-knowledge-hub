import { Copy, Maximize2 } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

interface Props { open: boolean; onClose: () => void; title: string; code: string | null; token: string }

/** The exam's join code, large enough to project on the class board. */
export default function JoinCodeDialog({ open, onClose, title, code, token }: Props) {
  const { toast } = useToast();
  const boxRef = useRef<HTMLDivElement>(null);
  const joinUrl = `${window.location.origin}/join`;
  const copy = (text: string, what: string) => {
    void navigator.clipboard.writeText(text).then(() => toast({ title: `✅ تم نسخ ${what}` }));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl" dir="rtl">
        <DialogHeader>
          <DialogTitle>رمز الدخول: {title}</DialogTitle>
          <DialogDescription>يفتح الطلبة <b dir="ltr">{joinUrl.replace(/^https?:\/\//, "")}</b> ويكتبون الرمز.</DialogDescription>
        </DialogHeader>
        <div ref={boxRef} className="flex flex-col items-center justify-center gap-4 rounded-3xl bg-gradient-to-br from-brand-from to-brand-to p-8 text-primary-foreground">
          <p className="text-lg font-semibold opacity-90">ادخل إلى</p>
          <p className="text-2xl font-bold" dir="ltr">{joinUrl.replace(/^https?:\/\//, "")}</p>
          {code ? (
            <p className="font-mono text-6xl font-black tracking-[0.3em] sm:text-8xl" dir="ltr" aria-label={`الرمز ${code.split("").join(" ")}`}>
              {code.slice(0, 3)} {code.slice(3)}
            </p>
          ) : (
            <p className="text-lg">الامتحان مغلق، افتحه ليحصل على رمز.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {code && <Button variant="outline" onClick={() => copy(code, "الرمز")}><Copy className="ml-1 h-4 w-4" />نسخ الرمز</Button>}
          <Button variant="outline" onClick={() => copy(`${window.location.origin}/exam/${token}`, "الرابط")}><Copy className="ml-1 h-4 w-4" />نسخ الرابط</Button>
          <Button variant="outline" onClick={() => void boxRef.current?.requestFullscreen?.()}><Maximize2 className="ml-1 h-4 w-4" />ملء الشاشة للعرض</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

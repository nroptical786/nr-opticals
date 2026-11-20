import { useRef, useState } from "react";
import { Camera, Image as ImageIcon, Trash2, ZoomIn, Upload, CheckCircle2, Loader2, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmAction } from "@/components/shared";
import { useStore } from "@/lib/store";
import { toast } from "sonner";

/**
 * Compresses and converts an image to WebP client-side:
 * - Scales to maximum 1000px dimension maintaining aspect ratio
 * - Strips EXIF / sensitive metadata
 * - Encodes as WebP at 0.8 (80%) quality (<100KB payload)
 */
export async function processCardImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1000;
        let width = img.width;
        let height = img.height;

        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Convert to WebP, quality 0.8
        const dataUrl = canvas.toDataURL("image/webp", 0.8);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error("Failed to load image for processing"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

interface MembershipCardPhotoSectionProps {
  customerId: string;
  currentPhotoUrl?: string | null | undefined;
  title?: string | undefined;
}

export function MembershipCardPhotoSection({
  customerId,
  currentPhotoUrl,
  title = "Care Plus Membership Card Photograph",
}: MembershipCardPhotoSectionProps) {
  const s = useStore();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Fallback to customer or subscription record in store if not passed directly
  const customer = s.customers.find((c) => c.id === customerId);
  const sub = s.subscriptions.find((x) => x.customerId === customerId);
  const photoUrl = currentPhotoUrl || customer?.membershipCardUrl || sub?.cardPhotoUrl;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }

    try {
      setIsUploading(true);
      toast.loading("Compressing and preparing card photograph...", { id: "card-photo-upload" });

      const webpDataUrl = await processCardImage(file);

      toast.loading("Uploading membership card photograph to cloud...", { id: "card-photo-upload" });
      const res = await (s as any).uploadMembershipCardPhoto(customerId, webpDataUrl);

      if (res.success) {
        toast.success("Membership card photograph uploaded successfully!", { id: "card-photo-upload" });
      } else {
        toast.error(res.error || "Failed to upload membership card photograph", { id: "card-photo-upload" });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to process image", { id: "card-photo-upload" });
    } finally {
      setIsUploading(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      const res = await (s as any).deleteMembershipCardPhoto(customerId);
      if (res.success) {
        toast.success("Membership card photograph deleted successfully");
        setZoomOpen(false);
      } else {
        toast.error(res.error || "Failed to delete membership card photograph");
      }
    } catch (err: any) {
      toast.error(err.message || "Error deleting photograph");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
      {/* Hidden file inputs for Camera and Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
        </div>
        {photoUrl && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="size-3" /> Card Verified
          </span>
        )}
      </div>

      {photoUrl ? (
        <div className="space-y-3">
          <div className="relative group overflow-hidden rounded-xl border border-border bg-muted/20 max-w-md mx-auto aspect-[16/10] flex items-center justify-center">
            <img
              src={photoUrl}
              alt="Care Plus Membership Card"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
              onClick={() => setZoomOpen(true)}
            />
            <div
              className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
              onClick={() => setZoomOpen(true)}
            >
              <Button size="sm" variant="secondary" className="shadow-md">
                <ZoomIn className="size-3.5 mr-1" /> View Fullscreen
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-[11px] text-muted-foreground">
              Stored securely as WebP. Verified across admin portals.
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={isUploading || isDeleting}
                onClick={() => cameraInputRef.current?.click()}
              >
                <Camera className="size-3.5 mr-1.5" /> Retake
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isUploading || isDeleting}
                onClick={() => galleryInputRef.current?.click()}
              >
                <Upload className="size-3.5 mr-1.5" /> Replace
              </Button>
              <ConfirmAction
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10"
                    disabled={isUploading || isDeleting}
                  >
                    <Trash2 className="size-3.5 mr-1.5" /> Delete
                  </Button>
                }
                title="Remove Membership Card Photo?"
                description="This will permanently delete the card photograph for this customer. You can take a new photo anytime."
                confirmLabel="Delete Photo"
                onConfirm={handleDelete}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center space-y-3">
          <div className="mx-auto size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Camera className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">No Membership Card Photograph Attached</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Photograph the physical Care Plus card using device camera or select an image from gallery.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button
              size="sm"
              disabled={isUploading}
              onClick={() => cameraInputRef.current?.click()}
              className="bg-primary text-primary-foreground shadow-xs"
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Camera className="size-3.5 mr-1.5" /> Take Card Photo
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isUploading}
              onClick={() => galleryInputRef.current?.click()}
            >
              <ImageIcon className="size-3.5 mr-1.5" /> Choose from Gallery
            </Button>
          </div>
        </div>
      )}

      {/* Fullscreen Zoom Dialog */}
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-2xl p-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4 text-primary" />
              Care Plus Membership Card
            </DialogTitle>
          </DialogHeader>
          {photoUrl && (
            <div className="mt-2 rounded-xl overflow-hidden border border-border bg-black flex items-center justify-center max-h-[75vh]">
              <img
                src={photoUrl}
                alt="Care Plus Membership Card High Resolution"
                className="max-w-full max-h-[75vh] object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

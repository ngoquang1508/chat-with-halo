import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import Cropper from "react-easy-crop";
import { Camera, Loader2 } from "lucide-react";

import { useUserStore } from "@/stores/useUserStore";
import { getCroppedImage } from "@/utils/cropImage";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";

import type { Area } from "react-easy-crop";

const AvatarUploader = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { updateAvatarUrl } = useUserStore();

  const [image, setImage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] =
    useState<Area | null>(null);

  // Giải phóng URL ảnh tạm khi thay ảnh hoặc đóng component
  useEffect(() => {
    return () => {
      if (image) {
        URL.revokeObjectURL(image);
      }
    };
  }, [image]);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  // Chọn ảnh
  const handleSelectImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      e.target.value = "";
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setImage(imageUrl);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setOpen(true);

    // Cho phép chọn lại cùng một file
    e.target.value = "";
  };

  // Lưu vùng ảnh đã crop
  const handleCropComplete = (
    _croppedArea: Area,
    croppedAreaPixels: Area,
  ) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  // Upload ảnh
  const handleUpload = async () => {
    if (!image || !croppedAreaPixels) return;

    try {
      setUploading(true);

      const croppedBlob = await getCroppedImage(
        image,
        croppedAreaPixels,
      );

      const formData = new FormData();

      formData.append("file", croppedBlob, "avatar.jpg");

      await updateAvatarUrl(formData);

      setOpen(false);
    } catch (error) {
      console.error("Lỗi khi upload avatar:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      {/* Nút chọn ảnh */}
      <Button
        size="icon"
        variant="secondary"
        onClick={handleClick}
        className="absolute -bottom-2 -right-2 size-9 rounded-full shadow-md transition duration-300 hover:scale-115 hover:bg-background"
      >
        <Camera className="size-4" />
      </Button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleSelectImage}
      />

      {/* Dialog căn chỉnh ảnh */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Căn chỉnh ảnh đại diện</DialogTitle>
          </DialogHeader>

          {image && (
            <div className="space-y-5">
              {/* Khu vực crop */}
              <div className="relative mx-auto h-72 w-full overflow-hidden rounded-xl bg-black">
                <Cropper
                  image={image}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={handleCropComplete}
                />
              </div>

              {/* Thanh zoom */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Phóng to / Thu nhỏ
                  </span>

                  <span className="font-medium">
                    {zoom.toFixed(1)}x
                  </span>
                </div>

                <Slider
                  min={1}
                  max={3}
                  step={0.1}
                  value={[zoom]}
                  onValueChange={(value) => setZoom(value[0])}
                />
              </div>
            </div>
          )}

          <DialogFooter className="flex-row justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={uploading}
            >
              Hủy
            </Button>

            <Button
              onClick={handleUpload}
              disabled={uploading || !croppedAreaPixels}
            >
              {uploading ? <Loader2 className="size-3 animate-spin" /> : "Lưu ảnh"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AvatarUploader;
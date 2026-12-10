import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;

const isImageCandidate = (name = "", mimeType = "") => {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.startsWith("image/")) return true;
  return IMAGE_EXT_REGEX.test(String(name || "").trim());
};

/**
 * DocumentFileThumb
 * Compact square thumbnail preview for uploaded images (from FileReader or resolved server URL),
 * falling back gracefully to a document icon for non-image files (PDF/DOC/CSV/etc.).
 */
export default function DocumentFileThumb({
  file = null,
  url = null,
  name = "",
  mimeType = "",
  size = "md",
  className = "",
}) {
  const fileKey = file ? `${file.name || ""}-${file.size || 0}-${file.lastModified || 0}` : "";
  const fileIsImage = Boolean(file && isImageCandidate(file.name, file.type));
  const urlIsImage = Boolean(url && isImageCandidate(name || url, mimeType));

  const sizeClass =
    size === "sm"
      ? "w-10 h-10 rounded-xl"
      : size === "lg"
      ? "w-14 h-14 rounded-2xl"
      : "w-12 h-12 rounded-xl";

  if (fileIsImage) {
    return (
      <LocalFileImage
        key={fileKey}
        file={file}
        sizeClass={sizeClass}
        className={className}
      />
    );
  }

  if (urlIsImage) {
    return (
      <RemoteFileImage
        key={url}
        url={url}
        name={name}
        sizeClass={sizeClass}
        className={className}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} bg-base-200 border border-base-300 text-primary flex items-center justify-center shrink-0 ${className}`}
    >
      <FileText className={size === "lg" ? "w-6 h-6" : "w-5 h-5"} />
    </div>
  );
}

function LocalFileImage({ file, sizeClass, className }) {
  const [dataUrl, setDataUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const reader = new FileReader();
    reader.onload = () => {
      if (!cancelled) {
        setDataUrl(typeof reader.result === "string" ? reader.result : null);
      }
    };
    reader.readAsDataURL(file);
    return () => {
      cancelled = true;
    };
  }, [file]);

  if (!dataUrl) {
    return (
      <div
        className={`${sizeClass} bg-base-200 border border-base-300 flex items-center justify-center shrink-0 ${className}`}
      >
        <span className="loading loading-spinner loading-xs text-primary" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={file?.name || "Uploaded preview"}
      className={`${sizeClass} object-cover border border-base-300 bg-base-100 shadow-2xs shrink-0 ${className}`}
    />
  );
}

function RemoteFileImage({ url, name, sizeClass, className }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} bg-base-200 border border-base-300 text-primary flex items-center justify-center shrink-0 ${className}`}
      >
        <FileText className="w-5 h-5" />
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={name || "Document"}
      onError={() => setFailed(true)}
      className={`${sizeClass} object-cover border border-base-300 bg-base-100 shadow-2xs shrink-0 ${className}`}
    />
  );
}


import { forwardRef, ImgHTMLAttributes, useState, useEffect } from "react";
import { useStorageUrl } from "@/lib/use-storage-url";

export interface StorageImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src?: string | null;
  fallback?: string;
  /** Largura da prévia otimizada (px). Se o servidor não gerar, usa o original. */
  thumbWidth?: number;
}

/**
 * <img> que resolve URLs públicas do Supabase Storage para signed URLs
 * automaticamente (necessário quando o bucket é privado), com tratamento de erro de carregamento.
 */
export const StorageImage = forwardRef<HTMLImageElement, StorageImageProps>(
  ({ src, fallback, alt = "", onError, className, thumbWidth, loading, decoding, ...rest }, ref) => {
    // Prévia leve (quando pedida) e original: se a prévia falhar, cai no original.
    const [thumbFailed, setThumbFailed] = useState(false);
    const wantThumb = !!thumbWidth && !thumbFailed;
    const thumb = useStorageUrl(wantThumb ? src : null, wantThumb ? { width: thumbWidth } : undefined);
    const original = useStorageUrl(wantThumb ? null : src);
    const resolved = wantThumb ? thumb : original;
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
      setHasError(false);
      setThumbFailed(false);
    }, [src]);

    const final = (!hasError && resolved) || fallback || "";
    if (!final) return null;

    return (
      <img
        ref={ref}
        src={final}
        alt={alt}
        className={className}
        loading={loading ?? "lazy"}
        decoding={decoding ?? "async"}
        onError={(e) => {
          if (wantThumb) {
            setThumbFailed(true);
            return;
          }
          setHasError(true);
          onError?.(e);
        }}
        {...rest}
      />
    );
  }
);
StorageImage.displayName = "StorageImage";

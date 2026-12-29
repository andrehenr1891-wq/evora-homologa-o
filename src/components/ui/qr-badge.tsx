import QRCode from "qrcode";
import { useEffect, useState } from "react";

interface QrBadgeProps {
  value: string;
  label?: string;
  size?: number;
}

export function QrBadge({ value, label, size = 112 }: QrBadgeProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: "#0B1220", light: "#F8FAFC" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-border bg-slate-900 font-mono text-[10px] text-slate-400"
        style={{ width: size, height: size }}
      >
        QR…
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={label ? `QR Code de ${label}` : "QR Code do ingresso"}
      width={size}
      height={size}
      className="rounded-lg border border-border bg-white p-1"
    />
  );
}

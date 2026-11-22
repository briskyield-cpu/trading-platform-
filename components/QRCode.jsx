'use client';

import { QRCodeSVG } from 'qrcode.react';

export default function QRCode({ value, size = 160 }) {
  return (
    <div className="inline-block bg-white p-3 rounded-lg">
      <QRCodeSVG
        value={value}
        size={size}
        level="M"
        bgColor="#ffffff"
        fgColor="#111827"
      />
    </div>
  );
}
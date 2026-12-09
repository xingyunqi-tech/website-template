import { ImageResponse } from 'next/og';
import { OG_IMAGE_SIZE } from '@/constants/portal';
import { getContainerBrand, getFrontendConfig } from '@/server/services/config';

// 默认分享图：后台未配置 OG Image 与 Logo 时使用
export async function GET() {
  const [brand, cfg] = await Promise.all([
    getContainerBrand(),
    getFrontendConfig(),
  ]);
  const accent = cfg.basic?.primaryColor || '#ff7a1a';

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 80,
        background: 'linear-gradient(135deg, #061a2e 0%, #0b2f4f 100%)',
        color: '#ffffff',
      }}
    >
      <div style={{ width: 96, height: 12, background: accent }} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: 4 }}>
          {brand}
        </div>
        <div style={{ marginTop: 24, fontSize: 36, color: '#b8c7d6' }}>
          Local roots. Global routes.
        </div>
      </div>
    </div>,
    OG_IMAGE_SIZE,
  );
}

import { ImageResponse } from 'next/og';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F7F4EE',
          padding: '64px 72px',
          color: '#14201F',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '18px',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              backgroundColor: '#0F3D3E',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#E8A33D',
              fontSize: '30px',
              fontWeight: 700,
            }}
          >
            P
          </div>
          <div
            style={{
              display: 'flex',
              gap: '8px',
              fontSize: '30px',
              fontWeight: 700,
              color: '#0F3D3E',
            }}
          >
            <span>Paisa</span>
            <span style={{ color: '#B9791A' }}>Save</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: '64px',
              fontWeight: 700,
              lineHeight: 1.08,
              color: '#14201F',
              maxWidth: '900px',
            }}
          >
            Plan your month. Save for what matters.
          </div>
          <div
            style={{
              fontSize: '28px',
              color: '#4A5552',
              maxWidth: '820px',
            }}
          >
            Set a calm budget, track every rupee in seconds, and reach your
            goals.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid #E8E2D6',
            paddingTop: '24px',
            fontSize: '22px',
            color: '#4A5552',
          }}
        >
          <span>paisasave.online</span>
          <span style={{ color: '#0F3D3E', fontWeight: 600 }}>
            Free · No sign-up needed to try
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

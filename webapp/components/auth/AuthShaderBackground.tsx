'use client';

import React, { useSyncExternalStore } from 'react';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';

const emptySubscribe = () => () => {};

export default function AuthShaderBackground() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div className="fixed inset-0 z-0 h-full w-full overflow-hidden pointer-events-none bg-black">
      {mounted && (
        <ShaderGradientCanvas
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
          pointerEvents="none"
          pixelDensity={1}
          fov={45}
        >
          <ShaderGradient
            control="props"
            animate="on"
            brightness={1.2}
            cAzimuthAngle={180}
            cDistance={2.4}
            cPolarAngle={95}
            cameraZoom={1}
            color1="#ff6a1a"
            color2="#c73c00"
            color3="#FD4912"
            envPreset="city"
            grain="off"
            lightType="3d"
            positionX={0}
            positionY={-2.1}
            positionZ={0}
            range="disabled"
            rangeEnd={40}
            rangeStart={0}
            reflection={0.1}
            rotationX={0}
            rotationY={0}
            rotationZ={225}
            shader="defaults"
            type="waterPlane"
            uAmplitude={0}
            uDensity={1.8}
            uFrequency={5.5}
            uSpeed={0.2}
            uStrength={3}
            uTime={0.2}
            wireframe={false}
          />
        </ShaderGradientCanvas>
      )}
    </div>
  );
}

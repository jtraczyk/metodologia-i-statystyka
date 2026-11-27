/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  math: string;
  displayMode?: boolean;
  className?: string;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  math,
  displayMode = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    katex.render(math, el, {
      throwOnError: false,
      displayMode,
      strict: false,
    });
  }, [math, displayMode]);

  if (displayMode) {
    return (
      <div
        ref={containerRef as React.RefObject<HTMLDivElement>}
        className={`math-formula-block overflow-x-auto py-0.5 ${className}`}
      />
    );
  }

  return (
    <span
      ref={containerRef as React.RefObject<HTMLSpanElement>}
      className={`math-formula-inline inline-block align-baseline ${className}`}
    />
  );
};
